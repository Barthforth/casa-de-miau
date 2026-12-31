import { type DBSchema, type IDBPDatabase, openDB } from "idb";
import { combinar } from "../dominio/historial.ts";
import { diaLocal } from "../dominio/puntos.ts";
import type { DatosEvento, Evento, PerfilId } from "../dominio/tipos.ts";
import { esquemaRespaldo, type Respaldo } from "./esquema.ts";

interface Esquema extends DBSchema {
  eventos: { key: string; value: Evento; indexes: { perfil: PerfilId } };
  ajustes: { key: string; value: string };
}

/*
 * El nombre no debe cambiar: ahí vive el progreso. Para modificar la
 * estructura, sube la versión y agrega un paso; nunca borres almacenes.
 */
const NOMBRE = "casa-de-miau";
const VERSION = 1;
let conexion: Promise<IDBPDatabase<Esquema>> | undefined;

function abrir() {
  conexion ??= openDB<Esquema>(NOMBRE, VERSION, {
    upgrade(db, anterior) {
      if (anterior < 1) {
        db.createObjectStore("eventos", { keyPath: "id" }).createIndex("perfil", "perfil");
        db.createObjectStore("ajustes");
      }
    },
    terminated() {
      conexion = undefined;
    },
  }).catch((error) => {
    conexion = undefined;
    throw error;
  });
  return conexion;
}

async function idTableta(): Promise<string> {
  const tx = (await abrir()).transaction("ajustes", "readwrite");
  let id = await tx.store.get("tableta");
  if (!id) {
    id = crypto.randomUUID();
    await tx.store.put(id, "tableta");
  }
  await tx.done;
  return id;
}

export async function leerEventos(perfil: PerfilId): Promise<Evento[]> {
  return (await abrir()).getAllFromIndex("eventos", "perfil", perfil);
}

/**
 * Cada evento queda después del anterior aunque el reloj de la tableta se
 * atrase. Sin esto, una compra «anterior» a los puntos saldría gratis.
 */
export async function agregarEvento(
  perfil: PerfilId,
  datos: DatosEvento,
  ahora = new Date(),
): Promise<Evento> {
  const tableta = await idTableta();
  const tx = (await abrir()).transaction("eventos", "readwrite");
  const previos = await tx.store.index("perfil").getAll(perfil);
  const ultima = previos.reduce((max, e) => Math.max(max, e.fecha), 0);
  const evento: Evento = {
    id: crypto.randomUUID(),
    perfil,
    tableta,
    fecha: Math.max(ahora.getTime(), ultima + 1),
    dia: diaLocal(ahora),
    ...datos,
  };
  await tx.store.add(evento);
  await tx.done;
  return evento;
}

export async function exportarRespaldo(): Promise<Respaldo> {
  const eventos = await (await abrir()).getAll("eventos");
  return { formato: "casa-de-miau", version: 1, eventos: combinar(eventos, []) };
}

/** Suma lo que falta. Si el archivo no es válido, no cambia nada. */
export async function importarRespaldo(texto: string): Promise<{ nuevos: number }> {
  const { eventos } = esquemaRespaldo.parse(JSON.parse(texto));
  const tx = (await abrir()).transaction("eventos", "readwrite");
  const conocidos = new Set(await tx.store.getAllKeys());
  const nuevos = combinar(eventos, []).filter((e) => !conocidos.has(e.id));
  await Promise.all(nuevos.map((e) => tx.store.add(e)));
  await tx.done;
  return { nuevos: nuevos.length };
}

export async function pedirPersistencia(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  return (await navigator.storage.persisted()) || navigator.storage.persist();
}
