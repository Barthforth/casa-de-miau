import { type PointerEvent, useRef, useState } from "react";
import type { Objeto } from "../../contenido/esquema.ts";
import { useVoz } from "../audio/useVoz.ts";
import {
  Atras,
  Candado,
  Corazon,
  Cuartos,
  Equis,
  Mas,
  Moneda,
  Palomita,
} from "../componentes/Iconos.tsx";
import { Boton, BotonRepetir, Saldo } from "../componentes/Piezas.tsx";
import { cuartos, objetos, publico } from "../contenido.ts";
import type { Progreso } from "../datos/useProgreso.ts";
import { esMio } from "../dominio/miau.ts";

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
/** Cada mueble estrena un sitio distinto: no aparecen encimados ni sobre Miau. */
const sitios = [0.12, 0.88, 0.3, 0.72, 0, 1, 0.2, 0.1, 0.4];
const inicial = (o: Objeto): Lugar => {
  const lugar = objetos.filter((x) => x.cuarto === o.cuarto).indexOf(o);
  const [a, b] = o.zona.x;
  return acomodar(o, { x: a + (b - a) * (sitios[lugar] ?? 0.5), y: o.zona.y[1] });
};

/** Miau vive en todos los cuartos y también se puede mover. */
const miau: Objeto = {
  id: "miau",
  nombre: "miau-casa",
  cuarto: "",
  costo: { corazones: 1 },
  imagen: "img/mascota/descansando.webp",
  ancho: 0.17,
  proporcion: 0.753,
  zona: { x: [0.12, 0.88], y: [0.78, 0.96] },
};
/** Cuántos muebles caben en el catálogo sin encoger los botones. */
const porPagina = () => {
  if (innerWidth > innerHeight) return innerHeight < 720 ? 2 : 3;
  return innerWidth < 700 ? 5 : 7;
};

export function Casa(p: { progreso: Progreso; alSalir: () => void }) {
  const { estado, registrar } = p.progreso;
  const { repetir, hablar } = useVoz(["casa"]);
  const [porComprar, setPorComprar] = useState<Objeto>();
  const [elegido, setElegido] = useState<string>();
  const [arrastre, setArrastre] = useState<{ id: string } & Lugar>();
  const sala = useRef<HTMLDivElement>(null);
  const comprando = useRef(false);
  const [cuarto, setCuarto] = useState("sala");
  const [eligiendo, setEligiendo] = useState(false);
  const [pagina, setPagina] = useState(0);
  const deAqui = objetos.filter((o) => o.cuarto === cuarto);
  const mios = [miau, ...deAqui.filter((o) => esMio(o, estado))];
  const n = porPagina();
  const paginas = Math.ceil(deAqui.length / n);
  const visibles = deAqui.slice(pagina * n, pagina * n + n);
  const abierto = (desde: number) => estado.total >= desde;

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
    if (esMio(o, estado)) {
      setElegido(o.id);
      void hablar(["mover"]);
    } else if ("corazones" in o.costo) {
      void hablar([o.nombre, "regalo-falta"]);
    } else if (estado.saldo >= o.costo.puntos) {
      setPorComprar(o);
      void hablar([o.nombre, "comprar"]);
    } else {
      void hablar([o.nombre, "faltan"]);
    }
  };
  const comprar = async (o: Objeto) => {
    if (comprando.current || !("puntos" in o.costo)) return;
    comprando.current = true;
    const listo = await registrar({ tipo: "compra", objeto: o.id, precio: o.costo.puntos });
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
        <Boton
          nombre="Cambiar de cuarto"
          clase="principal"
          alTocar={() => {
            setEligiendo(true);
            void hablar(["elige-cuarto"]);
          }}
        >
          <Cuartos />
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
            key={cuarto}
            src={publico(`img/fondos/${cuarto}-1280.webp`)}
            srcSet={[960, 1280, 1920, 2560]
              .map((w) => `${publico(`img/fondos/${cuarto}-${w}.webp`)} ${w}w`)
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
                aria-label={o === miau ? "Miau" : "Mover"}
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
                  if (arrastre?.id === o.id) {
                    const antes = estado.posiciones[o.id] ?? inicial(o);
                    const seMovio = Math.hypot(arrastre.x - antes.x, arrastre.y - antes.y) > 0.01;
                    if (seMovio) colocar(o, arrastre);
                    else if (o === miau) void hablar(["miau-casa"]);
                  }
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
        {visibles.map((o) => {
          const mio = esMio(o, estado);
          const regalo = "corazones" in o.costo;
          const precio = "corazones" in o.costo ? o.costo.corazones : o.costo.puntos;
          const parte = Math.min(1, (regalo ? estado.corazones : estado.saldo) / precio);
          return (
            <Boton
              key={o.id}
              nombre={
                mio ? "Mover en la sala" : `Cuesta ${precio} ${regalo ? "corazones" : "puntos"}`
              }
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
                    {regalo ? <Corazon /> : <Moneda />}
                    {precio}
                  </span>
                  <progress max={1} value={parte} aria-hidden="true" />
                </>
              )}
            </Boton>
          );
        })}
        {paginas > 1 && (
          <Boton
            nombre="Ver más cosas"
            clase="mas"
            alTocar={() => setPagina((pagina + 1) % paginas)}
          >
            <Mas />
            <span className="puntitos">
              {Array.from({ length: paginas }, (_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: son lugares fijos
                <i key={i} className={i === pagina ? "actual" : ""} />
              ))}
            </span>
          </Boton>
        )}
      </aside>
      {eligiendo && (
        <div className="confirmar" role="dialog" aria-modal="true" aria-label="Cuartos">
          <div className="hoja cuartos">
            {cuartos.map((c) => (
              <Boton
                key={c.id}
                nombre={abierto(c.desde) ? c.letrero : `${c.letrero}: cerrado`}
                clase={`cuarto ${c.id === cuarto ? "elegido" : ""}`}
                alTocar={() => {
                  if (!abierto(c.desde)) {
                    void hablar([c.nombre, "cuarto-cerrado"]);
                    return;
                  }
                  setCuarto(c.id);
                  setPagina(0);
                  setElegido(undefined);
                  setEligiendo(false);
                  void hablar([c.nombre]);
                }}
              >
                <img src={publico(`img/fondos/${c.id}-960.webp`)} alt="" draggable={false} />
                {!abierto(c.desde) && (
                  <span className="cerrado">
                    <Candado />
                    <progress max={c.desde} value={estado.total} aria-hidden="true" />
                  </span>
                )}
              </Boton>
            ))}
          </div>
        </div>
      )}
      {porComprar && (
        <div className="confirmar" role="dialog" aria-modal="true" aria-label="¿Lo quieres?">
          <div className="hoja">
            <img src={publico(porComprar.imagen)} alt="" />
            <span className="precio">
              <Moneda />
              {"puntos" in porComprar.costo && porComprar.costo.puntos}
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
