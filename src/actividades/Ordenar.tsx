import { useMemo, useState } from "react";
import type { Ejercicio, Pieza } from "../../contenido/esquema.ts";
import { Mano } from "../componentes/Iconos.tsx";
import { ImagenPalabra } from "../componentes/Piezas.tsx";
import { palabra } from "../contenido.ts";
import { mezclar } from "../dominio/ronda.ts";

export interface PropsPropias {
  resuelto: boolean;
  alDecir: (audios: string[]) => void;
  /** Cuenta un error y dice la ayuda. Devuelve false si fue un doble toque. */
  alFallar: (ayuda: string[]) => boolean;
  alCompletar: () => void;
}

const Contenido = ({ pieza }: { pieza: Pieza }) =>
  pieza.dibujo ? (
    <ImagenPalabra id={pieza.dibujo} />
  ) : (
    <span className="silaba">{pieza.texto}</span>
  );
const nombreDe = (p: Pieza) => p.texto ?? palabra(p.dibujo as string).texto;

/** Toca las piezas en orden: sílabas de una palabra o momentos de una historia. */
export function Ordenar(p: PropsPropias & { ejercicio: Extract<Ejercicio, { tipo: "ordenar" }> }) {
  const { piezas, sobran, estimulo } = p.ejercicio;
  const fichas = useMemo(() => {
    const todas = [...piezas, ...(sobran ?? [])];
    const mezcla = mezclar(todas);
    // Si el azar las deja ya ordenadas, se voltean: así siempre hay algo que pensar.
    return mezcla.every((x, i) => x === todas[i]) ? mezcla.reverse() : mezcla;
  }, [piezas, sobran]);
  const [puestas, setPuestas] = useState(0);
  const [fallos, setFallos] = useState(0);
  const [mala, setMala] = useState<string>();
  const sigue = piezas[puestas];

  const tocar = (x: Pieza) => {
    if (p.resuelto || !sigue) return;
    if (x.audio !== sigue.audio) {
      if (
        !p.alFallar([
          x.audio,
          fallos ? "sigue-esta" : "casi-orden",
          ...(fallos ? [sigue.audio] : []),
        ])
      )
        return;
      setFallos(fallos + 1);
      setMala(x.audio);
      return;
    }
    setMala(undefined);
    setFallos(0);
    setPuestas(puestas + 1);
    if (puestas + 1 === piezas.length) p.alCompletar();
    else p.alDecir([x.audio]);
  };

  return (
    <div className="ordenar">
      <div className="lugares">
        {estimulo && (
          <button
            type="button"
            className="estimulo"
            aria-label={`Escuchar ${palabra(estimulo).texto}`}
            onClick={() => p.alDecir([`pal-${estimulo}`])}
          >
            <ImagenPalabra id={estimulo} />
          </button>
        )}
        {piezas.map((x, i) => (
          <div
            key={x.audio}
            className={i < puestas ? "lugar lleno" : i === puestas ? "lugar sigue" : "lugar"}
          >
            {i < puestas ? (
              <Contenido pieza={x} />
            ) : (
              <span className="cifra">{estimulo ? "" : i + 1}</span>
            )}
          </div>
        ))}
      </div>
      <div className="fichas">
        {fichas.map((x) => {
          const puesta = piezas.indexOf(x) >= 0 && piezas.indexOf(x) < puestas;
          return (
            <button
              type="button"
              key={x.audio}
              className={`ficha ${puesta ? "puesta" : ""} ${mala === x.audio ? "mala" : ""}`}
              aria-label={`Poner ${nombreDe(x)}`}
              disabled={puesta || p.resuelto}
              onClick={() => tocar(x)}
            >
              <Contenido pieza={x} />
              {fallos >= 2 && x === sigue && (
                <span className="marca pista">
                  <Mano />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
