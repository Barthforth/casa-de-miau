import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const css = readFileSync("src/estilos.css", "utf8");
const color = (nombre: string) => {
  const hex = css.match(new RegExp(`--${nombre}: #([0-9a-f]{6})`))?.[1];
  if (!hex) throw new Error(`Falta el color ${nombre}`);
  const [r = 0, g = 0, b = 0] = [0, 2, 4].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
  const [claro = 0, oscuro = 0] = [color(a), color(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
};

// 7:1 (nivel AAA de WCAG), porque una de las pantallas está muy rayada.
it.each(["crema", "papel", "turquesa", "amarillo"])("café sobre %s alcanza 7:1", (fondo) => {
  expect(contraste("cafe", fondo)).toBeGreaterThanOrEqual(7);
});
it("café sobre naranja y los marcos turquesa se distinguen", () => {
  expect(contraste("cafe", "naranja")).toBeGreaterThanOrEqual(4.5);
  expect(contraste("turquesa-oscuro", "crema")).toBeGreaterThanOrEqual(4.5);
});
