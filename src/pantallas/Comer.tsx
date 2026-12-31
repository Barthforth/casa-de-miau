import { useRef, useState } from "react";
import type { Objeto } from "../../contenido/esquema.ts";
import { useVoz } from "../audio/useVoz.ts";
import { Atras, Casita, Corazon, Palomita } from "../componentes/Iconos.tsx";
import { Boton, BotonRepetir, Miau } from "../componentes/Piezas.tsx";
import { comidaDe, comidas, objetos, publico } from "../contenido.ts";
import type { Progreso } from "../datos/useProgreso.ts";
import { antojoDe, corazonesPor, proximoRegalo } from "../dominio/miau.ts";
import { diaLocal } from "../dominio/puntos.ts";

/**
 * Miau come lo que se gana jugando. Nunca pasa hambre ni se pone triste: si
 * nadie juega unos días, no se pierde nada.
 */
export function Comer(p: { progreso: Progreso; alSalir: () => void; alIrCasa: () => void }) {
  const { estado, registrar } = p.progreso;
  const antojo = antojoDe(
    diaLocal(new Date()),
    comidas.map((c) => c.id),
  );
  const { sonando, repetir, hablar } = useVoz(["comer", `antojo-${antojo}`]);
  const [bocado, setBocado] = useState<{ comida: string; vez: number }>();
  const [regalo, setRegalo] = useState<Objeto>();
  const ocupado = useRef(false);
  const meta = proximoRegalo(objetos, estado.corazones);

  const dar = async (comida: string) => {
    if (ocupado.current) return;
    if (!estado.comida[comida]) {
      void hablar([comidaDe(comida).acabada]);
      return;
    }
    ocupado.current = true;
    const corazones = corazonesPor(comida, antojo);
    const guardado = await registrar({ tipo: "comer", comida, corazones });
    if (guardado) {
      setBocado({ comida, vez: (bocado?.vez ?? 0) + 1 });
      const llego = meta && estado.corazones + corazones >= meta.meta;
      if (llego) setRegalo(meta.objeto);
      void hablar([corazones === 2 ? "nam-antojo" : "nam", ...(llego ? ["regalo-miau"] : [])]);
    }
    // El bocado dura lo suficiente para que un doble toque no gaste dos.
    setTimeout(() => {
      ocupado.current = false;
    }, 900);
  };

  return (
    <main className="pantalla comer">
      <header>
        <Boton nombre="Volver al mapa" alTocar={p.alSalir}>
          <Atras />
        </Boton>
        <div className="saldo" role="status" aria-label={`${estado.corazones} corazones`}>
          <Corazon />
          <span>{estado.corazones}</span>
        </div>
        <BotonRepetir alTocar={repetir} />
      </header>
      <section className="centro">
        <div className="comensal">
          <Miau pose={bocado ? "celebrando" : sonando >= 0 ? "saludando" : "descansando"} />
          {bocado && (
            <img
              key={bocado.vez}
              className="bocado"
              src={publico(comidaDe(bocado.comida).imagen)}
              alt=""
            />
          )}
        </div>
        <Boton
          nombre="Escuchar el antojo"
          clase="globo"
          alTocar={() => void hablar([`antojo-${antojo}`])}
        >
          <img src={publico(comidaDe(antojo).imagen)} alt="" draggable={false} />
          <span className="premio">
            <Corazon />
            <Corazon />
          </span>
        </Boton>
        {meta && (
          <div className="meta" role="img" aria-label={`Faltan ${meta.meta - estado.corazones}`}>
            <img src={publico(meta.objeto.imagen)} alt="" draggable={false} />
            <progress max={1} value={meta.parte} aria-hidden="true" />
            <span className="premio">
              <Corazon />
              {estado.corazones}/{meta.meta}
            </span>
          </div>
        )}
      </section>
      <nav className="despensa">
        {comidas.map((c) => {
          const hay = estado.comida[c.id] ?? 0;
          return (
            <Boton
              key={c.id}
              nombre={`${c.letrero}: ${hay}`}
              clase={`alimento ${hay ? "" : "vacio"}`}
              alTocar={() => void dar(c.id)}
            >
              <img src={publico(c.imagen)} alt="" draggable={false} />
              <span className="cuantos">{hay}</span>
            </Boton>
          );
        })}
      </nav>
      {regalo && (
        <div className="confirmar" role="dialog" aria-modal="true" aria-label="Un regalo de Miau">
          <div className="hoja">
            <img src={publico(regalo.imagen)} alt="" />
            <div className="respuestas">
              <Boton nombre="Seguir aquí" alTocar={() => setRegalo(undefined)}>
                <Palomita />
              </Boton>
              <Boton nombre="Verlo en tu casa" clase="principal" alTocar={p.alIrCasa}>
                <Casita />
              </Boton>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
