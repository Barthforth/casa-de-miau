import { z } from "zod";

const id = z.string().regex(/^[a-z0-9-]+$/);
const audios = z.array(id).min(1);
const comun = { id, habilidad: id, instruccion: audios, explicacion: audios };
const fraccion = z.number().min(0).max(1);
const rango = z.tuple([fraccion, fraccion]).refine(([a, b]) => a <= b, "rango invertido");

const esquemaPieza = z.object({ audio: id, texto: z.string().optional(), dibujo: id.optional() });

export const esquemaEjercicio = z.discriminatedUnion("tipo", [
  z.object({
    ...comun,
    tipo: z.literal("elegir"),
    estimulo: id.optional(),
    /** El estímulo se ve solo como palabra escrita, sin dibujo. */
    estimuloEscrito: z.literal(true).optional(),
    /** Fila de dibujos que se repite; hay que elegir el que sigue. */
    serie: z.array(id).min(3).max(6).optional(),
    opciones: z.array(id).min(2).max(3),
    /** Qué se ve en cada opción. Si falta, dibujo y palabra. */
    muestra: z.enum(["texto", "dibujo"]).optional(),
    correcta: id,
  }),
  z.object({
    ...comun,
    tipo: z.literal("letra"),
    opciones: z.array(z.string().length(1)).min(2).max(3),
    correcta: z.string().length(1),
  }),
  z.object({
    ...comun,
    tipo: z.literal("comparar"),
    objeto: id,
    opciones: z.array(z.number().int().min(1).max(9)).min(2).max(3),
    correcta: z.number().int(),
  }),
  z.object({
    ...comun,
    tipo: z.literal("ordenar"),
    /** Dibujo de la palabra que se arma. */
    estimulo: id.optional(),
    /** En el orden correcto. Cada una es una sílaba escrita o el dibujo de una palabra. */
    piezas: z.array(esquemaPieza).min(2).max(4),
    /** Sílabas que no van. */
    sobran: z.array(esquemaPieza).max(2).optional(),
  }),
  z.object({
    ...comun,
    tipo: z.literal("clasificar"),
    cestas: z.tuple([id, id]),
    cosas: z
      .array(z.object({ palabra: id, cesta: id }))
      .min(3)
      .max(6),
  }),
  z.object({
    ...comun,
    tipo: z.literal("memorama"),
    pares: z.array(id).min(3).max(4),
    /** Une cada dibujo con su palabra escrita, en vez de dos dibujos. */
    conPalabras: z.boolean(),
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
    /** Para sumar: los dibujos se ven en dos grupos separados. */
    grupos: z.tuple([z.number().int().min(1), z.number().int().min(1)]).optional(),
    opciones: z.array(z.number().int().min(1).max(10)).min(2).max(3),
  }),
]);

export const esquemaMundo = z.object({
  mundo: id,
  letrero: z.string(),
  nombre: id,
  /** Lo que se gana para Miau al terminar una ronda de este mundo. */
  comida: id,
  /** true mientras falte confirmar la relación con el plan vigente de la SEP. */
  revisarSEP: z.boolean(),
  rondas: z.array(
    z.object({
      id,
      /** Las rondas del mismo grupo comparten un botón y son sus niveles, en orden. */
      grupo: id,
      letrero: z.string(),
      nombre: id,
      ejercicios: z.array(esquemaEjercicio).min(2).max(8),
    }),
  ),
});

export const esquemaPalabras = z.object({
  palabras: z.array(
    z.object({ id, texto: z.string(), busqueda: z.string().optional(), ilustracion: z.string() }),
  ),
});

export const esquemaObjetos = z.object({
  cuartos: z.array(
    z.object({
      id,
      nombre: id,
      letrero: z.string(),
      /** Total de puntos ganados con el que se abre. El total nunca baja. */
      desde: z.number().int().nonnegative(),
    }),
  ),
  comidas: z.array(
    z.object({
      id,
      letrero: z.string(),
      imagen: z.string(),
      /** Se dice al ganarla y cuando se acaba. */
      ganada: id,
      acabada: id,
    }),
  ),
  objetos: z.array(
    z.object({
      id,
      nombre: id,
      cuarto: id,
      /** Se canjea por puntos o lo regala Miau al juntar corazones. */
      costo: z.union([
        z.object({ puntos: z.number().int().positive() }),
        z.object({ corazones: z.number().int().positive() }),
      ]),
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
      z.object({
        id,
        tipo: z.literal("frase"),
        texto: z.string(),
        velocidad: z.number().optional(),
      }),
      z.object({
        id,
        tipo: z.literal("palabra"),
        texto: z.string(),
        /** Frase de apoyo de la que se recorta la palabra, si la normal no salió clara. */
        guion: z.string().includes("{}").optional(),
        velocidad: z.number().optional(),
      }),
      z.object({ id, tipo: z.literal("silaba"), texto: z.string() }),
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
export type Pieza = z.infer<typeof esquemaPieza>;
export type Mundo = z.infer<typeof esquemaMundo>;
export type Palabra = z.infer<typeof esquemaPalabras>["palabras"][number];
export type Cuarto = z.infer<typeof esquemaObjetos>["cuartos"][number];
export type Comida = z.infer<typeof esquemaObjetos>["comidas"][number];
export type Objeto = z.infer<typeof esquemaObjetos>["objetos"][number];
export type Foto = z.infer<typeof esquemaFotos>["fotos"][number];
