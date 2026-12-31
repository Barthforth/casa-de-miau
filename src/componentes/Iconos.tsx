import type { ReactNode } from "react";

const Svg = ({ children }: { children: ReactNode }) => (
  <svg
    className="icono"
    viewBox="0 0 64 64"
    fill="none"
    stroke="currentColor"
    strokeWidth="5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);
export const Altavoz = () => (
  <Svg>
    <path fill="currentColor" d="M10 25h10l14-12v38L20 39H10Z" />
    <path d="M43 24q7 8 0 16M50 16q14 16 0 32" />
  </Svg>
);
export const Atras = () => (
  <Svg>
    <path d="M28 14 10 32l18 18M12 32h42" />
  </Svg>
);
export const Siguiente = () => (
  <Svg>
    <path d="m36 14 18 18-18 18M52 32H10" />
  </Svg>
);
export const Palomita = () => (
  <Svg>
    <path strokeWidth="8" d="m12 34 14 14 26-32" />
  </Svg>
);
export const Equis = () => (
  <Svg>
    <path strokeWidth="8" d="m16 16 32 32M48 16 16 48" />
  </Svg>
);
export const Repetir = () => (
  <Svg>
    <path d="M52 32a20 20 0 1 1-7-15M46 6v12H34" />
  </Svg>
);
export const Casita = () => (
  <Svg>
    <path d="M8 32 32 10l24 22M15 28v26h34V28M27 54V40h10v14" />
  </Svg>
);
export const Mapa = () => (
  <Svg>
    <path d="m8 16 16-6 16 6 16-6v38l-16 6-16-6-16 6ZM24 10v38M40 16v38" />
  </Svg>
);
export const Oido = () => (
  <Svg>
    <path d="M18 26c0-10 7-16 15-16s15 6 15 15c0 11-11 12-11 21 0 5-4 8-8 8s-7-2-8-6" />
    <path d="M26 27c0-5 3-8 7-8s7 3 7 7-6 6-6 10" />
  </Svg>
);
export const Mano = () => (
  <Svg>
    <path
      fill="var(--crema)"
      d="M25 56 12 40c-3-4 2-8 6-5l6 5V13c0-6 8-6 8 0v16c1-4 8-3 8 1 1-3 7-2 7 2 1-3 7-2 7 3v9c0 7-4 12-9 12Z"
    />
  </Svg>
);
export const Estrella = ({ llena }: { llena: boolean }) => (
  <svg className="icono" viewBox="0 0 64 64" aria-hidden="true">
    <path
      d="m32 6 8 17 19 2-14 13 4 19-17-10-17 10 4-19L5 25l19-2Z"
      fill={llena ? "var(--amarillo)" : "none"}
      stroke="var(--cafe)"
      strokeWidth="4"
      strokeLinejoin="round"
      strokeDasharray={llena ? undefined : "5 7"}
    />
  </svg>
);
export const Moneda = () => (
  <svg className="icono" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="27" fill="var(--amarillo)" stroke="var(--cafe)" strokeWidth="5" />
    <g fill="var(--cafe)">
      <ellipse cx="32" cy="40" rx="11" ry="9" />
      <circle cx="18" cy="29" r="4.5" />
      <circle cx="27" cy="21" r="4.5" />
      <circle cx="37" cy="21" r="4.5" />
      <circle cx="46" cy="29" r="4.5" />
    </g>
  </svg>
);
export const Corazon = () => (
  <svg className="icono" viewBox="0 0 64 64" aria-hidden="true">
    <path
      d="M32 56C6 38 4 24 10 15s18-6 22 4c4-10 16-13 22-4s4 23-22 41Z"
      fill="#e2564a"
      stroke="var(--cafe)"
      strokeWidth="5"
      strokeLinejoin="round"
    />
  </svg>
);
export const Candado = () => (
  <Svg>
    <path d="M20 28V20a12 12 0 0 1 24 0v8" />
    <path fill="var(--amarillo)" d="M12 28h40v28H12Z" />
    <path d="M32 40v6" />
  </Svg>
);
export const Cuartos = () => (
  <Svg>
    <path d="M8 30 32 10l24 20v26H8ZM32 30v26M8 42h48" />
  </Svg>
);
export const Mas = () => (
  <Svg>
    <path strokeWidth="8" d="m14 24 18 18 18-18" />
  </Svg>
);
