import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { esquemaMundo } from "../contenido/esquema.ts";
import { validarContenido } from "../scripts/validar.ts";

const mundo = esquemaMundo.parse(JSON.parse(readFileSync("contenido/lenguajes.json", "utf8")));

it("no tiene referencias ni archivos rotos", () => {
  expect(validarContenido().errores).toEqual([]);
});
it("tiene 15 ejercicios en la fase 1", () => {
  expect(mundo.rondas.flatMap((r) => r.ejercicios)).toHaveLength(15);
});
it("empieza con 2 opciones", () => {
  for (const e of mundo.rondas.flatMap((r) => r.ejercicios))
    if (e.tipo === "elegir") expect(e.opciones).toHaveLength(2);
});
