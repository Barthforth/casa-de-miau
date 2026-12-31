import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { esquemaMundo } from "../contenido/esquema.ts";
import { validarContenido } from "../scripts/validar.ts";

const ejerciciosDe = (mundo: string) =>
  esquemaMundo
    .parse(JSON.parse(readFileSync(`contenido/${mundo}.json`, "utf8")))
    .rondas.flatMap((r) => r.ejercicios);

it("no tiene referencias ni archivos rotos", () => {
  expect(validarContenido().errores).toEqual([]);
});
it("Lenguajes tiene 15 ejercicios", () => {
  expect(ejerciciosDe("lenguajes")).toHaveLength(15);
});
it("empieza con 2 opciones", () => {
  for (const e of [...ejerciciosDe("lenguajes"), ...ejerciciosDe("numeros")])
    if (e.tipo !== "trazar") expect(e.opciones).toHaveLength(2);
});
it("los números van del 1 al 10, para contar y para trazar", () => {
  const todos = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const numeros = ejerciciosDe("numeros");
  const contados = numeros.flatMap((e) => (e.tipo === "contar" ? [e.cantidad] : []));
  expect(contados.sort((a, b) => a - b)).toEqual(todos);
  expect(numeros.flatMap((e) => (e.tipo === "trazar" ? [e.id] : []))).toEqual(
    todos.map((n) => `numero-${n}`),
  );
});
