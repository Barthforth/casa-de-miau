export const MAXIMO_POR_RONDA = 8;

/** Agrega al final lo que costó trabajo, una sola vez y sin pasar de 8. */
export function reprogramar(cola: readonly string[], fallado: string): string[] {
  const veces = cola.filter((id) => id === fallado).length;
  if (veces > 1 || cola.length >= MAXIMO_POR_RONDA) return [...cola];
  return [...cola, fallado];
}

export function mezclar<T>(lista: readonly T[], azar: () => number = Math.random): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j] as T, copia[i] as T];
  }
  return copia;
}

interface Avance {
  estrellas: Readonly<Record<string, number>>;
  veces: Readonly<Record<string, number>>;
  ultimaVez: Readonly<Record<string, number>>;
}

/** Un nivel se supera con 2 estrellas. Tras 3 vueltas se avanza igual: nadie se atora. */
export const nivelHecho = (a: Avance, ronda: string) =>
  (a.estrellas[ronda] ?? 0) >= 2 || (a.veces[ronda] ?? 0) >= 3;

/** El primer nivel pendiente; con todos hechos, el que lleva más tiempo sin jugarse. */
export function rondaQueToca<T extends { id: string }>(
  niveles: readonly [T, ...T[]],
  a: Avance,
): T {
  const cuando = (r: T) => a.ultimaVez[r.id] ?? 0;
  return (
    niveles.find((r) => !nivelHecho(a, r.id)) ??
    niveles.reduce((x, y) => (cuando(y) < cuando(x) ? y : x))
  );
}
