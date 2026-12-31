import { describe, expect, it } from "vitest";
import { calcularEstado, combinar } from "../src/dominio/historial.ts";
import { antojoDe, corazonesPor, esMio, proximoRegalo } from "../src/dominio/miau.ts";
import { diaLocal, estrellas, puntosPorIntento, yaDioPuntos } from "../src/dominio/puntos.ts";
import { nivelHecho, reprogramar, rondaQueToca } from "../src/dominio/ronda.ts";
import type { DatosEvento, Evento } from "../src/dominio/tipos.ts";
import { avanzarTrazo, interpolar } from "../src/dominio/trazo.ts";

let n = 0;
const evento = (datos: DatosEvento, fecha = ++n, id = `e${++n}`): Evento => ({
  id,
  perfil: "perfil-1",
  tableta: "t1",
  fecha,
  dia: "2030-01-01",
  ...datos,
});
const gana = (puntos: 0 | 3 | 6 | 10, fecha?: number, id?: string) =>
  evento(
    { tipo: "ejercicio", ejercicio: "x", habilidad: "h", intentos: 1, conPista: false, puntos },
    fecha,
    id,
  );
const compra = (objeto: string, precio: number, fecha?: number, id?: string) =>
  evento({ tipo: "compra", objeto, precio }, fecha, id);

const cinco = [1, 2, 3, 4, 5].map((i) => gana(10, i, `g${i}`));

describe("puntuación", () => {
  it("da 10, 6 y 3", () => {
    expect(puntosPorIntento(1, false)).toBe(10);
    expect(puntosPorIntento(2, false)).toBe(6);
    expect(puntosPorIntento(3, true)).toBe(3);
    expect(puntosPorIntento(9, false)).toBe(3);
  });
  it("da de 1 a 3 estrellas", () => {
    expect([5, 4, 3, 2, 0].map((a) => estrellas(a, 5))).toEqual([3, 3, 2, 1, 1]);
  });
  it("cuenta cada ejercicio una vez al día", () => {
    const hoy = [gana(10)];
    expect(yaDioPuntos(hoy, "x", "2030-01-01")).toBe(true);
    expect(yaDioPuntos(hoy, "x", "2030-01-02")).toBe(false);
    expect(yaDioPuntos(hoy, "y", "2030-01-01")).toBe(false);
  });
  it("usa el día local", () => {
    expect(diaLocal(new Date(2030, 0, 5, 23, 59))).toBe("2030-01-05");
  });
});

describe("saldo", () => {
  it("separa el saldo del total ganado", () => {
    const e = calcularEstado([...cinco, compra("cojin", 40, 9)]);
    expect(e).toMatchObject({ total: 50, saldo: 10, objetos: ["cojin"] });
  });
  it("cobra una vez un objeto repetido", () => {
    const e = calcularEstado([...cinco, compra("cojin", 40, 9), compra("cojin", 40, 10)]);
    expect(e).toMatchObject({ saldo: 10, objetos: ["cojin"] });
  });
  it("conserva la última posición y las mejores estrellas", () => {
    const e = calcularEstado([
      evento({ tipo: "colocacion", objeto: "cojin", x: 0.2, y: 0.3 }, 2),
      evento({ tipo: "colocacion", objeto: "cojin", x: 0.1, y: 0.1 }, 1),
      evento({ tipo: "ronda", ronda: "r", estrellas: 3 }, 3),
      evento({ tipo: "ronda", ronda: "r", estrellas: 1 }, 4),
    ]);
    expect(e.posiciones.cojin).toEqual({ x: 0.2, y: 0.3 });
    expect(e.estrellas.r).toBe(3);
  });
});

describe("combinación de tabletas", () => {
  const a = [...cinco, compra("cojin", 40, 10, "a1"), gana(10, 13, "a2")];
  const b = [...cinco, compra("lampara", 40, 11, "b1"), gana(6, 12, "b2")];
  it("no duplica puntos ni crea deuda", () => {
    const e = calcularEstado(combinar(a, b));
    expect(e.total).toBe(66);
    expect(e.objetos).toEqual(["cojin", "lampara"]);
    expect(e.saldo).toBe(16);
  });
  it("da lo mismo en cualquier orden y al repetirse", () => {
    const ab = combinar(a, b);
    expect(combinar(b, a)).toEqual(ab);
    expect(combinar(ab, b)).toEqual(ab);
  });
  it("nunca baja el total", () => {
    const antes = calcularEstado(a).total;
    expect(calcularEstado(combinar(a, b)).total).toBeGreaterThanOrEqual(antes);
  });
});

