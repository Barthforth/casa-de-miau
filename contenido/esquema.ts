import { z } from "zod";

const id = z.string().regex(/^[a-z0-9-]+$/);
const audios = z.array(id).min(1);
const comun = { id, habilidad: id, instruccion: audios, explicacion: audios };
const fraccion = z.number().min(0).max(1);
const rango = z.tuple([fraccion, fraccion]).refine(([a, b]) => a <= b, "rango invertido");

export const esquemaEjercicio = z.discriminatedUnion("tipo", [
  z.object({
    ...comun,
    tipo: z.literal("elegir"),
    estimulo: id.optional(),
    opciones: z.array(id).min(2).max(3),
    correcta: id,
  }),
  z.object({
    ...comun,
    tipo: z.literal("trazar"),
    letra: z.string().length(1).optional(),
    trazos: z.array(z.string().startsWith("M")).min(1),
    /** Lo que se dice al terminar, después de felicitar. */
    cierre: audios.optional(),
  }),
  z.object({
    ...comun,
    tipo: z.literal("contar"),
    objeto: id,
    cantidad: z.number().int().min(1).max(10),
    opciones: z.array(z.number().int().min(1).max(10)).min(2).max(3),
  }),
]);

export const esquemaMundo = z.object({
  mundo: id,
  /** true mientras falte confirmar la relación con el plan vigente de la SEP. */
  revisarSEP: z.boolean(),
  rondas: z.array(
    z.object({
      id,
      /** Las rondas del mismo grupo comparten un botón del mapa y se alternan. */
      grupo: id,
      letrero: z.string(),
      nombre: id,
      ejercicios: z.array(esquemaEjercicio).min(5).max(8),
    }),
  ),
});

export const esquemaPalabras = z.object({
  palabras: z.array(
    z.object({ id, texto: z.string(), busqueda: z.string(), ilustracion: z.string() }),
  ),
});

export const esquemaObjetos = z.object({
  objetos: z.array(
    z.object({
      id,
      nombre: id,
      precio: z.number().int().positive(),
      imagen: z.string(),
      /** Ancho como fracción del ancho de la sala. */
      ancho: fraccion,
      proporcion: z.number().positive(),
      /** Dónde puede ir su base, en fracciones de la imagen de la sala. */
      zona: z.object({ x: rango, y: rango }),
      repisas: z.array(fraccion).optional(),
    }),
  ),
});

export const esquemaVoces = z.object({
  motor: z.string(),
  modelo: z.string(),
  voces: z.array(
    z.discriminatedUnion("tipo", [
      z.object({ id, tipo: z.literal("frase"), texto: z.string() }),
      z.object({ id, tipo: z.literal("palabra"), texto: z.string() }),
      /** Una palabra con su primer sonido estirado. */
      z.object({ id, tipo: z.literal("alargada"), texto: z.string(), palabra: z.string() }),
      z.object({
        id,
        tipo: z.literal("fonema"),
        texto: z.string(),
        ipa: z.string(),
        /** Solo una persona puede cambiarlo a true, después de escucharlo. */
        aprobado: z.boolean(),
      }),
    ]),
  ),
});

export const esquemaFotos = z.object({
  fotos: z.array(
    z.object({
      palabra: id,
      proveedor: z.literal("openverse"),
      idProveedor: z.string(),
      titulo: z.string(),
      autor: z.string(),
      pagina: z.url({ protocol: /^https$/ }),
      archivo: z.url({ protocol: /^https$/ }),
      licencia: z.enum(["cc0", "pdm", "by"]),
      versionLicencia: z.string(),
      urlLicencia: z.url(),
    }),
  ),
});

export type Ejercicio = z.infer<typeof esquemaEjercicio>;
export type RondaDatos = z.infer<typeof esquemaMundo>["rondas"][number];
export type Mundo = z.infer<typeof esquemaMundo>;
export type Palabra = z.infer<typeof esquemaPalabras>["palabras"][number];
export type Objeto = z.infer<typeof esquemaObjetos>["objetos"][number];
export type Foto = z.infer<typeof esquemaFotos>["fotos"][number];
