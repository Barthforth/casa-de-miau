import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import type { Ejercicio, Mundo, RondaDatos } from "../../contenido/esquema.ts";

const lee = (m: string) => JSON.parse(readFileSync(`contenido/${m}.json`, "utf8"));
const mundos = ["lenguajes", "numeros", "naturaleza", "vida-diaria"].map(lee) as Mundo[];
const palabras = lee("palabras").palabras as { id: string; texto: string }[];
const texto = (id: string) => palabras.find((p) => p.id === id)?.texto ?? id;
const rondaDe = (id: string) => {
  const mundo = mundos.find((m) => m.rondas.some((r) => r.id === id)) as Mundo;
  return { mundo, ronda: mundo.rondas.find((r) => r.id === id) as RondaDatos };
};

const tamanos = {
  "16x10-horizontal": { width: 1280, height: 800 },
  "3x2-horizontal": { width: 1280, height: 854 },
  "16x10-vertical": { width: 800, height: 1280 },
  "3x2-vertical": { width: 854, height: 1280 },
  minima: { width: 960, height: 600 },
  celular: { width: 416, height: 873 },
};

const boton = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
async function entrar(page: Page, perfil = "Perfil estrella") {
  await page.goto("./");
  await page.getByRole("button", { name: perfil }).click();
  await expect(boton(page, "Letras")).toBeVisible();
}
const opcion = (page: Page, nombre: string) => page.locator(".tarjeta").and(boton(page, nombre));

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
async function resolver(page: Page, e: Ejercicio) {
  switch (e.tipo) {
    case "elegir":
      return opcion(page, texto(e.correcta)).click();
    case "contar":
      return opcion(page, `Número ${e.cantidad}`).click();
    case "letra":
      return opcion(page, `Letra ${e.correcta}`).click();
    case "comparar":
      return opcion(page, `Grupo de ${e.correcta}`).click();
    case "ordenar":
      for (const x of e.piezas)
        await boton(page, `Poner ${x.texto ?? texto(x.dibujo as string)}`).click();
      return;
    case "clasificar":
      for (const _ of e.cosas) {
        const nombre = await page.locator(".cosa").getAttribute("aria-label");
        const cosa = e.cosas.find((c) => texto(c.palabra) === nombre);
        await page.locator(`[data-cesta="${cosa?.cesta}"]`).click();
      }
      return;
    case "memorama":
      for (const id of e.pares)
        for (const n of [0, 1]) await page.locator(`[data-carta="${id}"]`).nth(n).click();
      return;
    default:
      for (const _ of e.trazos) await trazar(page);
  }
}
/** Desde el mapa: entra al mundo y juega la ronda sin fallar. */
async function jugar(page: Page, id: string) {
  const { mundo, ronda } = rondaDe(id);
  await boton(page, mundo.letrero).click();
  await boton(page, ronda.letrero).click();
  for (const e of ronda.ejercicios) {
    await resolver(page, e);
    await boton(page, "Siguiente").click();
  }
  await expect(page.locator(".fin")).toBeVisible();
}

/** Nada se sale de la pantalla ni se encima, y todo lo tocable es grande. */
async function revisarPantalla(page: Page, donde: string) {
  const problemas = await page.evaluate(() => {
    const mal: string[] = [];
    const minimo = innerWidth < 700 ? 91 : 127.5;
    const dialogo = document.querySelector(".confirmar");
    const botones = [...(dialogo ?? document).querySelectorAll<HTMLElement>("button")].filter(
      (b) =>
        !b.matches(".adultos-puerta, .mueble, .siguiente, .contable") &&
        getComputedStyle(b).visibility !== "hidden",
    );
    const cajas = botones.map((b) => ({
      quien: b.getAttribute("aria-label") ?? b.className,
      c: b.getBoundingClientRect(),
    }));
    for (const { quien, c } of cajas) {
      if (c.width < minimo || c.height < minimo)
        mal.push(`${quien}: ${Math.round(c.width)}x${Math.round(c.height)}`);
      if (c.left < 0 || c.top < 0 || c.right > innerWidth + 1 || c.bottom > innerHeight + 1)
        mal.push(`${quien} se sale: ${[c.left, c.top, c.right, c.bottom].map(Math.round)}`);
    }
    cajas.forEach((a, i) => {
      for (const b of cajas.slice(i + 1)) {
        const x = Math.min(a.c.right, b.c.right) - Math.max(a.c.left, b.c.left);
        const y = Math.min(a.c.bottom, b.c.bottom) - Math.max(a.c.top, b.c.top);
        if (x > 2 && y > 2) mal.push(`${a.quien} y ${b.quien} se enciman`);
      }
    });
    const dentro =
      ".dibujo > *, .tarjeta .cifra, .tarjeta .imagen, button .texto, button .silaba, .niveles, .premio";
    for (const d of document.querySelectorAll(dentro)) {
      const c = d.getBoundingClientRect();
      const b = d.closest("button")?.getBoundingClientRect();
      if (
        b &&
        (c.left < b.left - 1 ||
          c.right > b.right + 1 ||
          c.top < b.top - 1 ||
          c.bottom > b.bottom + 1)
      )
        mal.push(`${d.closest("button")?.getAttribute("aria-label")}: "${d.className}" se sale`);
    }
    for (const m of document.querySelectorAll(".miau"))
      if (m.getBoundingClientRect().height > 200.5) mal.push("Miau pasa de 200 px");
    return mal;
  });
  expect.soft(problemas, donde).toEqual([]);
}

