export type PerfilId = "perfil-1" | "perfil-2";

interface Base {
  /** UUID: permite unir historiales sin duplicar. */
  id: string;
  perfil: PerfilId;
  tableta: string;
  /** Milisegundos desde 1970. */
  fecha: number;
  /** Día local AAAA-MM-DD en que ocurrió. */
  dia: string;
}

export type DatosEvento =
  | {
      tipo: "ejercicio";
      ejercicio: string;
      habilidad: string;
      intentos: number;
      conPista: boolean;
      puntos: 0 | 3 | 6 | 10;
    }
  | { tipo: "ronda"; ronda: string; estrellas: 1 | 2 | 3; comida?: string }
  | { tipo: "comer"; comida: string; corazones: 1 | 2 }
  | { tipo: "compra"; objeto: string; precio: number }
  | { tipo: "colocacion"; objeto: string; x: number; y: number };

export type Evento = Base & DatosEvento;

export interface Estado {
  /** Todo lo ganado. Nunca baja. */
  total: number;
  /** Lo disponible para canjear. */
  saldo: number;
  objetos: string[];
  posiciones: Record<string, { x: number; y: number }>;
  /** Mejor resultado por ronda. */
  estrellas: Record<string, number>;
  /** Cuántas veces se terminó cada ronda. */
  veces: Record<string, number>;
  /** Comida ganada que falta darle a Miau. */
  comida: Record<string, number>;
  /** Cariño de Miau. Nunca baja, aunque pasen días sin jugar. */
  corazones: number;
  /** Cuándo se terminó cada ronda por última vez. */
  ultimaVez: Record<string, number>;
}
