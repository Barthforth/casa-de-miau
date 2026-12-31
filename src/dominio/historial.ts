import type { Estado, Evento } from "./tipos.ts";

const porFecha = (a: Evento, b: Evento) =>
  a.fecha - b.fecha || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** Une dos historiales por ID. El orden de entrada no cambia el resultado. */
export function combinar(a: readonly Evento[], b: readonly Evento[]): Evento[] {
  const unidos = new Map<string, Evento>();
  for (const evento of [...a, ...b]) {
    if (!unidos.has(evento.id)) unidos.set(evento.id, evento);
  }
  return [...unidos.values()].sort(porFecha);
}

/**
 * Obtiene totales a partir del historial de un perfil.
 * Si dos tabletas gastaron el mismo saldo, se conservan ambos objetos y el
 * saldo se queda en 0: no se arrastra una deuda.
 */
export function calcularEstado(eventos: readonly Evento[]): Estado {
  const estado: Estado = {
    total: 0,
    saldo: 0,
    objetos: [],
    posiciones: {},
    estrellas: {},
    ultimaVez: {},
  };
  for (const e of [...eventos].sort(porFecha)) {
    switch (e.tipo) {
      case "ejercicio":
        estado.total += e.puntos;
        estado.saldo += e.puntos;
        break;
      case "compra":
        if (!estado.objetos.includes(e.objeto)) {
          estado.objetos.push(e.objeto);
          estado.saldo = Math.max(0, estado.saldo - e.precio);
        }
        break;
      case "colocacion":
        estado.posiciones[e.objeto] = { x: e.x, y: e.y };
        break;
      case "ronda":
        estado.estrellas[e.ronda] = Math.max(estado.estrellas[e.ronda] ?? 0, e.estrellas);
        estado.ultimaVez[e.ronda] = e.fecha;
        break;
    }
  }
  return estado;
}