for (const [nombre, viewport] of Object.entries(tamanos)) {
  test.describe(nombre, () => {
    test.use({ viewport });
    for (const mundo of mundos)
      test(`${mundo.letrero}: todas las rondas se pueden jugar`, async ({ page }) => {
        test.setTimeout(400_000);
        await entrar(page);
        await boton(page, mundo.letrero).click();
        for (const ronda of mundo.rondas) {
          await boton(page, ronda.letrero).click();
          for (const [i, e] of ronda.ejercicios.entries()) {
            await page.locator(".escena").waitFor();
            await page.waitForTimeout(120);
            if (i === 0) await page.screenshot({ path: `capturas/${nombre}/${ronda.id}.png` });
            await revisarPantalla(page, e.id);
            await resolver(page, e);
            await boton(page, "Siguiente").click();
          }
          await expect(page.locator(".ganados").first()).toHaveText(
            `+${ronda.ejercicios.length * 10}`,
          );
          await boton(page, "Ver los juegos").click();
        }
        await expect(page.locator(".niveles i:not(.hecho)")).toHaveCount(0);
      });

    test("mapa, casa y comida caben", async ({ page }) => {
      const foto = async (pantalla: string) => {
        await page.waitForTimeout(500);
        await page.screenshot({ path: `capturas/${nombre}/_${pantalla}.png` });
        await revisarPantalla(page, pantalla);
      };
      await page.goto("./");
      await foto("perfiles");
      await entrar(page);
      await foto("mapa");
      for (const m of mundos) {
        await boton(page, m.letrero).click();
        await foto(`mundo-${m.mundo}`);
        await boton(page, "Volver al mapa").click();
      }
      await jugar(page, "memo-animales-1");
      await foto("fin");
      await boton(page, "Dar de comer a Miau").click();
      await foto("comer");
      await boton(page, "Atún: 1").click();
      await foto("bocado");
      await boton(page, "Volver al mapa").click();
      await jugar(page, "trazos");
      await boton(page, "Ir a tu casa").click();
      await foto("casa");
      await boton(page, "Cuesta 40 puntos").click();
      await foto("comprar");
      await boton(page, "Sí, lo quiero").click();
      await foto("comprado");
      await boton(page, "Cambiar de cuarto").click();
      await foto("cuartos");
    });
  });
}

/** Escribe un historial de ejemplo, como si ya se hubiera jugado mucho. */
async function sembrar(page: Page, eventos: object[]) {
  await page.evaluate(
    (lista) =>
      new Promise<void>((listo, mal) => {
        const abre = indexedDB.open("casa-de-miau");
        abre.onerror = () => mal(abre.error);
        abre.onsuccess = () => {
          const tx = abre.result.transaction("eventos", "readwrite");
          lista.forEach((e, i) => {
            tx.objectStore("eventos").put({
              id: crypto.randomUUID(),
              perfil: "perfil-1",
              tableta: "prueba",
              fecha: 1000 + i,
              dia: "2030-01-01",
              ...e,
            });
          });
          tx.oncomplete = () => listo();
        };
      }),
    eventos,
  );
}

