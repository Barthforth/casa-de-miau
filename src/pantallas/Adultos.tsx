import { useEffect, useRef, useState } from "react";
import type { Foto } from "../../contenido/esquema.ts";
import fotosJson from "../../contenido/fotos.json";
import { exportarRespaldo, importarRespaldo, pedirPersistencia } from "../datos/almacen.ts";
import { aplicarActualizacion, usePwa } from "../pwa.ts";

const alAzar = () => 6 + Math.floor(Math.random() * 4);

function Puerta({ alEntrar, alSalir }: { alEntrar: () => void; alSalir: () => void }) {
  const [[a, b], setCuenta] = useState(() => [alAzar(), alAzar()] as const);
  const [respuesta, setRespuesta] = useState("");
  const escribir = (n: string) => {
    const nueva = (respuesta + n).slice(0, 2);
    if (Number(nueva) === a * b) alEntrar();
    else if (nueva.length === 2) {
      setRespuesta("");
      setCuenta([alAzar(), alAzar()]);
    } else setRespuesta(nueva);
  };
  return (
    <main className="adultos puerta">
      <h1>Zona de adultos</h1>
      <p>Resuelve para entrar:</p>
      <p className="cuenta">
        {a} × {b} = {respuesta || "?"}
      </p>
      <div className="teclas">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((n) => (
          <button type="button" key={n} onClick={() => escribir(n)}>
            {n}
          </button>
        ))}
      </div>
      <button type="button" className="secundario" onClick={alSalir}>
        Regresar al juego
      </button>
    </main>
  );
}

export function Adultos({ alSalir, fallo }: { alSalir: () => void; fallo: boolean }) {
  const [dentro, setDentro] = useState(false);
  const [aviso, setAviso] = useState("");
  const [protegido, setProtegido] = useState<boolean>();
  const pwa = usePwa();
  const archivo = useRef<HTMLInputElement>(null);
  const fotos = fotosJson.fotos as unknown as Foto[];

  useEffect(() => {
    if (dentro) void pedirPersistencia().then(setProtegido, () => setProtegido(false));
  }, [dentro]);

  if (!dentro) return <Puerta alEntrar={() => setDentro(true)} alSalir={alSalir} />;

  const guardar = async () => {
    try {
      const datos = new Blob([JSON.stringify(await exportarRespaldo())], {
        type: "application/json",
      });
      const enlace = document.createElement("a");
      enlace.href = URL.createObjectURL(datos);
      enlace.download = `casa-de-miau-${new Date().toISOString().slice(0, 10)}.respaldo.json`;
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(enlace.href), 10_000);
      setAviso("Respaldo creado. Búscalo en Descargas.");
    } catch {
      setAviso("No se pudo crear el respaldo.");
    }
  };
  const restaurar = async (f: File | undefined) => {
    if (!f) return;
    try {
      const { nuevos } = await importarRespaldo(await f.text());
      setAviso(
        nuevos > 0
          ? `Listo: se agregaron ${nuevos} registros sin borrar nada.`
          : "Este respaldo ya estaba incluido. No cambió nada.",
      );
    } catch {
      setAviso("El archivo no es un respaldo válido de Casa de Miau. No cambió nada.");
    }
  };

  return (
    <main className="adultos">
      <div className="titulo">
        <h1>Zona de adultos</h1>
        <button type="button" onClick={alSalir}>
          Regresar al juego
        </button>
      </div>
      {fallo && (
        <p className="alerta" role="alert">
          La tableta no pudo guardar parte del progreso. Revisa que tenga espacio libre y crea un
          respaldo.
        </p>
      )}
      <section>
        <h2>Uso sin internet</h2>
        <p>
          {pwa.lista
            ? "✓ Lista. Ya puedes usar la app en modo avión."
            : "Se está guardando. Mantén la app abierta y con internet."}
        </p>
        <p>
          {protegido === undefined
            ? "Revisando el almacenamiento…"
            : protegido
              ? "✓ El progreso está protegido contra la limpieza automática."
              : "Chrome todavía no protege el progreso contra la limpieza automática. Suele permitirlo al instalar la app."}
        </p>
        {pwa.hayVersionNueva && (
          <button type="button" onClick={() => void aplicarActualizacion()}>
            Actualizar la app (conserva el progreso)
          </button>
        )}
      </section>
      <section>
        <h2>Respaldo</h2>
        <p>
          Guarda el progreso de los dos perfiles en un archivo. Restaurarlo suma lo que falta, sin
          duplicar puntos. Desinstalar la app o borrar los datos de Chrome elimina el progreso.
        </p>
        <button type="button" onClick={() => void guardar()}>
          Crear respaldo
        </button>
        <button type="button" onClick={() => archivo.current?.click()}>
          Restaurar respaldo
        </button>
        <input
          ref={archivo}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            void restaurar(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <p role="status">{aviso}</p>
      </section>
      <section>
        <h2>Créditos</h2>
        <p>Letra: Andika, de SIL Global (licencia OFL 1.1).</p>
        <p>Voz sintética: Kokoro-82M, voces «ef_dora» y «af_heart» (licencia Apache 2.0).</p>
        <p>
          Miau, la sala y los stickers se crearon con ChatGPT. Miau e ilustraciones: CC BY-NC-SA
          4.0. Contenido y audios: CC BY 4.0. Código: MIT. Las licencias de terceros están en
          licencias-terceros.txt, dentro de esta misma app.
        </p>
        {fotos.length > 0 && (
          <ul>
            {fotos.map((f) => (
              <li key={f.palabra}>
                «{f.titulo}», {f.autor}. {f.licencia === "by" ? "CC BY" : f.licencia.toUpperCase()}{" "}
                {f.versionLicencia} ({f.urlLicencia}). Recortada. Original: {f.pagina}
              </li>
            ))}
          </ul>
        )}
        <p>Versión {__VERSION_APP__}</p>
      </section>
    </main>
  );
}
