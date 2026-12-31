import { useVoz } from "../audio/useVoz.ts";
import { Atras, Palomita } from "../componentes/Iconos.tsx";
import { Boton, BotonRepetir, Saldo } from "../componentes/Piezas.tsx";
import { juegosDe, mundos } from "../contenido.ts";
import { nivelHecho, rondaQueToca } from "../dominio/ronda.ts";
import type { Estado } from "../dominio/tipos.ts";
import { dibujoDeJuego } from "./dibujos.tsx";

/** Los juegos de un mundo. Cada botón abre el nivel que toca. */
export function Mundo(p: {
  mundo: string;
  estado: Estado;
  alJugar: (ronda: string) => void;
  alSalir: () => void;
}) {
  const mundo = mundos.find((m) => m.mundo === p.mundo) ?? mundos[0];
  const juegos = mundo ? juegosDe(mundo) : [];
  const audios = [
    mundo?.nombre ?? "mapa",
    "elige-juego",
    ...juegos.map((niveles) => niveles[0].nombre),
  ];
  const { sonando, repetir } = useVoz(audios);
  return (
    <main className="pantalla mundo">
      <header>
        <Boton nombre="Volver al mapa" alTocar={p.alSalir}>
          <Atras />
        </Boton>
        <Saldo puntos={p.estado.saldo} />
        <BotonRepetir alTocar={repetir} />
      </header>
      <section className={`estaciones de-${juegos.length}`}>
        {juegos.map((niveles) => {
          const toca = rondaQueToca(niveles, p.estado);
          return (
            <Boton
              key={toca.grupo}
              nombre={toca.letrero}
              clase={`estacion ${audios[sonando] === toca.nombre ? "nombrada" : ""}`}
              alTocar={() => p.alJugar(toca.id)}
            >
              <span className="dibujo">{dibujoDeJuego[toca.grupo]}</span>
              <span className="texto">{toca.letrero}</span>
              <span className="niveles">
                {niveles.map((r, i) => {
                  const hecho = nivelHecho(p.estado, r.id);
                  return (
                    <i key={r.id} className={hecho ? "hecho" : r === toca ? "actual" : ""}>
                      {hecho ? <Palomita /> : i + 1}
                    </i>
                  );
                })}
              </span>
            </Boton>
          );
        })}
      </section>
    </main>
  );
}