for (const nombre of ["16x10-horizontal", "3x2-vertical"] as const)
  test.describe(`casa llena ${nombre}`, () => {
    test.use({ viewport: tamanos[nombre] });
    test("todos los muebles se ven en su cuarto", async ({ page }) => {
      const { objetos, cuartos } = lee("objetos") as {
        objetos: { id: string; cuarto: string; costo: { puntos?: number } }[];
        cuartos: { id: string; letrero: string }[];
      };
      await entrar(page);
      await sembrar(page, [
        ...Array.from({ length: 300 }, (_, i) => ({
          tipo: "ejercicio",
          ejercicio: `x${i}`,
          habilidad: "h",
          intentos: 1,
          conPista: false,
          puntos: 10,
        })),
        ...Array.from({ length: 30 }, () => ({
          tipo: "ronda",
          ronda: "rimas",
          estrellas: 3,
          comida: "atun",
        })),
        ...Array.from({ length: 30 }, () => ({ tipo: "comer", comida: "atun", corazones: 2 })),
        ...objetos
          .filter((o) => o.costo.puntos)
          .map((o) => ({ tipo: "compra", objeto: o.id, precio: o.costo.puntos })),
      ]);
      await page.reload();
      await page.getByRole("button", { name: "Perfil estrella" }).click();
      await boton(page, "Tu casa").click();
      for (const c of cuartos) {
        await boton(page, "Cambiar de cuarto").click();
        await boton(page, c.letrero).click();
        await expect(page.locator(".mueble")).toHaveCount(
          objetos.filter((o) => o.cuarto === c.id).length + 1,
        );
        await page.waitForTimeout(500);
        await page.screenshot({ path: `capturas/${nombre}/_lleno-${c.id}.png` });
        await revisarPantalla(page, c.id);
      }
    });
  });

test("juegos a medio resolver", async ({ page }) => {
  await page.setViewportSize(tamanos["16x10-horizontal"]);
  const foto = async (n: string) => {
    await page.waitForTimeout(500);
    await page.screenshot({ path: `capturas/medio-${n}.png` });
  };
  const abrir = async (id: string) => {
    const { mundo, ronda } = rondaDe(id);
    await page.goto("./");
    await page.getByRole("button", { name: "Perfil estrella" }).click();
    await boton(page, mundo.letrero).click();
    await boton(page, ronda.letrero).click();
  };
  await abrir("silabas-1");
  await boton(page, "Poner ga").click();
  await foto("silabas");
  await boton(page, "Poner to").click();
  await foto("silabas-hecho");
  await abrir("animales-1");
  await page.locator('[data-cesta="agua"]').click();
  await page.waitForTimeout(800);
  await page.locator('[data-cesta="suelo"]').click();
  await foto("clasificar");
  await abrir("memo-animales-1");
  await page.locator('[data-carta="gato"]').nth(0).click();
  await page.locator('[data-carta="gato"]').nth(1).click();
  await page.locator('[data-carta="perro"]').nth(0).click();
  await foto("memorama");
  await abrir("series-1");
  await opcion(page, "pez").click();
  await foto("serie-hecha");
  await abrir("crecer-1");
  await boton(page, "Poner semilla").click();
  await foto("crecer");
});

test("puntos, repaso, doble toque y compra", async ({ page }) => {
  await entrar(page);
  await boton(page, "Letras").click();
  await boton(page, "Rimas").click();
  // Doble toque sobre la correcta: cuenta una vez.
  await opcion(page, "pato").dblclick({ force: true });
  await boton(page, "Salir del juego").click();
  await expect(page.locator(".saldo")).toHaveText("10");
  // Salir a media ronda conserva lo ganado; repetir el mismo día no suma.
  await page.reload();
  await page.getByRole("button", { name: "Perfil estrella" }).click();
  await expect(page.locator(".saldo")).toHaveText("10");
  await jugar(page, "rimas");
  await expect(page.locator(".ganados").first()).toHaveText("+40");
  await boton(page, "Ir a tu casa").click();
  await boton(page, "Cuesta 40 puntos").click();
  await page.getByRole("button", { name: "Sí, lo quiero" }).dblclick({ force: true });
  await expect(page.locator(".saldo")).toHaveText("10");
  // Miau y el cojín.
  await expect(page.locator(".mueble")).toHaveCount(2);
  const cojin = page.locator(".mueble").and(boton(page, "Mover"));
  // Colocar solo tocando, y que siga ahí al volver.
  const sala = await page.locator(".sala").boundingBox();
  if (!sala) throw new Error("sin sala");
  await page.mouse.click(sala.x + sala.width * 0.75, sala.y + sala.height * 0.9);
  await expect(cojin).toHaveAttribute("style", /left: 75/);
  await page.reload();
  await page.getByRole("button", { name: "Perfil estrella" }).click();
  await boton(page, "Tu casa").click();
  await expect(cojin).toHaveAttribute("style", /left: 75/);
  // El otro perfil tiene su propia casa y sus propios puntos.
  await page.goto("./");
  await page.getByRole("button", { name: "Perfil flor" }).click();
  await expect(page.locator(".saldo")).toHaveText("0");
});

