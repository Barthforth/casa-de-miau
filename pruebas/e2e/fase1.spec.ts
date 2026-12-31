import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import type { Mundo } from "../../contenido/esquema.ts";

const rondas = ["lenguajes", "numeros"].flatMap(
  (m) => (JSON.parse(readFileSync(`contenido/${m}.json`, "utf8")) as Mundo).rondas,
);
const palabras = JSON.parse(readFileSync("contenido/palabras.json", "utf8")).palabras as {
  id: string;
  texto: string;
}[];
const texto = (id: string) => palabras.find((p) => p.id === id)?.texto ?? id;

const tamanos = {
  "16x10-horizontal": { width: 1280, height: 800 },
  "3x2-horizontal": { width: 1280, height: 854 },
  "16x10-vertical": { width: 800, height: 1280 },
  "3x2-vertical": { width: 854, height: 1280 },
  minima: { width: 960, height: 600 },
};

async function entrar(page: Page, perfil = "Perfil estrella") {
  await page.goto("./");
  await page.getByRole("button", { name: perfil }).click();
  await expect(page.getByRole("button", { name: "Rimas" })).toBeVisible();
}
const opcion = (page: Page, id: string) =>
  page.locator(".tarjeta").and(page.getByRole("button", { name: texto(id), exact: true }));

/** Recorre con el dedo los puntos del camino, usando la geometría real. */
async function trazar(page: Page) {
  const puntos = await page.locator(".lienzo").evaluate((svg) => {
    const camino = svg.querySelector("path.camino:not(.hecho)") as SVGPathElement;
    const m = camino.getScreenCTM() as DOMMatrix;
    const largo = camino.getTotalLength();
    return Array.from({ length: 50 }, (_, i) => {
      const p = camino.getPointAtLength((largo * i) / 49).matrixTransform(m);
      return [p.x, p.y] as const;
    });
  });
  const [x0, y0] = puntos[0] ?? [0, 0];
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (const [x, y] of puntos) await page.mouse.move(x, y);
  await page.mouse.up();
}
async function jugarPerfecto(page: Page, n: number, boton: string) {
  await page.getByRole("button", { name: boton }).click();
  for (const e of rondas[n]?.ejercicios ?? []) {
    if (e.tipo === "elegir") await opcion(page, e.correcta).click();
    else if (e.tipo === "contar")
      await page.getByRole("button", { name: `Número ${e.cantidad}`, exact: true }).click();
    else for (const _ of e.trazos) await trazar(page);
    await page.getByRole("button", { name: "Siguiente" }).click();
  }
}

/** Nada se sale de la pantalla y todo lo tocable mide al menos 128 px. */
async function revisarPantalla(page: Page) {
  const problemas = await page.evaluate(() => {
    const mal: string[] = [];
    for (const b of document.querySelectorAll<HTMLElement>(".pantalla button")) {
      if (b.classList.contains("adultos-puerta") || b.classList.contains("mueble")) continue;
      const c = b.getBoundingClientRect();
      const quien = b.getAttribute("aria-label") ?? "";
      if (c.width < 127.5 || c.height < 127.5) mal.push(`${quien}: ${c.width}x${c.height}`);
      if (c.left < 0 || c.top < 0 || c.right > innerWidth + 1 || c.bottom > innerHeight + 1)
        mal.push(`${quien} se sale: ${[c.left, c.top, c.right, c.bottom].map(Math.round)}`);
    }
    for (const d of document.querySelectorAll(".dibujo > *, .tarjeta .cifra, .tarjeta .imagen")) {
      const c = d.getBoundingClientRect();
      const b = (d.closest("button") as HTMLElement).getBoundingClientRect();
      if (c.left < b.left || c.right > b.right || c.top < b.top || c.bottom > b.bottom)
        mal.push(`${d.closest("button")?.getAttribute("aria-label")}: el dibujo se sale`);
    }
    for (const m of document.querySelectorAll(".miau"))
      if (m.getBoundingClientRect().height > 200.5) mal.push("Miau pasa de 200 px");
    return mal;
  });
  expect(problemas).toEqual([]);
}

