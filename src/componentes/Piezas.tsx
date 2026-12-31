import type { ReactNode } from "react";
import { palabra, publico } from "../contenido.ts";
import type { PerfilId } from "../dominio/tipos.ts";
import { Altavoz, Moneda } from "./Iconos.tsx";

export type Pose =
  | "saludando"
  | "escuchando"
  | "pensando"
  | "celebrando"
  | "animando"
  | "escribiendo"
  | "descansando";

export const Miau = ({ pose }: { pose: Pose }) => (
  <img className="miau" src={publico(`img/mascota/${pose}.webp`)} alt="" draggable={false} />
);

export function Boton(props: {
  nombre: string;
  alTocar: () => void;
  children: ReactNode;
  clase?: string;
  deshabilitado?: boolean;
}) {
  return (
    <button
      type="button"
      className={`boton ${props.clase ?? ""}`}
      aria-label={props.nombre}
      onClick={props.alTocar}
      disabled={props.deshabilitado}
    >
      {props.children}
    </button>
  );
}

export const BotonRepetir = ({ alTocar }: { alTocar: () => void }) => (
  <Boton nombre="Escuchar otra vez" clase="repetir" alTocar={alTocar}>
    <Altavoz />
  </Boton>
);

export function ImagenPalabra({ id }: { id: string }) {
  const p = palabra(id);
  return (
    <img
      className={p.esFoto ? "imagen foto" : "imagen"}
      src={p.imagen}
      alt=""
      draggable={false}
      decoding="async"
    />
  );
}

/** Los perfiles se distinguen por figura y color, sin nombres. */
export const avatares: Record<PerfilId, { nombre: string; imagen: string }> = {
  "perfil-1": { nombre: "Perfil estrella", imagen: "img/stickers/estrella.webp" },
  "perfil-2": { nombre: "Perfil flor", imagen: "img/stickers/flor.webp" },
};

export const Saldo = ({ puntos }: { puntos: number }) => (
  <div className="saldo" role="status" aria-label={`${puntos} puntos`}>
    <Moneda />
    <span>{puntos}</span>
  </div>
);
