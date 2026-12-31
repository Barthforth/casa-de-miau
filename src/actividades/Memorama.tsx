import { useEffect, useMemo, useRef, useState } from "react";
import type { Ejercicio } from "../../contenido/esquema.ts";
import { ImagenPalabra } from "../componentes/Piezas.tsx";
import { palabra, publico } from "../contenido.ts";
import { mezclar } from "../dominio/ronda.ts";
import type { PropsPropias } from "./Ordenar.tsx";

/** Encuentra los pares. Voltear de más es parte del juego: no cuenta como error. */
export function Memorama(
  p: PropsPropias & { ejercicio: Extract<Ejercicio, { tipo: "memorama" }> },
) {
  const { pares, conPalabras } = p.ejercicio;
  const cartas = useMemo(
    () =>
      mezclar(
        pares.flatMap((id) => [
          { id, clave: `${id}-1`, escrita: false },
          { id, clave: `${id}-2`, escrita: conPalabras },
        ]),
      ),
    [pares, conPalabras],
  );
  const [abiertas, setAbiertas] = useState<string[]>([]);
  const [halladas, setHalladas] = useState<string[]>([]);
  const reloj = useRef(0);
  useEffect(() => () => clearTimeout(reloj.current), []);

  const tocar = (carta: (typeof cartas)[number]) => {
    if (abiertas.length === 2) {
      // Tocar otra carta voltea de inmediato las dos que no eran par.
      clearTimeout(reloj.current);
    }
    const vistas = abiertas.length === 2 ? [] : abiertas;
    if (vistas.includes(carta.clave)) return;
    const primera = cartas.find((c) => c.clave === vistas[0]);
    if (primera?.id === carta.id) {
      const todas = [...halladas, carta.id];
      setHalladas(todas);
      setAbiertas([]);
      if (todas.length === pares.length) p.alCompletar();
      else p.alDecir([`pal-${carta.id}`, "es-par"]);
      return;
    }
    setAbiertas([...vistas, carta.clave]);
    p.alDecir([`pal-${carta.id}`]);
    if (primera) reloj.current = window.setTimeout(() => setAbiertas([]), 1800);
  };

  return (
    <div className={`memorama de-${cartas.length}`}>
      {cartas.map((c, i) => {
        const hallada = halladas.includes(c.id);
        const vista = hallada || abiertas.includes(c.clave);
        return (
          <button
            type="button"
            key={c.clave}
            className={`carta ${vista ? "vista" : ""} ${hallada ? "hallada" : ""}`}
            aria-label={vista ? palabra(c.id).texto : `Carta ${i + 1}`}
            data-carta={c.id}
            disabled={hallada || p.resuelto}
            onClick={() => tocar(c)}
          >
            {vista ? (
              c.escrita ? (
                <span className="silaba">{palabra(c.id).texto.toLowerCase()}</span>
              ) : (
                <ImagenPalabra id={c.id} />
              )
            ) : (
              <img className="imagen" src={publico("img/stickers/estambre.webp")} alt="" />
            )}
          </button>
        );
      })}
    </div>
  );
}
