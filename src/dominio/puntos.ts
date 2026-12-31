import type { Evento } from "./tipos.ts";

/** 10 al primer intento, 6 al segundo, 3 cuando hubo pista. Nunca resta. */
export function puntosPorIntento(intentos: number, conPista: boolean): 10 | 6 | 3 {
  if (conPista || intentos > 2) return 3;
  return intentos <= 1 ? 10 : 6;
}

/** 3 estrellas con 80 % al primer intento, 2 con 50 %, 1 por terminar. */
export function estrellas(alPrimerIntento: number, ejercicios: number): 1 | 2 | 3 {
  const parte = ejercicios > 0 ? alPrimerIntento / ejercicios : 0;
  if (parte >= 0.8) return 3;
  return parte >= 0.5 ? 2 : 1;
}

export function diaLocal(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

/** Un ejercicio da puntos una sola vez al día. */
export function yaDioPuntos(eventos: readonly Evento[], ejercicio: string, dia: string): boolean {
  return eventos.some(
    (e) => e.tipo === "ejercicio" && e.ejercicio === ejercicio && e.dia === dia && e.puntos > 0,
  );
}