for (const [nombre, viewport] of Object.entries(tamanos)) {
  test.describe(nombre, () => {
    test.use({ viewport });
    test("todas las pantallas caben", async ({ page }) => {
      test.slow();
      const foto = async (pantalla: string) => {
        await page.waitForTimeout(500);
        await page.screenshot({ path: `capturas/${nombre}-${pantalla}.png` });
        await revisarPantalla(page);
      };
      await page.goto("./");
      await foto("1-perfiles");
      await entrar(page);
      await foto("2-mapa");
      await page.getByRole("button", { name: "Rimas" }).click();
      await foto("3-rimas");
      await opcion(page, "sol").click();
      await page.waitForTimeout(800);
      await opcion(page, "sol").click();
      await foto("4-pista");
      await opcion(page, "pato").click();
      await foto("5-acierto");
      await page.getByRole("button", { name: "Salir al mapa" }).click();
      await page.getByRole("button", { name: "Sonidos" }).click();
      await foto("6-sonidos");
      await page.getByRole("button", { name: "Salir al mapa" }).click();
      await page.getByRole("button", { name: "Trazos" }).click();
      await foto("7-trazo");
      await page.getByRole("button", { name: "Salir al mapa" }).click();
      await page.getByRole("button", { name: "Contar" }).click();
      await page.getByRole("button", { name: "Contar Pato 1" }).click();
      await foto("12-contar");
      await page.getByRole("button", { name: "Salir al mapa" }).click();
      await jugarPerfecto(page, 3, "Contar");
      await page.getByRole("button", { name: "Ir al mapa" }).click();
      await foto("13-mapa-alternado");
      await page.getByRole("button", { name: "Contar 6 a 10" }).click();
      for (const e of rondas[4]?.ejercicios ?? []) {
        if (e.tipo !== "contar") continue;
        if (e.cantidad === 10) await foto("14-contar-diez");
        await page.getByRole("button", { name: `Número ${e.cantidad}`, exact: true }).click();
        if (e.cantidad === 10) await foto("15-diez-acierto");
        await page.getByRole("button", { name: "Siguiente" }).click();
      }
      await page.getByRole("button", { name: "Ir al mapa" }).click();
      await jugarPerfecto(page, 2, "Trazos");
      await foto("8-fin");
      await page.getByRole("button", { name: "Ir a tu casa" }).click();
      await foto("9-casa");
      await page.getByRole("button", { name: "Cuesta 40 puntos" }).click();
      await foto("10-comprar");
      await page.getByRole("button", { name: "Sí, lo quiero" }).click();
      await foto("11-comprado");
    });
  });
}

test("puntos, repaso, doble toque y compra", async ({ page }) => {
  await entrar(page);
  await page.getByRole("button", { name: "Rimas" }).click();
  // Doble toque sobre la correcta: cuenta una vez.
  await opcion(page, "pato").dblclick({ force: true });
  await page.getByRole("button", { name: "Salir al mapa" }).click();
  await expect(page.locator(".saldo")).toHaveText("10");
  // Salir a media ronda conserva lo ganado; repetir el mismo día no suma.
  await page.reload();
  await page.getByRole("button", { name: "Perfil estrella" }).click();
  await expect(page.locator(".saldo")).toHaveText("10");
  await jugarPerfecto(page, 0, "Rimas");
  await expect(page.locator(".ganados")).toHaveText("+40");
  await page.getByRole("button", { name: "Ir a tu casa" }).click();
  await page.getByRole("button", { name: "Cuesta 40 puntos" }).click();
  await page.getByRole("button", { name: "Sí, lo quiero" }).dblclick({ force: true });
  await expect(page.locator(".saldo")).toHaveText("10");
  await expect(page.locator(".mueble")).toHaveCount(1);
  // Colocar solo tocando, y que siga ahí al volver.
  const sala = await page.locator(".sala").boundingBox();
  if (!sala) throw new Error("sin sala");
  await page.mouse.click(sala.x + sala.width * 0.3, sala.y + sala.height * 0.9);
  await expect(page.locator(".mueble")).toHaveAttribute("style", /left: 30/);
  await page.reload();
  await page.getByRole("button", { name: "Perfil estrella" }).click();
  await page.getByRole("button", { name: "Tu casa" }).click();
  await expect(page.locator(".mueble")).toHaveAttribute("style", /left: 30/);
  // El otro perfil tiene su propia casa y sus propios puntos.
  await page.goto("./");
  await page.getByRole("button", { name: "Perfil flor" }).click();
  await expect(page.locator(".saldo")).toHaveText("0");
});

test("contar: tocar cuenta en orden y fallar cuenta en voz alta", async ({ page }) => {
  await entrar(page);
  await page.getByRole("button", { name: "Contar" }).click();
  await page.getByRole("button", { name: "Contar Pato 2" }).click();
  await page.getByRole("button", { name: "Contar Pato 1" }).click();
  await page.getByRole("button", { name: "Contar Pato 1" }).click();
  await expect(page.locator(".cuenta-numero")).toHaveText(["2", "1"]);
  await page.getByRole("button", { name: "Número 4", exact: true }).click();
  await expect(page.locator(".cuenta-numero")).toHaveText(["1", "2"]);
  await page.getByRole("button", { name: "Número 2", exact: true }).click();
  await page.getByRole("button", { name: "Salir al mapa" }).click();
  await expect(page.locator(".saldo")).toHaveText("6");
});