test("dar de comer: gasta la comida, suma corazones y llega el regalo", async ({ page }) => {
  // El antojo sigue un orden fijo: 2030-01-01 toca una comida conocida.
  await page.clock.setFixedTime(new Date(2030, 0, 1, 10));
  await entrar(page);
  await boton(page, "Dar de comer").click();
  // Sin comida no pasa nada malo: solo dice dónde ganarla.
  await boton(page, "Atún: 0").click();
  await expect(page.locator(".saldo")).toHaveText("0");
  await boton(page, "Volver al mapa").click();
  for (const id of ["memo-animales-1", "crecer-1", "mexico-1", "adivinanzas-1", "animales-1"]) {
    await jugar(page, id);
    await boton(page, "Ver los juegos").click();
    await boton(page, "Volver al mapa").click();
  }
  await boton(page, "Dar de comer").click();
  for (let hay = 5; hay > 0; hay--) {
    // Un doble toque da un solo bocado.
    await boton(page, `Atún: ${hay}`).dblclick({ force: true });
    await expect(boton(page, `Atún: ${hay - 1}`)).toBeVisible();
    await page.waitForTimeout(1000);
    const seguir = boton(page, "Seguir aquí");
    if (await seguir.isVisible()) {
      await page.screenshot({ path: "capturas/regalo.png" });
      await boton(page, "Verlo en tu casa").click();
      await expect(page.locator(".mueble")).toHaveCount(2);
      return;
    }
  }
  throw new Error("cinco comidas debían alcanzar para el primer regalo");
});

test("cuartos: los cerrados se quedan cerrados y los muebles no se mezclan", async ({ page }) => {
  await entrar(page);
  await boton(page, "Tu casa").click();
  await boton(page, "Cambiar de cuarto").click();
  await boton(page, "Jardín: cerrado").click();
  await expect(page.locator(".hoja.cuartos")).toBeVisible();
  await boton(page, "Sala").click();
  await boton(page, "Volver al mapa").click();
  for (const id of ["rimas", "contar-1-5"]) {
    await jugar(page, id);
    await boton(page, "Ver los juegos").click();
    await boton(page, "Volver al mapa").click();
  }
  await boton(page, "Tu casa").click();
  await boton(page, "Cuesta 40 puntos").click();
  await boton(page, "Sí, lo quiero").click();
  await expect(page.locator(".mueble")).toHaveCount(2);
  await boton(page, "Cambiar de cuarto").click();
  await boton(page, "Cocina").click();
  await expect(page.locator(".mueble")).toHaveCount(1);
  await boton(page, "Cuesta 30 puntos").click();
  await boton(page, "Sí, lo quiero").click();
  await expect(page.locator(".mueble")).toHaveCount(2);
  await expect(page.locator(".saldo")).toHaveText("30");
});

