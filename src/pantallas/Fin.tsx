import { useVoz } from "../audio/useVoz.ts";
import { Casita, Corazon, Estrella, Mapa, Moneda, Repetir } from "../componentes/Iconos.tsx";
import { Boton, BotonRepetir, Miau } from "../componentes/Piezas.tsx";
import { comidaDe, publico } from "../contenido.ts";
import type { Resultado } from "./Ronda.tsx";

export function Fin(p: {
  resultado: Resultado;
  alRepetir: () => void;
  alMapa: () => void;
  alComer: () => void;
  alCasa: () => void;
}) {
  const { estrellas, puntos } = p.resultado;
  const comida = p.resultado.comida ? comidaDe(p.resultado.comida) : undefined;
  const { repetir } = useVoz([
    `fin-${estrellas}`,
    puntos > 0 ? `puntos-${puntos}` : "fin-repaso",
    ...(comida ? [comida.ganada] : []),
  ]);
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
          {comida && (
            <div className="ganados comida-ganada">
              <img src={publico(comida.imagen)} alt={comida.letrero} />
              +1
            </div>
          )}
        </div>
      </section>
      <nav>
        <Boton nombre="Jugar otra vez" alTocar={p.alRepetir}>
          <Repetir />
        </Boton>
        <Boton nombre="Ver los juegos" clase="principal" alTocar={p.alMapa}>
          <Mapa />
        </Boton>
        <Boton nombre="Dar de comer a Miau" alTocar={p.alComer}>
          <Corazon />
        </Boton>
        <Boton nombre="Ir a tu casa" alTocar={p.alCasa}>
          <Casita />
        </Boton>
      </nav>
    </main>
  );
}
