import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { esquemaMundo } from "../contenido/esquema.ts";
import { validarContenido } from "../scripts/validar.ts";

const mundos = ["lenguajes", "numeros", "naturaleza", "vida-diaria"].map((m) =>
  esquemaMundo.parse(JSON.parse(readFileSync(`contenido/${m}.json`, "utf8"))),
);
const rondas = mundos.flatMap((m) => m.rondas);
const objetos = JSON.parse(readFileSync("contenido/objetos.json", "utf8"));

it("no tiene referencias ni archivos rotos", () => {
  expect(validarContenido().errores).toEqual([]);
});
it("los identificadores no se repiten en ningún mundo", () => {
  const ids = [...rondas.map((r) => r.id), ...rondas.flatMap((r) => r.ejercicios.map((e) => e.id))];
  expect(new Set(ids).size).toBe(ids.length);
});
it("el primer nivel de cada juego empieza con 2 opciones", () => {
  const vistos = new Set<string>();
  for (const m of mundos)
    for (const r of m.rondas) {
      const juego = `${m.mundo}/${r.grupo}`;
      if (vistos.has(juego)) continue;
      vistos.add(juego);
      for (const e of r.ejercicios) if ("opciones" in e) expect(e.opciones, e.id).toHaveLength(2);
    }
});
it("los números van del 1 al 10, para contar y para trazar", () => {
  const todos = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const de = (grupo: string) => rondas.filter((r) => r.grupo === grupo);
  const contados = de("contar").flatMap((r) =>
    r.ejercicios.flatMap((e) => (e.tipo === "contar" ? [e.cantidad] : [])),
  );
  expect(contados.sort((a, b) => a - b)).toEqual(todos);
  expect(de("numeros").flatMap((r) => r.ejercicios.map((e) => e.id))).toEqual(
    todos.map((n) => `numero-${n}`),
  );
});
it("cada comida se gana en un mundo distinto", () => {
  const deMundos = mundos.map((m) => m.comida).sort();
  expect(deMundos).toEqual(objetos.comidas.map((c: { id: string }) => c.id).sort());
});
it("jugar cada ejercicio una vez alcanza para abrir todos los cuartos", () => {
  // Con el peor resultado posible: 3 puntos por ejercicio.
  const minimo = rondas.flatMap((r) => r.ejercicios).length * 3;
  for (const c of objetos.cuartos) expect(c.desde).toBeLessThanOrEqual(minimo);
});
