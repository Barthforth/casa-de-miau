import { type ReactNode, useMemo } from "react";
import type { Ejercicio } from "../../contenido/esquema.ts";
import { Altavoz, Mano, Oido, Palomita } from "../componentes/Iconos.tsx";
import { ImagenPalabra } from "../componentes/Piezas.tsx";
import { palabra } from "../contenido.ts";
import { mezclar } from "../dominio/ronda.ts";

export interface PropsOpciones {
  opciones: readonly string[];
  /** Opción que se está nombrando en voz alta. */
  nombrada: string | undefined;
  fallada: string | undefined;
  resuelto: boolean;
  conPista: boolean;
  alElegir: (opcion: string) => void;
  alEscuchar: (audios: string[]) => void;
}

/** Orden al azar, pero fijo mientras dura el ejercicio. */
export const useOpciones = (opciones: readonly string[]) =>
  useMemo(() => mezclar(opciones), [opciones]);

/** Tarjeta para responder, con su propio botón para escucharla. */
export function Opcion(
  p: PropsOpciones & {
    id: string;
    nombre: string;
    audio: string;
    correcta: boolean;
    children: ReactNode;
  },
) {
  const clases = ["opcion"];
  if (p.nombrada === p.id) clases.push("nombrada");
  if (p.fallada === p.id) clases.push("fallada");
  if (p.resuelto && p.correcta) clases.push("acertada");
  return (
    <div className={clases.join(" ")}>
      <button
        type="button"
        className="tarjeta"
        aria-label={p.nombre}
        disabled={p.resuelto}
        onClick={() => p.alElegir(p.id)}
      >
        {p.children}
        {p.resuelto && p.correcta && (
          <span className="marca">
            <Palomita />
          </span>
        )}
        {p.conPista && !p.resuelto && p.correcta && (
          <span className="marca pista">
            <Mano />
          </span>
        )}
      </button>
      <button
        type="button"
        className="boton escuchar"
        aria-label={`Escuchar ${p.nombre}`}
        onClick={() => p.alEscuchar([p.audio])}
      >
        <Altavoz />
      </button>
    </div>
  );
}

export function Elegir(p: PropsOpciones & { ejercicio: Extract<Ejercicio, { tipo: "elegir" }> }) {
  const { ejercicio } = p;
  const estimulo = ejercicio.estimulo;
  return (
    <div className={p.resuelto ? "elegir resuelta" : "elegir"}>
      <button
        type="button"
        className="estimulo"
        aria-label={estimulo ? palabra(estimulo).texto : "Escuchar el sonido"}
        onClick={() =>
          p.alEscuchar(estimulo ? [`pal-${estimulo}`] : ejercicio.instruccion.slice(-1))
        }
      >
        {estimulo ? <ImagenPalabra id={estimulo} /> : <Oido />}
        {estimulo && <span className="texto">{palabra(estimulo).texto}</span>}
      </button>
      <div className="opciones">
        {p.opciones.map((id) => (
          <Opcion
            key={id}
            {...p}
            id={id}
            nombre={palabra(id).texto}
            audio={`pal-${id}`}
            correcta={id === ejercicio.correcta}
          >
            <ImagenPalabra id={id} />
            <span className="texto">{palabra(id).texto}</span>
          </Opcion>
        ))}
      </div>
    </div>
  );
}