test("los diez números se pueden trazar", async ({ page }) => {
  test.slow();
  await entrar(page);
  for (const [n, fotos] of [
    [5, [4, 5]],
    [6, [8, 9, 10]],
  ] as const) {
    await page.getByRole("button", { name: "Números" }).click();
    for (const e of rondas[n]?.ejercicios ?? []) {
      if (e.tipo !== "trazar") continue;
      const numero = Number(e.id.slice(7));
      await page.waitForTimeout(100);
      await page.screenshot({ path: `capturas/numero-${numero}.png` });
      for (const _ of e.trazos) await trazar(page);
      if ((fotos as readonly number[]).includes(numero))
        await page.screenshot({ path: `capturas/numero-${numero}-hecho.png` });
      await page.getByRole("button", { name: "Siguiente" }).click();
    }
    await expect(page.locator(".ganados")).toHaveText("+50");
    await page.getByRole("button", { name: "Ir al mapa" }).click();
  }
});

test("lo fallado vuelve al final y nunca resta", async ({ page }) => {
  await entrar(page);
  await page.getByRole("button", { name: "Rimas" }).click();
  await expect(page.locator(".avance-ronda i")).toHaveCount(5);
  await opcion(page, "sol").click();
  await opcion(page, "pato").click();
  await expect(page.locator(".avance-ronda i")).toHaveCount(6);
  await page.getByRole("button", { name: "Salir al mapa" }).click();
  await expect(page.locator(".saldo")).toHaveText("6");
});

test("el juego sigue si un audio falla", async ({ page, context }) => {
  await context.route("**/audio/**", (r) => r.abort());
  await entrar(page);
  await jugarPerfecto(page, 1, "Sonidos");
  await expect(page.locator(".ganados")).toHaveText("+50");
});

test("el botón Atrás regresa al mapa", async ({ page }) => {
  await entrar(page);
  await page.getByRole("button", { name: "Rimas" }).click();
  await page.goBack();
  await expect(page.getByRole("button", { name: "Trazos" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("button", { name: "Perfil flor" })).toBeVisible();
});

test("funciona sin internet y no contacta otros sitios", async ({ page, context }) => {
  const ajenos: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("http://localhost:4173/")) ajenos.push(r.url());
  });
  const errores: string[] = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  await page.goto("./");
  await expect(page.getByText("✓ Lista sin internet")).toBeVisible({ timeout: 30_000 });
  await page.reload();
  await context.setOffline(true);
  await entrar(page);
  await jugarPerfecto(page, 0, "Rimas");
  await page.getByRole("button", { name: "Ir a tu casa" }).click();
  await expect
    .poll(() => page.locator(".fondo").evaluate((i: HTMLImageElement) => i.naturalWidth))
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Volver al mapa" }).click();
  await jugarPerfecto(page, 1, "Sonidos");
  await page.getByRole("button", { name: "Ir al mapa" }).click();
  await jugarPerfecto(page, 2, "Trazos");
  await expect(page.locator(".ganados")).toHaveText("+50");
  const rotas = await page.evaluate(async () => {
    const nombres = (await caches.keys()).length;
    const audio = await fetch("audio/bienvenida.ogg");
    return { nombres, audio: audio.ok };
  });
  expect(rotas).toEqual({ nombres: 1, audio: true });
  expect(ajenos).toEqual([]);
  expect(errores).toEqual([]);
});

test("zona de adultos: puerta, respaldo y archivo ajeno", async ({ page }) => {
  await entrar(page);
  await jugarPerfecto(page, 2, "Trazos");
  await page.goto("./");
  await page.getByRole("button", { name: /Adultos/ }).click();
  const cuenta = (await page.locator(".cuenta").textContent()) ?? "";
  const [a, b] = (cuenta.match(/\d+/g) ?? []).map(Number);
  for (const n of String((a ?? 0) * (b ?? 0)))
    await page.locator(".teclas button", { hasText: n }).click();
  const bajada = page.waitForEvent("download");
  await page.getByRole("button", { name: "Crear respaldo" }).click();
  const ruta = await (await bajada).path();
  await page.setInputFiles("input[type=file]", ruta);
  await expect(page.getByText("ya estaba incluido")).toBeVisible();
  await page.setInputFiles("input[type=file]", {
    name: "x.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.getByText("no es un respaldo válido")).toBeVisible();
  await page.screenshot({ path: "capturas/adultos.png", fullPage: true });
});
