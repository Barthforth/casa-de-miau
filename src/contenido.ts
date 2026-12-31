import type { Mundo, Objeto, Palabra } from "../contenido/esquema.ts";
import mundoJson from "../contenido/lenguajes.json";
import numerosJson from "../contenido/numeros.json";
import objetosJson from "../contenido/objetos.json";
import palabrasJson from "../contenido/palabras.json";

// La forma se valida con Zod antes de compilar (npm run contenido).
export const rondas = [mundoJson, numerosJson].flatMap((m) => (m as unknown as Mundo).rondas);
export const objetos = objetosJson.objetos as unknown as Objeto[];
const palabras = new Map((palabrasJson.palabras as Palabra[]).map((p) => [p.id, p]));

export const publico = (ruta: string) => `${import.meta.env.BASE_URL}${ruta}`;

export function palabra(id: string): { texto: string; imagen: string; esFoto: boolean } {
  const p = palabras.get(id);
  if (!p) throw new Error(`Palabra desconocida: ${id}`);
  const foto = __FOTOS__[id];
  return { texto: p.texto, imagen: publico(foto ?? p.ilustracion), esFoto: Boolean(foto) };
}
