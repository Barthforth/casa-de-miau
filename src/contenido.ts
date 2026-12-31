import type { Comida, Cuarto, Mundo, Objeto, Palabra, RondaDatos } from "../contenido/esquema.ts";
import lenguajesJson from "../contenido/lenguajes.json";
import naturalezaJson from "../contenido/naturaleza.json";
import numerosJson from "../contenido/numeros.json";
import objetosJson from "../contenido/objetos.json";
import palabrasJson from "../contenido/palabras.json";
import vidaJson from "../contenido/vida-diaria.json";

// La forma se valida con Zod antes de compilar (npm run contenido).
export const mundos = [lenguajesJson, numerosJson, naturalezaJson, vidaJson] as unknown as Mundo[];
export const rondas = mundos.flatMap((m) => m.rondas);
export const mundoDe = (ronda: string) =>
  mundos.find((m) => m.rondas.some((r) => r.id === ronda)) as Mundo;
/** Los juegos de un mundo, cada uno con sus niveles en orden. */
export const juegosDe = (mundo: Mundo) =>
  Object.values(Object.groupBy(mundo.rondas, (r) => r.grupo)) as [RondaDatos, ...RondaDatos[]][];

export const objetos = objetosJson.objetos as unknown as Objeto[];
export const cuartos = objetosJson.cuartos as Cuarto[];
export const comidas = objetosJson.comidas as Comida[];
export const comidaDe = (id: string) => comidas.find((c) => c.id === id) as Comida;
const palabras = new Map((palabrasJson.palabras as Palabra[]).map((p) => [p.id, p]));

export const publico = (ruta: string) => `${import.meta.env.BASE_URL}${ruta}`;

export function palabra(id: string): { texto: string; imagen: string; esFoto: boolean } {
  const p = palabras.get(id);
  if (!p) throw new Error(`Palabra desconocida: ${id}`);
  const foto = __FOTOS__[id];
  return { texto: p.texto, imagen: publico(foto ?? p.ilustracion), esFoto: Boolean(foto) };
}
