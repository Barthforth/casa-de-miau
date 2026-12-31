import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { calcularEstado } from "../src/dominio/historial.ts";
import type { DatosEvento } from "../src/dominio/tipos.ts";

const acierto: DatosEvento = {
  tipo: "ejercicio",
  ejercicio: "rima-1",
  habilidad: "rimas",
  intentos: 1,
  conPista: false,
  puntos: 10,
};

async function tabletaNueva() {
  const { IDBFactory } = await import("fake-indexeddb");
  globalThis.indexedDB = new IDBFactory();
  vi.resetModules();
  return import("../src/datos/almacen.ts");
}

describe("guardado", () => {
  let datos: Awaited<ReturnType<typeof tabletaNueva>>;
  beforeEach(async () => {
    datos = await tabletaNueva();
  });

  it("separa los perfiles", async () => {
    await datos.agregarEvento("perfil-1", acierto);
    expect(await datos.leerEventos("perfil-1")).toHaveLength(1);
    expect(await datos.leerEventos("perfil-2")).toHaveLength(0);
  });

  it("conserva el progreso al volver a abrir la app", async () => {
    await datos.agregarEvento("perfil-1", acierto);
    vi.resetModules();
    const otraVez = await import("../src/datos/almacen.ts");
    expect(await otraVez.leerEventos("perfil-1")).toHaveLength(1);
  });

  it("si el reloj se atrasa, gastar sigue contando después de ganar", async () => {
    const compra: DatosEvento = { tipo: "compra", objeto: "cojin", precio: 10 };
    await datos.agregarEvento("perfil-1", acierto, new Date(2030, 0, 2));
    await datos.agregarEvento("perfil-1", compra, new Date(2030, 0, 1));
    expect(calcularEstado(await datos.leerEventos("perfil-1")).saldo).toBe(0);
  });

  it("restaura un respaldo dos veces sin duplicar", async () => {
    await datos.agregarEvento("perfil-1", acierto);
    const texto = JSON.stringify(await datos.exportarRespaldo());
    const otra = await tabletaNueva();
    await otra.agregarEvento("perfil-1", acierto);
    expect(await otra.importarRespaldo(texto)).toEqual({ nuevos: 1 });
    expect(await otra.importarRespaldo(texto)).toEqual({ nuevos: 0 });
    expect(await otra.leerEventos("perfil-1")).toHaveLength(2);
  });

  it.each([
    ["texto dañado", "{no es json"],
    ["archivo ajeno", JSON.stringify({ formato: "otra-app", version: 1, eventos: [] })],
  ])("rechaza %s", async (_, texto) => {
    await datos.agregarEvento("perfil-1", acierto);
    await expect(datos.importarRespaldo(texto)).rejects.toThrow();
    expect(await datos.leerEventos("perfil-1")).toHaveLength(1);
  });

  it("rechaza completo un respaldo con un evento imposible", async () => {
    await datos.agregarEvento("perfil-1", acierto);
    const respaldo = await datos.exportarRespaldo();
    const bueno = { ...respaldo.eventos[0], id: "nuevo" };
    const malo = { ...respaldo.eventos[0], id: "trampa", puntos: 9999 };
    const texto = JSON.stringify({ ...respaldo, eventos: [bueno, malo] });
    await expect(datos.importarRespaldo(texto)).rejects.toThrow();
    expect(await datos.leerEventos("perfil-1")).toHaveLength(1);
  });
});
