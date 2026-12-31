import { useCallback, useMemo, useRef, useState } from "react";
import type { Ejercicio } from "../../contenido/esquema.ts";
import { Contar } from "../actividades/Contar.tsx";
import { Elegir, useOpciones } from "../actividades/Elegir.tsx";
import { Trazar } from "../actividades/Trazar.tsx";
import { useVoz } from "../audio/useVoz.ts";
import { Atras, Siguiente } from "../componentes/Iconos.tsx";
import { Boton, BotonRepetir, Miau, type Pose } from "../componentes/Piezas.tsx";
import { rondas } from "../contenido.ts";
import type { Progreso } from "../datos/useProgreso.ts";
import { estrellas, puntosPorIntento } from "../dominio/puntos.ts";
import { reprogramar } from "../dominio/ronda.ts";

export interface Resultado {
  ronda: string;
  estrellas: 1 | 2 | 3;
  puntos: number;
}
interface Salida {
  /** Intentos usados, contando el correcto. */
  intentos: number;
  conPista: boolean;
}

export function Ronda(p: {
  ronda: string;
  progreso: Progreso;
  alTerminar: (r: Resultado) => void;
  alSalir: () => void;
}) {
  const ronda = rondas.find((r) => r.id === p.ronda) ?? rondas[0];
  const ejercicios = ronda?.ejercicios ?? [];
  const [cola, setCola] = useState(() => ejercicios.map((e) => e.id));
  const [turno, setTurno] = useState(0);
  const [puntos, setPuntos] = useState(0);
  const alPrimero = useRef(0);
  const { registrar, daPuntosHoy } = p.progreso;
  const { alTerminar } = p;

  const actual = ejercicios.find((e) => e.id === cola[turno]);

  const alResolver = (s: Salida) => {
    if (!actual) return;
    const esRepaso = turno >= ejercicios.length;
    const ganados = daPuntosHoy(actual.id) ? puntosPorIntento(s.intentos, s.conPista) : 0;
    setPuntos((n) => n + ganados);
    if (!esRepaso && s.intentos === 1) alPrimero.current++;
    if (!esRepaso && s.intentos > 1) setCola((c) => reprogramar(c, actual.id));
    void registrar({
      tipo: "ejercicio",
      ejercicio: actual.id,
      habilidad: actual.habilidad,
      intentos: s.intentos,
      conPista: s.conPista,
      puntos: ganados,
    });
  };
  const alSeguir = () => {
    if (turno + 1 < cola.length) {
      setTurno(turno + 1);
      return;
    }
    const logradas = estrellas(alPrimero.current, ejercicios.length);
    void registrar({ tipo: "ronda", ronda: p.ronda, estrellas: logradas });
    alTerminar({ ronda: p.ronda, estrellas: logradas, puntos });
  };

  if (!actual) return null;
  return (
    <Turno
      key={turno}
      ejercicio={actual}
      avance={{ hechos: turno, total: cola.length }}
      alResolver={alResolver}
      alSeguir={alSeguir}
      alSalir={p.alSalir}
    />
  );
}

const pausa = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Reúne lo que cambia entre elegir una palabra y elegir un número. */
function respuestas(e: Ejercicio) {
  if (e.tipo === "elegir") return { opciones: e.opciones, correcta: e.correcta, voz: "pal-" };
  if (e.tipo === "contar")
    return { opciones: e.opciones.map(String), correcta: String(e.cantidad), voz: "num-" };
  return { opciones: [], correcta: undefined, voz: "" };
}
function cierreDe(e: Ejercicio): string[] {
  if (e.tipo === "elegir") return e.explicacion;
  if (e.tipo === "contar") return [`num-${e.cantidad}`];
  return e.cierre ?? [];
}
const felicitaciones = ["bien-1", "bien-2", "bien-3"];

