import { type PointerEvent, useMemo, useRef, useState } from "react";
import type { Ejercicio } from "../../contenido/esquema.ts";
import { Mano } from "../componentes/Iconos.tsx";
import { ImagenPalabra } from "../componentes/Piezas.tsx";
import { palabra } from "../contenido.ts";
import { mezclar } from "../dominio/ronda.ts";
import type { PropsPropias } from "./Ordenar.tsx";

/** Lleva cada cosa a su lugar: arrastrándola o tocando el lugar. */
export function Clasificar(
  p: PropsPropias & { ejercicio: Extract<Ejercicio, { tipo: "clasificar" }> },
) {
  const { cestas, cosas } = p.ejercicio;
  const fila = useMemo(() => mezclar(cosas), [cosas]);
  const [listas, setListas] = useState(0);
  const [fallos, setFallos] = useState(0);
  const [mala, setMala] = useState<string>();
  const [mover, setMover] = useState<{ x: number; y: number }>();
  const inicio = useRef<{ x: number; y: number }>(undefined);
  const actual = fila[listas];

  const poner = (cesta: string) => {
    if (!actual || p.resuelto) return;
    if (cesta !== actual.cesta) {
      const ayuda = fallos
        ? [`pal-${actual.palabra}`, "va-aqui", `pal-${actual.cesta}`]
        : ["casi-lugar", `pal-${actual.palabra}`];
      if (!p.alFallar(ayuda)) return;
      setFallos(fallos + 1);
      setMala(cesta);
      return;
    }
    setMala(undefined);
    setFallos(0);
    setListas(listas + 1);
    const siguiente = fila[listas + 1];
    if (siguiente) p.alDecir([`pal-${siguiente.palabra}`]);
    else p.alCompletar();
  };
  const soltar = (e: PointerEvent) => {
    const desde = inicio.current;
    inicio.current = undefined;
    setMover(undefined);
    if (!desde || !actual) return;
    const recorrido = Math.hypot(e.clientX - desde.x, e.clientY - desde.y);
    if (recorrido < 24) {
      p.alDecir([`pal-${actual.palabra}`]);
      return;
    }
    const cesta = document
      .elementsFromPoint(e.clientX, e.clientY)
      .map((x) => x.closest<HTMLElement>("[data-cesta]"))
      .find(Boolean);
    if (cesta?.dataset.cesta) poner(cesta.dataset.cesta);
  };

  const dibujarCesta = (id: string) => (
    <button
      type="button"
      key={id}
      data-cesta={id}
      className={`cesta ${mala === id ? "mala" : ""}`}
      aria-label={`Lugar: ${palabra(id).texto}`}
      disabled={p.resuelto}
      onClick={() => poner(id)}
    >
      <ImagenPalabra id={id} />
      <span className="texto">{palabra(id).texto}</span>
      <span className="adentro">
        {fila.slice(0, listas).map(
          (c) =>
            c.cesta === id && (
              <span key={c.palabra} className="chiquito">
                <ImagenPalabra id={c.palabra} />
              </span>
            ),
        )}
      </span>
      {fallos >= 2 && actual?.cesta === id && (
        <span className="marca pista">
          <Mano />
        </span>
      )}
    </button>
  );
  return (
    <div className="clasificar">
      {dibujarCesta(cestas[0])}
      <div className="turno-cosa">
        {actual && (
          <button
            type="button"
            className="cosa"
            aria-label={palabra(actual.palabra).texto}
            style={mover && { transform: `translate(${mover.x}px, ${mover.y}px)` }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              inicio.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerMove={(e) => {
              const d = inicio.current;
              if (d) setMover({ x: e.clientX - d.x, y: e.clientY - d.y });
            }}
            onPointerUp={soltar}
            onPointerCancel={() => {
              inicio.current = undefined;
              setMover(undefined);
            }}
          >
            <ImagenPalabra id={actual.palabra} />
          </button>
        )}
      </div>
      {dibujarCesta(cestas[1])}
    </div>
  );
}