test("ordenar y clasificar: fallar ayuda y no castiga", async ({ page }) => {
  await entrar(page);
  await boton(page, "Letras").click();
  await boton(page, "Sílabas").click();
  await boton(page, "Poner to").click();
  await page.waitForTimeout(800);
  await boton(page, "Poner to").click();
  await expect(page.locator(".ficha .pista")).toHaveCount(1);
  await boton(page, "Poner ga").click();
  await boton(page, "Poner to").click();
  await boton(page, "Salir del juego").click();
  await expect(page.locator(".saldo")).toHaveText("6");
  await boton(page, "Volver al mapa").click();
  await boton(page, "Naturaleza").click();
  await boton(page, "Animales").click();
  // Arrastrar de verdad hasta el lugar correcto.
  const primero = rondaDe("animales-1").ronda.ejercicios[0] as Ejercicio & { tipo: "clasificar" };
  for (const _ of primero.cosas) {
    const nombre = await page.locator(".cosa").getAttribute("aria-label");
    const cesta = primero.cosas.find((c) => texto(c.palabra) === nombre)?.cesta;
    const de = await page.locator(".cosa").boundingBox();
    const a = await page.locator(`[data-cesta="${cesta}"]`).boundingBox();
    if (!de || !a) throw new Error("sin cajas");
    await page.mouse.move(de.x + de.width / 2, de.y + de.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2, { steps: 6 });
    await page.mouse.up();
  }
  await expect(boton(page, "Siguiente")).toBeVisible();
});

test("contar: tocar cuenta en orden y fallar cuenta en voz alta", async ({ page }) => {
  await entrar(page);
  await boton(page, "Números").click();
  await boton(page, "Contar").click();
  await boton(page, "Contar pato 2").click();
  await boton(page, "Contar pato 1").click();
  await boton(page, "Contar pato 1").click();
  await expect(page.locator(".cuenta-numero")).toHaveText(["2", "1"]);
  await boton(page, "Número 4").click();
  await expect(page.locator(".cuenta-numero")).toHaveText(["1", "2"]);
  await boton(page, "Número 2").click();
  await boton(page, "Salir del juego").click();
  await expect(page.locator(".saldo")).toHaveText("6");
});

test("lo fallado vuelve al final y nunca resta", async ({ page }) => {
  await entrar(page);
  await boton(page, "Letras").click();
  await boton(page, "Rimas").click();
  await expect(page.locator(".avance-ronda i")).toHaveCount(5);
  await opcion(page, "sol").click();
  await opcion(page, "pato").click();
  await expect(page.locator(".avance-ronda i")).toHaveCount(6);
  await boton(page, "Salir del juego").click();
  await expect(page.locator(".saldo")).toHaveText("6");
});

test("el juego sigue si un audio falla", async ({ page, context }) => {
  await context.route("**/audio/**", (r) => r.abort());
  await entrar(page);
  await jugar(page, "sonidos");
  await expect(page.locator(".ganados").first()).toHaveText("+50");
});

test("el botón Atrás regresa un paso a la vez", async ({ page }) => {
  await entrar(page);
  await boton(page, "Letras").click();
  await boton(page, "Rimas").click();
  await page.goBack();
  await expect(boton(page, "Trazos")).toBeVisible();
  await page.goBack();
  await expect(boton(page, "Tu casa")).toBeVisible();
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
  await expect(page.getByText("✓ Lista sin internet")).toBeVisible({ timeout: 60_000 });
  await page.reload();
  await context.setOffline(true);
  await entrar(page);
  for (const id of ["silabas-1", "sumar-1", "memo-animales-1", "guardar-1"]) {
    await jugar(page, id);
    await boton(page, "Ver los juegos").click();
    await boton(page, "Volver al mapa").click();
  }
  await boton(page, "Tu casa").click();
  await expect
    .poll(() => page.locator(".fondo").evaluate((i: HTMLImageElement) => i.naturalWidth))
    .toBeGreaterThan(0);
  // Todo lo que nombra el contenido está guardado en la tableta.
  const rutas = [
    ...lee("voces").voces.map((v: { id: string }) => `audio/${v.id}.ogg`),
    ...lee("palabras").palabras.map((x: { ilustracion: string }) => x.ilustracion),
    ...lee("objetos").objetos.map((x: { imagen: string }) => x.imagen),
    ...lee("objetos").comidas.map((x: { imagen: string }) => x.imagen),
  ];
  const faltan = await page.evaluate(async (lista: string[]) => {
    const mal: string[] = [];
    for (const r of lista) if (!(await fetch(r).catch(() => undefined))?.ok) mal.push(r);
    return mal;
  }, rutas);
  expect(faltan).toEqual([]);
  expect(await page.evaluate(async () => (await caches.keys()).length)).toBe(1);
  expect(ajenos).toEqual([]);
  expect(errores).toEqual([]);
});

test("zona de adultos: puerta, respaldo y archivo ajeno", async ({ page }) => {
  await entrar(page);
  await jugar(page, "trazos");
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