describe("ronda", () => {
  it("repite lo fallado una vez y no pasa de 8", () => {
    expect(reprogramar(["a", "b"], "a")).toEqual(["a", "b", "a"]);
    expect(reprogramar(["a", "b", "a"], "a")).toEqual(["a", "b", "a"]);
    const llena = ["1", "2", "3", "4", "5", "6", "7", "8"];
    expect(reprogramar(llena, "1")).toEqual(llena);
  });
});

describe("trazado", () => {
  const guia = Array.from({ length: 11 }, (_, i) => ({ x: i * 10, y: 0 }));
  it("avanza con tolerancia amplia y no retrocede", () => {
    expect(avanzarTrazo(guia, 0, { x: 0, y: 12 }, 15)).toBeGreaterThan(0);
    expect(avanzarTrazo(guia, 5, { x: 0, y: 0 }, 15)).toBe(5);
  });
  it("no acepta empezar por el final", () => {
    expect(avanzarTrazo(guia, 0, { x: 100, y: 0 }, 15)).toBe(0);
  });
  it("cuenta un movimiento rápido como continuo", () => {
    let hechos = 0;
    for (const p of interpolar({ x: -5, y: 0 }, { x: 100, y: 0 }, 5)) {
      hechos = avanzarTrazo(guia, hechos, p, 8);
    }
    expect(hechos).toBe(guia.length);
  });
});

describe("niveles", () => {
  const niveles: [{ id: string }, { id: string }] = [{ id: "a" }, { id: "b" }];
  const nada = { estrellas: {}, veces: {}, ultimaVez: {} };
  it("avanza con 2 estrellas y se queda con 1", () => {
    expect(rondaQueToca(niveles, nada).id).toBe("a");
    expect(rondaQueToca(niveles, { ...nada, estrellas: { a: 1 }, veces: { a: 1 } }).id).toBe("a");
    expect(rondaQueToca(niveles, { ...nada, estrellas: { a: 2 }, veces: { a: 1 } }).id).toBe("b");
  });
  it("nadie se atora: tras 3 vueltas pasa al siguiente", () => {
    expect(nivelHecho({ ...nada, estrellas: { a: 1 }, veces: { a: 3 } }, "a")).toBe(true);
  });
  it("con todo hecho, toca el que lleva más tiempo sin jugarse", () => {
    const todo = { estrellas: { a: 3, b: 3 }, veces: { a: 1, b: 1 }, ultimaVez: { a: 20, b: 10 } };
    expect(rondaQueToca(niveles, todo).id).toBe("b");
  });
});

describe("Miau", () => {
  const comidas = ["pescado", "croquetas", "atun", "agua-fresca"];
  const ronda = (comida?: string) =>
    evento({ tipo: "ronda", ronda: "r", estrellas: 3, ...(comida && { comida }) });
  const comer = (comida: string, corazones: 1 | 2) => evento({ tipo: "comer", comida, corazones });

  it("pide algo distinto cada día, sin azar", () => {
    const dias = ["2030-01-01", "2030-01-02", "2030-01-03", "2030-01-04"];
    expect(new Set(dias.map((d) => antojoDe(d, comidas))).size).toBe(4);
    expect(antojoDe("2030-01-05", comidas)).toBe(antojoDe("2030-01-01", comidas));
  });
  it("da 2 corazones por el antojo y 1 por lo demás", () => {
    expect(corazonesPor("atun", "atun")).toBe(2);
    expect(corazonesPor("pescado", "atun")).toBe(1);
  });
  it("la comida se gana jugando y se gasta al darla", () => {
    const e = calcularEstado([ronda("atun"), ronda("atun"), ronda(), comer("atun", 2)]);
    expect(e.comida.atun).toBe(1);
    expect(e.corazones).toBe(2);
  });
  it("si dos tabletas dieron la misma comida, no queda en negativo", () => {
    const e = calcularEstado([ronda("atun"), comer("atun", 1), comer("atun", 1)]);
    expect(e.comida.atun ?? 0).toBeGreaterThanOrEqual(0);
  });
  it("los regalos llegan en orden y no se pierden", () => {
    const cosas = [
      { id: "pastel", costo: { corazones: 12 } },
      { id: "trofeo", costo: { corazones: 5 } },
      { id: "cojin", costo: { puntos: 40 } },
    ];
    expect(proximoRegalo(cosas, 0)?.objeto.id).toBe("trofeo");
    expect(proximoRegalo(cosas, 5)?.objeto.id).toBe("pastel");
    expect(proximoRegalo(cosas, 12)).toBeUndefined();
    expect(cosas.map((c) => esMio(c, { objetos: [], corazones: 5 }))).toEqual([false, true, false]);
  });
});
