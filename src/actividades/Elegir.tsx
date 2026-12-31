import { useMemo } from "react";
import type { Ejercicio } from "../../contenido/esquema.ts";
import { Altavoz, Mano, Oido, Palomita } from "../componentes/Iconos.tsx";
import { ImagenPalabra } from "../componentes/Piezas.tsx";
import { palabra } from "../contenido.ts";
import { mezclar } from "../dominio/ronda.ts";

interface Props {
  ejercicio: Extract<Ejercicio, { tipo: "elegir" }>;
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

export function Elegir(p: Props & { opciones: readonly string[] }) {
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
        {p.opciones.map((id) => {
          const correcta = id === ejercicio.correcta;
          const clases = ["opcion"];
          if (p.nombrada === id) clases.push("nombrada");
          if (p.fallada === id) clases.push("fallada");
          if (p.resuelto && correcta) clases.push("acertada");
          return (
            <div className={clases.join(" ")} key={id}>
              <button
                type="button"
                className="tarjeta"
                aria-label={palabra(id).texto}
                disabled={p.resuelto}
                onClick={() => p.alElegir(id)}
              >
                <ImagenPalabra id={id} />
                <span className="texto">{palabra(id).texto}</span>
                {p.resuelto && correcta && (
                  <span className="marca">
                    <Palomita />
                  </span>
                )}
                {p.conPista && !p.resuelto && correcta && (
                  <span className="marca pista">
                    <Mano />
                  </span>
                )}
              </button>
              <button
                type="button"
                className="boton escuchar"
                aria-label={`Escuchar ${palabra(id).texto}`}
                onClick={() => p.alEscuchar([`pal-${id}`])}
              >
                <Altavoz />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
