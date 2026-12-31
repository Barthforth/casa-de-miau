import { useVoz } from "../audio/useVoz.ts";
import { Casita, Estrella, Mapa, Moneda, Repetir } from "../componentes/Iconos.tsx";
import { Boton, BotonRepetir, Miau } from "../componentes/Piezas.tsx";
import type { Resultado } from "./Ronda.tsx";

export function Fin(p: {
  resultado: Resultado;
  alRepetir: () => void;
  alMapa: () => void;
  alCasa: () => void;
}) {
  const { estrellas, puntos } = p.resultado;
  const { repetir } = useVoz([`fin-${estrellas}`, puntos > 0 ? `puntos-${puntos}` : "fin-repaso"]);
  return (
    <main className="pantalla fin">
      <header>
        <span />
        <BotonRepetir alTocar={repetir} />
      </header>
      <section className="centro">
        <Miau pose="celebrando" />
        <div className="logro">
          <div className="estrellas grandes" role="img" aria-label={`${estrellas} de 3 estrellas`}>
            {[1, 2, 3].map((n) => (
              <Estrella key={n} llena={n <= estrellas} />
            ))}
          </div>
          {puntos > 0 && (
            <div className="ganados">
              <Moneda />+{puntos}
            </div>
          )}
        </div>
      </section>
      <nav>
        <Boton nombre="Jugar otra vez" alTocar={p.alRepetir}>
          <Repetir />
        </Boton>
        <Boton nombre="Ir al mapa" clase="principal" alTocar={p.alMapa}>
          <Mapa />
        </Boton>
        <Boton nombre="Ir a tu casa" alTocar={p.alCasa}>
          <Casita />
        </Boton>
      </nav>
    </main>
  );
}
