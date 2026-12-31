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

/** De las rondas que comparten botón, toca la que lleva más tiempo sin jugarse. */
export function rondaQueToca<T extends { id: string }>(
  grupo: readonly [T, ...T[]],
  ultimaVez: Readonly<Record<string, number>>,
): T {
  const cuando = (r: T) => ultimaVez[r.id] ?? 0;
  return grupo.reduce((a, b) => (cuando(b) < cuando(a) ? b : a));
}
