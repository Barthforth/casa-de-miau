import type { ReactNode } from "react";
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
import { lenguajes, publico } from "../contenido.ts";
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
};
const letreros: Record<string, string> = { rimas: "Rimas", sonidos: "Sonidos", trazos: "Trazos" };

export function Mapa(p: {
  perfil: PerfilId;
  estado: Estado;
  alJugar: (ronda: string) => void;
  alIrCasa: () => void;
  alSalir: () => void;
}) {
  const audios = [p.perfil, "mapa", ...lenguajes.rondas.map((r) => r.nombre), "nombre-casa"];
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
        {lenguajes.rondas.map((r) => (
          <Boton
            key={r.id}
            nombre={letreros[r.id] ?? r.id}
            clase={`estacion ${nombrada(r.nombre)}`}
            alTocar={() => p.alJugar(r.id)}
          >
            <span className="dibujo">{dibujos[r.id]}</span>
            <span className="texto">{letreros[r.id]}</span>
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
