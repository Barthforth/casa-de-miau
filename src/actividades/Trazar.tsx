import { type PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import type { Ejercicio } from "../../contenido/esquema.ts";
import { publico } from "../contenido.ts";
import { avanzarTrazo, interpolar, type Punto } from "../dominio/trazo.ts";

const PASO = 12;
/** Unidades del dibujo (400 de ancho): perdona trazos temblorosos. */
const TOLERANCIA = 46;

function medir(d: string) {
  const camino = document.createElementNS("http://www.w3.org/2000/svg", "path");
  camino.setAttribute("d", d);
  const largo = camino.getTotalLength();
  const n = Math.max(2, Math.round(largo / PASO));
  const en = (t: number): Punto => {
    const p = camino.getPointAtLength(largo * t);
    return { x: p.x, y: p.y };
  };
  const guia = Array.from({ length: n + 1 }, (_, i) => en(i / n));
  const flechas = [0.16, 0.36, 0.56, 0.76].map((t) => {
    const a = en(t - 0.01);
    const b = en(t + 0.01);
    return { ...en(t), giro: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI };
  });
  return { d, guia, flechas };
}

export function Trazar(p: {
  ejercicio: Extract<Ejercicio, { tipo: "trazar" }>;
  resuelto: boolean;
  alCompletar: () => void;
  alAtorarse: () => void;
}) {
  const trazos = useMemo(() => p.ejercicio.trazos.map(medir), [p.ejercicio]);
  const [numero, setNumero] = useState(0);
  const [hechos, setHechos] = useState(0);
  const avance = useRef({ hechos: 0, alEmpezar: 0, sinAvance: 0 });
  const ultimo = useRef<Punto | null>(null);
  /** Solo cuenta el primer dedo: ignora la palma u otra mano. */
  const dedo = useRef<number | null>(null);
  const lienzo = useRef<SVGSVGElement>(null);
  const { alCompletar, resuelto } = p;

  const trazo = trazos[Math.min(numero, trazos.length - 1)] as ReturnType<typeof medir>;
  const { guia, flechas } = trazo;
  const inicio = guia[0] as Punto;
  const fin = guia[guia.length - 1] as Punto;
  const cerrado = Math.hypot(inicio.x - fin.x, inicio.y - fin.y) < 60;
  const punta = guia[Math.min(hechos, guia.length - 1)] as Punto;

  useEffect(() => {
    if (hechos < guia.length || resuelto) return;
    if (numero + 1 < trazos.length) {
      avance.current = { hechos: 0, alEmpezar: 0, sinAvance: 0 };
      ultimo.current = null;
      setHechos(0);
      setNumero(numero + 1);
    } else {
      alCompletar();
    }
  }, [hechos, guia, numero, trazos, alCompletar, resuelto]);

  const enDibujo = (e: PointerEvent): Punto => {
    const caja = (lienzo.current as SVGSVGElement).getBoundingClientRect();
    return {
      x: ((e.clientX - caja.left) / caja.width) * 400,
      y: ((e.clientY - caja.top) / caja.height) * 400,
    };
  };
  const pasar = (hasta: Punto) => {
    let n = avance.current.hechos;
    for (const q of interpolar(ultimo.current ?? hasta, hasta, PASO / 2))
      n = avanzarTrazo(guia, n, q, TOLERANCIA);
    ultimo.current = hasta;
    if (n !== avance.current.hechos) {
      avance.current.hechos = n;
      setHechos(n);
    }
  };
  const soltar = (e: PointerEvent) => {
    if (e.pointerId !== dedo.current) return;
    dedo.current = null;
    ultimo.current = null;
    const a = avance.current;
    a.sinAvance = a.hechos > a.alEmpezar ? 0 : a.sinAvance + 1;
    if (a.sinAvance >= 2 && !resuelto) {
      a.sinAvance = 0;
      p.alAtorarse();
    }
  };

  const recorrido = guia.slice(0, Math.max(1, hechos)).map((q) => `${q.x},${q.y}`);
  return (
    <svg
      ref={lienzo}
      className="lienzo"
      viewBox="0 0 400 400"
      role="img"
      aria-label="Camino para trazar con el dedo"
      onPointerDown={(e) => {
        if (resuelto || dedo.current !== null) return;
        dedo.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        avance.current.alEmpezar = avance.current.hechos;
        pasar(enDibujo(e));
      }}
      onPointerMove={(e) => {
        if (resuelto || e.pointerId !== dedo.current) return;
        for (const c of e.nativeEvent.getCoalescedEvents?.() ?? []) {
          pasar(enDibujo(c as unknown as PointerEvent));
        }
        pasar(enDibujo(e));
      }}
      onPointerUp={soltar}
      onPointerCancel={soltar}
    >
      {trazos.map((t, i) => (
        <path key={t.d} d={t.d} className={i < numero ? "camino hecho" : "camino"} />
      ))}
      {hechos > 0 && <polyline points={recorrido.join(" ")} className="avance" />}
      {!resuelto &&
        flechas.map((f) => (
          <path
            key={`${f.x}-${f.y}`}
            className="flecha"
            d="M-9-12 9 0-9 12"
            transform={`translate(${f.x} ${f.y}) rotate(${f.giro})`}
          />
        ))}
      {!cerrado && (
        <image
          href={publico("img/stickers/estrella.webp")}
          x={fin.x - 34}
          y={fin.y - 34}
          width="68"
          height="68"
        />
      )}
      {!resuelto && <circle className="punta" cx={punta.x} cy={punta.y} r="22" />}
    </svg>
  );
}
