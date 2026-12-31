import { existsSync, readFileSync } from "node:fs";
import {
  esquemaFotos,
  esquemaMundo,
  esquemaObjetos,
  esquemaPalabras,
  esquemaVoces,
} from "../contenido/esquema.ts";

const leer = (f: string): unknown => JSON.parse(readFileSync(`contenido/${f}.json`, "utf8"));

/** Revisa forma, referencias y archivos. Devuelve lo que impide publicar y lo pendiente. */
export function validarContenido(): { errores: string[]; pendientes: string[] } {
  const errores: string[] = [];
  const pendientes: string[] = [];
  const mundos = ["lenguajes", "numeros", "naturaleza", "vida-diaria"].map((m) =>
    esquemaMundo.parse(leer(m)),
  );
  const rondas = mundos.flatMap((m) => m.rondas);
  const { palabras } = esquemaPalabras.parse(leer("palabras"));
  const { objetos, cuartos, comidas } = esquemaObjetos.parse(leer("objetos"));
  const { voces } = esquemaVoces.parse(leer("voces"));
  const { fotos } = esquemaFotos.parse(leer("fotos"));

  const idsVoz = new Set(voces.map((v) => v.id));
  const idsPalabra = new Set(palabras.map((p) => p.id));
  const audio = (id: string, donde: string) => {
    if (!idsVoz.has(id)) errores.push(`${donde}: no existe el audio «${id}»`);
  };
  const palabra = (id: string, donde: string) => {
    if (!idsPalabra.has(id)) errores.push(`${donde}: no existe la palabra «${id}»`);
    audio(`pal-${id}`, donde);
  };
  const repetidos = (nombre: string, ids: string[]) => {
    for (const id of new Set(ids.filter((x, i) => ids.indexOf(x) !== i)))
      errores.push(`${nombre}: «${id}» está repetido`);
  };

  const ejercicios = rondas.flatMap((r) => r.ejercicios);
  repetidos(
    "ejercicios",
    ejercicios.map((e) => e.id),
  );
  repetidos(
    "voces",
    voces.map((v) => v.id),
  );
  repetidos(
    "palabras",
    palabras.map((p) => p.id),
  );
  repetidos(
    "fotos",
    fotos.map((f) => f.palabra),
  );
  repetidos(
    "rondas",
    rondas.map((r) => r.id),
  );
  for (const r of rondas) audio(r.nombre, r.id);
  for (const e of ejercicios) {
    for (const a of [...e.instruccion, ...e.explicacion]) audio(a, e.id);
    if (e.tipo === "trazar") for (const a of e.cierre ?? []) audio(a, e.id);
    if (e.tipo === "contar") {
      palabra(e.objeto, e.id);
      if (!e.opciones.includes(e.cantidad)) errores.push(`${e.id}: la cantidad no es una opción`);
      repetidos(e.id, e.opciones.map(String));
      for (const n of e.opciones) audio(`num-${n}`, e.id);
    }
    if (e.tipo === "contar" && e.grupos && e.grupos[0] + e.grupos[1] !== e.cantidad)
      errores.push(`${e.id}: los grupos no suman ${e.cantidad}`);
    if (e.tipo === "letra") {
      if (!e.opciones.includes(e.correcta)) errores.push(`${e.id}: la correcta no es una opción`);
      for (const o of e.opciones) audio(`fon-${o}`, e.id);
    }
    if (e.tipo === "comparar") {
      palabra(e.objeto, e.id);
      if (!e.opciones.includes(e.correcta)) errores.push(`${e.id}: la correcta no es una opción`);
      repetidos(e.id, e.opciones.map(String));
    }
    if (e.tipo === "ordenar") {
      if (e.estimulo) palabra(e.estimulo, e.id);
      const todas = [...e.piezas, ...(e.sobran ?? [])];
      repetidos(
        e.id,
        todas.map((x) => x.audio),
      );
      for (const x of todas) {
        audio(x.audio, e.id);
        if (x.dibujo) palabra(x.dibujo, e.id);
        if (!x.dibujo === !x.texto) errores.push(`${e.id}: cada pieza lleva texto o dibujo`);
      }
    }
    if (e.tipo === "clasificar") {
      for (const c of e.cestas) palabra(c, e.id);
      for (const c of e.cosas) {
        palabra(c.palabra, e.id);
        if (!e.cestas.includes(c.cesta)) errores.push(`${e.id}: no existe la cesta «${c.cesta}»`);
      }
    }
    if (e.tipo === "memorama") {
      repetidos(e.id, e.pares);
      for (const x of e.pares) palabra(x, e.id);
    }
    if (e.tipo !== "elegir") continue;
    for (const x of e.serie ?? []) palabra(x, e.id);
    if (!e.opciones.includes(e.correcta)) errores.push(`${e.id}: la correcta no es una opción`);
    repetidos(e.id, e.opciones);
    for (const o of e.opciones) palabra(o, e.id);
    if (e.estimulo) palabra(e.estimulo, e.id);
  }
  const idsComida = new Set(comidas.map((c) => c.id));
  for (const m of mundos) {
    audio(m.nombre, m.mundo);
    if (!idsComida.has(m.comida)) errores.push(`${m.mundo}: no existe la comida «${m.comida}»`);
  }
  for (const c of comidas) {
    for (const a of [c.ganada, c.acabada]) audio(a, c.id);
    if (!existsSync(`public/${c.imagen}`)) errores.push(`${c.id}: falta ${c.imagen}`);
  }
  for (const c of cuartos) audio(c.nombre, c.id);
  for (const p of palabras)
    if (!p.ilustracion.startsWith("img/") && !existsSync(`public/${p.ilustracion}`))
      errores.push(`${p.id}: falta ${p.ilustracion}`);
  repetidos(
    "objetos",
    objetos.map((o) => o.id),
  );
  for (const o of objetos) {
    audio(o.nombre, o.id);
    if (!cuartos.some((c) => c.id === o.cuarto)) errores.push(`${o.id}: no existe su cuarto`);
    if (!existsSync(`public/${o.imagen}`)) errores.push(`${o.id}: falta ${o.imagen}`);
  }
  const usados = new Set(
    ejercicios.flatMap((e) => [
      ...e.instruccion,
      ...e.explicacion,
      ...(e.tipo === "trazar" ? (e.cierre ?? []) : []),
      ...(e.tipo === "letra" ? e.opciones.map((o) => `fon-${o}`) : []),
    ]),
  );
  for (const v of voces) {
    const existe = existsSync(`public/audio/${v.id}.ogg`);
    if (v.tipo === "fonema" && !v.aprobado) {
      if (usados.has(v.id)) pendientes.push(`fonema ${v.texto} sin aprobar`);
      else {
        // Un sonido sin aprobar que nadie usa no debe viajar en la app.
        if (existe) errores.push(`${v.id}.ogg está incluido sin aprobar ni usarse`);
        continue;
      }
    }
    if (!existe) errores.push(`falta el audio ${v.id}.ogg`);
  }
  for (const f of fotos) palabra(f.palabra, "fotos");
  if (mundos.some((m) => m.revisarSEP))
    pendientes.push("relación con el plan de la SEP sin confirmar");
  return { errores, pendientes };
}
