import type { ReactNode } from "react";
import type { RondaDatos } from "../../contenido/esquema.ts";
import { useVoz } from "../audio/useVoz.ts";
import { Casita, Estrella, Oido } from "../componentes/Iconos.tsx";
import {
  avatares,
  Boton,
  BotonRepetir,
  ImagenPalabra,
  Miau,
  Saldo,
} from "../componentes/Piezas.tsx";
import { publico, rondas } from "../contenido.ts";
import { rondaQueToca } from "../dominio/ronda.ts";
import type { Estado, PerfilId } from "../dominio/tipos.ts";

const dibujos: Record<string, ReactNode> = {
  rimas: (
    <>
      <ImagenPalabra id="gato" />
      <ImagenPalabra id="pato" />
    </>
  ),
  sonidos: (
    <>
      <Oido />
      <ImagenPalabra id="oso" />
    </>
  ),
  trazos: <Miau pose="escribiendo" />,
  contar: (
    <>
      <ImagenPalabra id="pez" />
      <span className="cifra">1</span>
    </>
  ),
  numeros: <span className="cifra">123</span>,
};
const grupos = Object.values(Object.groupBy(rondas, (r) => r.grupo)) as [
  RondaDatos,
  ...RondaDatos[],
][];

export function Mapa(p: {
  perfil: PerfilId;
  estado: Estado;
  alJugar: (ronda: string) => void;
  alIrCasa: () => void;
  alSalir: () => void;
}) {
  const turnos = grupos.map((g) => rondaQueToca(g, p.estado.ultimaVez));
  const audios = [p.perfil, "mapa", ...turnos.map((r) => r.nombre), "nombre-casa"];
  const { sonando, repetir } = useVoz(audios);
  const nombrada = (audio: string) => (audios[sonando] === audio ? "nombrada" : "");
  return (
    <main className="pantalla mapa">
      <header>
        <Boton nombre="Cambiar de perfil" clase={`avatar chico ${p.perfil}`} alTocar={p.alSalir}>
          <img src={publico(avatares[p.perfil].imagen)} alt="" draggable={false} />
        </Boton>
        <Saldo puntos={p.estado.saldo} />
        <BotonRepetir alTocar={repetir} />
      </header>
      <section className="estaciones">
        {turnos.map((r) => (
          <Boton
            key={r.grupo}
            nombre={r.letrero}
            clase={`estacion ${nombrada(r.nombre)}`}
            alTocar={() => p.alJugar(r.id)}
          >
            <span className="dibujo">{dibujos[r.grupo]}</span>
            <span className="texto">{r.letrero}</span>
            <span className="estrellas">
              {[1, 2, 3].map((n) => (
                <Estrella key={n} llena={(p.estado.estrellas[r.id] ?? 0) >= n} />
              ))}
            </span>
          </Boton>
        ))}
        <Boton
          nombre="Tu casa"
          clase={`estacion casa ${nombrada("nombre-casa")}`}
          alTocar={p.alIrCasa}
        >
          <span className="dibujo">
            <Casita />
          </span>
          <span className="texto">Tu casa</span>
        </Boton>
      </section>
    </main>
  );
}
