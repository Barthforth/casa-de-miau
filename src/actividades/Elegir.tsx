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
  const { estimulo, serie, muestra } = ejercicio;
  return (
    <div className={`elegir ${p.resuelto ? "resuelta" : ""} ${serie ? "con-serie" : ""}`}>
      {serie && (
        <button
          type="button"
          className="serie"
          aria-label="Escuchar la fila"
          onClick={() => p.alEscuchar(serie.map((id) => `pal-${id}`))}
        >
          {serie.map((id, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: son lugares fijos
            <ImagenPalabra key={i} id={id} />
          ))}
          <span className="incognita">
            {p.resuelto ? <ImagenPalabra id={ejercicio.correcta} /> : "?"}
          </span>
        </button>
      )}
      {!serie && (
        <button
          type="button"
          className="estimulo"
          aria-label={estimulo ? palabra(estimulo).texto : "Escuchar el sonido"}
          onClick={() =>
            p.alEscuchar(estimulo ? [`pal-${estimulo}`] : ejercicio.instruccion.slice(-1))
          }
        >
          {!estimulo && <Oido />}
          {estimulo && !ejercicio.estimuloEscrito && <ImagenPalabra id={estimulo} />}
          {estimulo && !muestra && <span className="texto">{palabra(estimulo).texto}</span>}
          {estimulo && ejercicio.estimuloEscrito && (
            <span className="silaba">{palabra(estimulo).texto.toLowerCase()}</span>
          )}
        </button>
      )}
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
            {muestra !== "texto" && <ImagenPalabra id={id} />}
            {!muestra && <span className="texto">{palabra(id).texto}</span>}
            {muestra === "texto" && (
              <span className="silaba">{palabra(id).texto.toLowerCase()}</span>
            )}
          </Opcion>
        ))}
      </div>
    </div>
  );
}

/** Oye un sonido y elige la letra con que se escribe. */
export function Letra(p: PropsOpciones & { ejercicio: Extract<Ejercicio, { tipo: "letra" }> }) {
  return (
    <div className={p.resuelto ? "elegir resuelta" : "elegir"}>
      <button
        type="button"
        className="estimulo"
        aria-label="Escuchar el sonido"
        onClick={() => p.alEscuchar([`fon-${p.ejercicio.correcta}`])}
      >
        <Oido />
      </button>
      <div className="opciones">
        {p.opciones.map((x) => (
          <Opcion
            key={x}
            {...p}
            id={x}
            nombre={`Letra ${x}`}
            audio={`fon-${x}`}
            correcta={x === p.ejercicio.correcta}
          >
            <span className="cifra">{x}</span>
          </Opcion>
        ))}
      </div>
    </div>
  );
}

/** Dónde hay más o menos: cada opción es un grupo de dibujos. */
export function Comparar(
  p: PropsOpciones & { ejercicio: Extract<Ejercicio, { tipo: "comparar" }> },
) {
  return (
    <div className={p.resuelto ? "elegir resuelta" : "elegir"}>
      <div className="opciones anchas">
        {p.opciones.map((n) => (
          <Opcion
            key={n}
            {...p}
            id={n}
            nombre={`Grupo de ${n}`}
            audio={`num-${n}`}
            correcta={n === String(p.ejercicio.correcta)}
          >
            <span className="monton">
              {Array.from({ length: Number(n) }, (_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: son lugares fijos
                <ImagenPalabra key={i} id={p.ejercicio.objeto} />
              ))}
            </span>
          </Opcion>
        ))}
      </div>
    </div>
  );
}
