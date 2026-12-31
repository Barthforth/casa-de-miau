import type { ReactNode } from "react";
import { Oido } from "../componentes/Iconos.tsx";
import { ImagenPalabra, Miau } from "../componentes/Piezas.tsx";

const dos = (a: string, b: string) => (
  <>
    <ImagenPalabra id={a} />
    <ImagenPalabra id={b} />
  </>
);
const letras = (t: string) => <span className="cifra">{t}</span>;

export const dibujoDeMundo: Record<string, ReactNode> = {
  lenguajes: letras("abc"),
  numeros: letras("123"),
  naturaleza: dos("arbol", "ajolote"),
  "vida-diaria": dos("feliz", "mochila"),
};
export const dibujoDeJuego: Record<string, ReactNode> = {
  rimas: dos("gato", "pato"),
  sonidos: (
    <>
      <Oido />
      <ImagenPalabra id="oso" />
    </>
  ),
  letras: letras("a e"),
  silabas: letras("ga·to"),
  palabras: (
    <>
      <ImagenPalabra id="sol" />
      {letras("sol")}
    </>
  ),
  trazos: <Miau pose="escribiendo" />,
  contar: (
    <>
      <ImagenPalabra id="pez" />
      {letras("1")}
    </>
  ),
  numeros: letras("123"),
  sumar: letras("1+1"),
  comparar: letras("5>2"),
  figuras: dos("circulo", "triangulo"),
  series: (
    <>
      <ImagenPalabra id="pez" />
      <ImagenPalabra id="flor" />
      {letras("?")}
    </>
  ),
  animales: dos("ballena", "vaca"),
  memorama: dos("estrella", "estrella"),
  crecer: dos("semilla", "arbol"),
  mexico: dos("nopal", "pinata"),
  adivinanzas: (
    <>
      <ImagenPalabra id="rana" />
      {letras("?")}
    </>
  ),
  emociones: dos("feliz", "triste"),
  rutinas: dos("cepillo", "cama"),
  guardar: dos("ropa", "juguetes"),
  colores: dos("rojo", "azul"),
};
