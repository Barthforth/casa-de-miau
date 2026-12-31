import { type PointerEvent, useRef, useState } from "react";
import type { Objeto } from "../../contenido/esquema.ts";
import { useVoz } from "../audio/useVoz.ts";
import { Atras, Equis, Moneda, Palomita } from "../componentes/Iconos.tsx";
import { Boton, BotonRepetir, Saldo } from "../componentes/Piezas.tsx";
import { objetos, publico } from "../contenido.ts";
import type { Progreso } from "../datos/useProgreso.ts";

interface Lugar {
  x: number;
  y: number;
}
const entre = (n: number, [a, b]: readonly [number, number]) => Math.min(b, Math.max(a, n));

/** Lleva cualquier punto de la sala al lugar permitido más cercano. */
export function acomodar(objeto: Objeto, lugar: Lugar): Lugar {
  const y = objeto.repisas
    ? objeto.repisas.reduce((a, b) => (Math.abs(b - lugar.y) < Math.abs(a - lugar.y) ? b : a))
    : entre(lugar.y, objeto.zona.y);
  return { x: entre(lugar.x, objeto.zona.x), y };
}
const inicial = (o: Objeto): Lugar =>
  acomodar(o, { x: (o.zona.x[0] + o.zona.x[1]) / 2, y: o.zona.y[1] });

export function Casa(p: { progreso: Progreso; alSalir: () => void }) {
  const { estado, registrar } = p.progreso;
  const { repetir, hablar } = useVoz(["casa"]);
  const [porComprar, setPorComprar] = useState<Objeto>();
  const [elegido, setElegido] = useState<string>();
  const [arrastre, setArrastre] = useState<{ id: string } & Lugar>();
  const sala = useRef<HTMLDivElement>(null);
  const comprando = useRef(false);
  const mios = objetos.filter((o) => estado.objetos.includes(o.id));

  const enSala = (e: PointerEvent): Lugar => {
    const caja = (sala.current as HTMLDivElement).getBoundingClientRect();
    return { x: (e.clientX - caja.left) / caja.width, y: (e.clientY - caja.top) / caja.height };
  };
  const colocar = (o: Objeto, lugar: Lugar) => {
    const destino = acomodar(o, lugar);
    const antes = estado.posiciones[o.id];
    if (antes && antes.x === destino.x && antes.y === destino.y) return;
    void registrar({ tipo: "colocacion", objeto: o.id, ...destino });
  };

  const tocarCatalogo = (o: Objeto) => {
    if (estado.objetos.includes(o.id)) {
      setElegido(o.id);
      void hablar(["mover"]);
    } else if (estado.saldo >= o.precio) {
      setPorComprar(o);
      void hablar([o.nombre, "comprar"]);
    } else {
      void hablar([o.nombre, "faltan"]);
    }
  };
  const comprar = async (o: Objeto) => {
    if (comprando.current) return;
    comprando.current = true;
    const listo = await registrar({ tipo: "compra", objeto: o.id, precio: o.precio });
    comprando.current = false;
    setPorComprar(undefined);
    if (!listo) return;
    setElegido(o.id);
    void hablar(["comprado"]);
  };

  return (
    <main className="pantalla casa">
      <header>
        <Boton nombre="Volver al mapa" alTocar={p.alSalir}>
          <Atras />
        </Boton>
        <Saldo puntos={estado.saldo} />
        <BotonRepetir alTocar={repetir} />
      </header>
      <div className="marco">
        <div
          ref={sala}
          className="sala"
          onPointerUp={(e) => {
            const o = mios.find((m) => m.id === elegido);
            if (o && !arrastre) colocar(o, enSala(e));
          }}
        >
          <img
            className="fondo"
            src={publico("img/fondos/casa-1280.webp")}
            srcSet={[960, 1280, 1920, 2560]
              .map((w) => `${publico(`img/fondos/casa-${w}.webp`)} ${w}w`)
              .join(", ")}
            sizes="(orientation: landscape) 82vw, 100vw"
            alt=""
            draggable={false}
          />
          {mios.map((o) => {
            const lugar =
              arrastre?.id === o.id ? arrastre : (estado.posiciones[o.id] ?? inicial(o));
            return (
              <button
                type="button"
                key={o.id}
                className={`mueble ${elegido === o.id ? "elegido" : ""}`}
                aria-label="Mover"
                style={{
                  left: `${lugar.x * 100}%`,
                  top: `${lugar.y * 100}%`,
                  width: `${o.ancho * 100}%`,
                  aspectRatio: `1 / ${o.proporcion}`,
                  zIndex: Math.round(lugar.y * 100),
                }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setElegido(o.id);
                  setArrastre({ id: o.id, ...lugar });
                }}
                onPointerMove={(e) => {
                  if (arrastre?.id !== o.id) return;
                  const dedo = enSala(e);
                  // El dedo toma el centro; la posición se guarda en la base.
                  const mitad = (o.ancho * o.proporcion * 1.6) / 2;
                  setArrastre({ id: o.id, x: dedo.x, y: dedo.y + mitad });
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  if (arrastre?.id === o.id) colocar(o, arrastre);
                  setArrastre(undefined);
                }}
                onPointerCancel={() => setArrastre(undefined)}
              >
                <img src={publico(o.imagen)} alt="" draggable={false} />
              </button>
            );
          })}
        </div>
      </div>
      <aside className="catalogo">
        {objetos.map((o) => {
          const mio = estado.objetos.includes(o.id);
          const parte = Math.min(1, estado.saldo / o.precio);
          return (
            <Boton
              key={o.id}
              nombre={mio ? "Mover en la sala" : `Cuesta ${o.precio} puntos`}
              clase={`articulo ${mio ? "mio" : ""} ${elegido === o.id ? "elegido" : ""}`}
              alTocar={() => tocarCatalogo(o)}
            >
              <img src={publico(o.imagen)} alt="" draggable={false} />
              {mio ? (
                <span className="precio">
                  <Palomita />
                </span>
              ) : (
                <>
                  <span className="precio">
                    <Moneda />
                    {o.precio}
                  </span>
                  <progress max={1} value={parte} aria-hidden="true" />
                </>
              )}
            </Boton>
          );
        })}
      </aside>
      {porComprar && (
        <div className="confirmar" role="dialog" aria-modal="true" aria-label="¿Lo quieres?">
          <div className="hoja">
            <img src={publico(porComprar.imagen)} alt="" />
            <span className="precio">
              <Moneda />
              {porComprar.precio}
            </span>
            <div className="respuestas">
              <Boton nombre="No" alTocar={() => setPorComprar(undefined)}>
                <Equis />
              </Boton>
              <Boton
                nombre="Sí, lo quiero"
                clase="principal"
                alTocar={() => void comprar(porComprar)}
              >
                <Palomita />
              </Boton>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
