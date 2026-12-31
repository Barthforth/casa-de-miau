export interface Punto {
  x: number;
  y: number;
}

/** Cuántos puntos guía se pueden saltar: perdona dedos rápidos sin permitir atajos. */
const VENTANA = 4;

/**
 * Devuelve cuántos puntos guía van completados después de pasar por `dedo`.
 * Solo avanza en la dirección del trazo y nunca retrocede.
 */
export function avanzarTrazo(
  guia: readonly Punto[],
  completados: number,
  dedo: Punto,
  tolerancia: number,
): number {
  const limite = Math.min(guia.length, completados + VENTANA);
  for (let i = limite - 1; i >= completados; i--) {
    const p = guia[i] as Punto;
    if (Math.hypot(p.x - dedo.x, p.y - dedo.y) <= tolerancia) return i + 1;
  }
  return completados;
}

/** Puntos intermedios para que un movimiento rápido cuente como continuo. */
export function interpolar(desde: Punto, hasta: Punto, paso: number): Punto[] {
  const n = Math.max(1, Math.ceil(Math.hypot(hasta.x - desde.x, hasta.y - desde.y) / paso));
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 1) / n;
    return { x: desde.x + (hasta.x - desde.x) * t, y: desde.y + (hasta.y - desde.y) * t };
  });
}