function Turno(p: {
  ejercicio: Ejercicio;
  avance: { hechos: number; total: number };
  alResolver: (s: Salida) => void;
  alSeguir: () => void;
  alSalir: () => void;
}) {
  const { ejercicio } = p;
  const datos = useMemo(() => respuestas(ejercicio), [ejercicio]);
  const { correcta, voz } = datos;
  const opciones = useOpciones(datos.opciones);
  const instruccion = useMemo(
    () => [...ejercicio.instruccion, ...opciones.map((o) => `${voz}${o}`)],
    [ejercicio, opciones, voz],
  );
  const { sonando, repetir, hablar } = useVoz(instruccion);
  const [diciendo, setDiciendo] = useState<"instruccion" | "ayuda" | "cuenta">("instruccion");
  const [errores, setErrores] = useState(0);
  const [fallada, setFallada] = useState<string>();
  const [resuelto, setResuelto] = useState(false);
  // El seguro se cierra antes de volver a dibujar: un doble toque no cuenta dos veces.
  const cerrado = useRef(false);
  const siguio = useRef(false);
  const ultimoError = useRef(Number.NEGATIVE_INFINITY);
  const conPista = errores >= 2;

  const seguir = () => {
    if (siguio.current) return;
    siguio.current = true;
    p.alSeguir();
  };
  const acertar = () => {
    if (cerrado.current) return;
    cerrado.current = true;
    setResuelto(true);
    setFallada(undefined);
    p.alResolver({ intentos: errores + 1, conPista });
    const bien = felicitaciones[p.avance.hechos % felicitaciones.length] as string;
    setDiciendo("ayuda");
    // Si el audio falla, la celebración dura lo suficiente para verse.
    void Promise.all([hablar([bien, ...cierreDe(ejercicio)]), pausa(1500)]).then(([completo]) => {
      if (completo) seguir();
    });
  };
  // Trazar guarda esta función: debe ser estable y usar siempre lo más reciente.
  const reciente = useRef(acertar);
  reciente.current = acertar;
  const alCompletar = useCallback(() => reciente.current(), []);

  const elegir = (opcion: string) => {
    if (!correcta || cerrado.current) return;
    if (opcion === correcta) {
      acertar();
      return;
    }
    // Dos toques seguidos sobre lo mismo son un solo error.
    const ahora = performance.now();
    if (ahora - ultimoError.current < 700) return;
    ultimoError.current = ahora;
    const total = errores + 1;
    setErrores(total);
    setFallada(opcion);
    if (ejercicio.tipo === "contar") {
      // La explicación es la cuenta: el audio n va junto con el dibujo n.
      setDiciendo("cuenta");
      void hablar(["contamos", ...ejercicio.explicacion]).then((completo) => {
        if (!completo || total < 2) return;
        setDiciendo("ayuda");
        void hablar(["pista-numero", `num-${correcta}`]);
      });
      return;
    }
    setDiciendo("ayuda");
    void hablar(
      total >= 2
        ? ["pista", `pal-${correcta}`, ...ejercicio.explicacion]
        : ["casi", ...ejercicio.explicacion],
    );
  };
  const escuchar = (audios: string[]) => {
    setDiciendo("ayuda");
    void hablar(audios);
  };

  const hablando = sonando >= 0;
  let pose: Pose = hablando ? "escuchando" : "pensando";
  if (resuelto) pose = "celebrando";
  else if (hablando && diciendo !== "instruccion" && errores > 0) pose = "animando";
  else if (ejercicio.tipo === "trazar") pose = "escribiendo";
  const nombrada =
    diciendo === "instruccion" ? opciones[sonando - ejercicio.instruccion.length] : undefined;

  const deOpciones = {
    opciones,
    nombrada,
    fallada,
    resuelto,
    conPista,
    alElegir: elegir,
    alEscuchar: escuchar,
  };

  return (
    <main className="pantalla ronda">
      <header>
        <Boton nombre="Salir al mapa" alTocar={p.alSalir}>
          <Atras />
        </Boton>
        <div
          className="avance-ronda"
          role="img"
          aria-label={`Ejercicio ${p.avance.hechos + 1} de ${p.avance.total}`}
        >
          {Array.from({ length: p.avance.total }, (_, i) => (
            <i
              // biome-ignore lint/suspicious/noArrayIndexKey: son lugares fijos
              key={i}
              className={i < p.avance.hechos ? "hecho" : i === p.avance.hechos ? "actual" : ""}
            />
          ))}
        </div>
        <BotonRepetir
          alTocar={() => {
            setDiciendo("instruccion");
            void repetir();
          }}
        />
      </header>
      <section className="escena">
        <Miau pose={pose} />
        {ejercicio.tipo === "elegir" ? (
          <Elegir ejercicio={ejercicio} {...deOpciones} />
        ) : ejercicio.tipo === "contar" ? (
          <Contar
            ejercicio={ejercicio}
            contados={diciendo === "cuenta" ? Math.max(0, sonando) : 0}
            {...deOpciones}
          />
        ) : (
          <Trazar
            ejercicio={ejercicio}
            resuelto={resuelto}
            alCompletar={alCompletar}
            alAtorarse={() => escuchar(ejercicio.explicacion)}
          />
        )}
      </section>
      {resuelto && (
        <Boton nombre="Siguiente" clase="siguiente" alTocar={seguir}>
          <Siguiente />
        </Boton>
      )}
    </main>
  );
}
