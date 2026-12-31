/** El antojo cambia cada día en orden fijo: nada depende de la suerte. */
export function antojoDe(dia: string, comidas: readonly string[]): string {
  const [a = 0, m = 1, d = 1] = dia.split("-").map(Number);
  const numero = Math.round(Date.UTC(a, m - 1, d) / 86_400_000);
  return comidas[numero % comidas.length] as string;
}

export const corazonesPor = (comida: string, antojo: string): 1 | 2 => (comida === antojo ? 2 : 1);

type Costo = { puntos: number } | { corazones: number };
interface ConCosto {
  id: string;
  costo: Costo;
}

/** Lo canjeado y lo que Miau ya regaló. */
export const esMio = (
  o: ConCosto,
  estado: { objetos: readonly string[]; corazones: number },
): boolean =>
  "corazones" in o.costo ? estado.corazones >= o.costo.corazones : estado.objetos.includes(o.id);

/** El regalo que sigue y cuánto falta para él. */
export function proximoRegalo<T extends ConCosto>(objetos: readonly T[], corazones: number) {
  let anterior = 0;
  const regalos = objetos
    .flatMap((o) => ("corazones" in o.costo ? [{ objeto: o, meta: o.costo.corazones }] : []))
    .sort((a, b) => a.meta - b.meta);
  for (const r of regalos) {
    if (corazones < r.meta) return { ...r, parte: (corazones - anterior) / (r.meta - anterior) };
    anterior = r.meta;
  }
  return undefined;
}
