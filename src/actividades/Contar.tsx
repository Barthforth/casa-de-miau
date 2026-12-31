import { useEffect, useState } from "react";
import type { Ejercicio } from "../../contenido/esquema.ts";
import { ImagenPalabra } from "../componentes/Piezas.tsx";
import { palabra } from "../contenido.ts";
import { Opcion, type PropsOpciones } from "./Elegir.tsx";

/** Cuenta tocando cada dibujo y luego elige el número. */
export function Contar(
  p: PropsOpciones & {
    ejercicio: Extract<Ejercicio, { tipo: "contar" }>;
    /** Cuántos lleva Miau cuando cuenta en voz alta; 0 si no está contando. */
    contados: number;
  },
) {
  const { objeto, cantidad } = p.ejercicio;
  const [tocados, setTocados] = useState<number[]>([]);
  // Cuando Miau cuenta, sus números se quedan a la vista.
  const { contados } = p;
  useEffect(() => {
    if (contados > 0) setTocados(Array.from({ length: contados }, (_, i) => i));
  }, [contados]);

  const tocar = (i: number) => {
    const ya = tocados.indexOf(i);
    if (ya < 0) setTocados([...tocados, i]);
    p.alEscuchar([`num-${ya < 0 ? tocados.length + 1 : ya + 1}`]);
  };

  const { grupos } = p.ejercicio;
  const dibujar = (desde: number, cuantos: number) => (
    <div className="grupo">
      {Array.from({ length: cuantos }, (_, n) => {
        const i = desde + n;
        const numero = tocados.indexOf(i) + 1;
        return (
          <button
            type="button"
            key={i}
            className={numero ? "contable contado" : "contable"}
            aria-label={`Contar ${palabra(objeto).texto} ${i + 1}`}
            disabled={p.resuelto}
            onClick={() => tocar(i)}
          >
            <ImagenPalabra id={objeto} />
            {numero > 0 && <span className="cuenta-numero">{numero}</span>}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className={p.resuelto ? "contar resuelta" : "contar"}>
      {grupos ? (
        <div className="suma">
          {dibujar(0, grupos[0])}
          <span className="signo">+</span>
          {dibujar(grupos[0], grupos[1])}
        </div>
      ) : (
        dibujar(0, cantidad)
      )}
      <div className="opciones">
        {p.opciones.map((n) => (
          <Opcion
            key={n}
            {...p}
            id={n}
            nombre={`Número ${n}`}
            audio={`num-${n}`}
            correcta={n === String(cantidad)}
          >
            <span className="cifra">{n}</span>
          </Opcion>
        ))}
      </div>
    </div>
  );
}
