import { z } from "zod";
import type { Evento } from "../dominio/tipos.ts";

const base = {
  id: z.string().min(1).max(64),
  perfil: z.enum(["perfil-1", "perfil-2"]),
  tableta: z.string().min(1).max(64),
  fecha: z.number().int().nonnegative(),
  dia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
};
const clave = z.string().min(1).max(64);
const parte = z.number().min(0).max(1);

export const esquemaEvento = z.discriminatedUnion("tipo", [
  z.object({
    ...base,
    tipo: z.literal("ejercicio"),
    ejercicio: clave,
    habilidad: clave,
    intentos: z.number().int().min(1).max(99),
    conPista: z.boolean(),
    puntos: z.union([z.literal(0), z.literal(3), z.literal(6), z.literal(10)]),
  }),
  z.object({
    ...base,
    tipo: z.literal("ronda"),
    ronda: clave,
    estrellas: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    comida: clave.optional(),
  }),
  z.object({
    ...base,
    tipo: z.literal("comer"),
    comida: clave,
    corazones: z.union([z.literal(1), z.literal(2)]),
  }),
  z.object({
    ...base,
    tipo: z.literal("compra"),
    objeto: clave,
    precio: z.number().int().min(0).max(10000),
  }),
  z.object({ ...base, tipo: z.literal("colocacion"), objeto: clave, x: parte, y: parte }),
]) satisfies z.ZodType<Evento>;

export const esquemaRespaldo = z.object({
  formato: z.literal("casa-de-miau"),
  version: z.literal(1),
  eventos: z.array(esquemaEvento),
});
export type Respaldo = z.infer<typeof esquemaRespaldo>;
