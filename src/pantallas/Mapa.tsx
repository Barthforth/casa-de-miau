import { useVoz } from "../audio/useVoz.ts";
import { Casita, Corazon } from "../componentes/Iconos.tsx";
import {
  avatares,
  Boton,
  BotonRepetir,
  ImagenPalabra,
  Miau,
  Saldo,
} from "../componentes/Piezas.tsx";
import { comidaDe, comidas, mundos, publico } from "../contenido.ts";
import { antojoDe } from "../dominio/miau.ts";
import { diaLocal } from "../dominio/puntos.ts";
import type { Estado, PerfilId } from "../dominio/tipos.ts";
import { dibujoDeMundo } from "./dibujos.tsx";

/** Los mundos, la casa y Miau. */
export function Mapa(p: {
  perfil: PerfilId;
  estado: Estado;
  alMundo: (mundo: string) => void;
  alIrCasa: () => void;
  alComer: () => void;
  alSalir: () => void;
}) {
  const audios = [p.perfil, "mapa", ...mundos.map((m) => m.nombre), "nombre-comer", "nombre-casa"];
  const { sonando, repetir } = useVoz(audios);
  const nombrada = (audio: string) => (audios[sonando] === audio ? "nombrada" : "");
  const antojo = antojoDe(
    diaLocal(new Date()),
    comidas.map((c) => c.id),
  );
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
        {mundos.map((m) => (
          <Boton
            key={m.mundo}
            nombre={m.letrero}
            clase={`estacion ${nombrada(m.nombre)}`}
            alTocar={() => p.alMundo(m.mundo)}
          >
            <span className="dibujo">{dibujoDeMundo[m.mundo]}</span>
            <span className="texto">{m.letrero}</span>
            {/* La comida que da este mundo; un corazón marca el antojo de hoy. */}
            <span className={m.comida === antojo ? "premio antojo" : "premio"}>
              <img src={publico(comidaDe(m.comida).imagen)} alt="" draggable={false} />
              {m.comida === antojo && <Corazon />}
            </span>
          </Boton>
        ))}
        <Boton
          nombre="Dar de comer"
          clase={`estacion comer ${nombrada("nombre-comer")}`}
          alTocar={p.alComer}
        >
          <span className="dibujo">
            <Miau pose="saludando" />
            <ImagenPalabra id="pez" />
          </span>
          <span className="texto">Miau</span>
          <span className="premio antojo">
            <Corazon />
            {p.estado.corazones}
          </span>
        </Boton>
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
