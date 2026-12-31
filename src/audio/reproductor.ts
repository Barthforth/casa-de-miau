import { publico } from "../contenido.ts";

let contexto: AudioContext | undefined;
let turno = 0;
let actual: AudioBufferSourceNode | undefined;
const memoria = new Map<string, Promise<AudioBuffer | null>>();

const esperar = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function cargar(ctx: AudioContext, id: string): Promise<AudioBuffer | null> {
  let audio = memoria.get(id);
  if (!audio) {
    audio = fetch(publico(`audio/${id}.ogg`))
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((datos) => ctx.decodeAudioData(datos))
      .catch(() => {
        // Un audio que falla no detiene el juego y se vuelve a intentar después.
        memoria.delete(id);
        return null;
      });
    memoria.set(id, audio);
  }
  return audio;
}

export function callar(): void {
  turno++;
  try {
    actual?.stop();
  } catch {
    // Ya había terminado.
  }
  actual = undefined;
}

/**
 * Dice varios audios seguidos. Un nuevo llamado interrumpe al anterior.
 * Devuelve true si llegó al final y false si se interrumpió o el navegador
 * todavía no permite sonido (falta el primer toque).
 */
export async function decir(
  ids: readonly string[],
  alDecir?: (i: number) => void,
): Promise<boolean> {
  callar();
  const mio = turno;
  try {
    contexto ??= new AudioContext();
  } catch {
    return false;
  }
  const ctx = contexto;
  if (ctx.state !== "running") await Promise.race([ctx.resume().catch(() => {}), esperar(400)]);
  if (mio !== turno || ctx.state !== "running") return false;
  const pistas = ids.map((id) => cargar(ctx, id));
  for (const [i, pista] of pistas.entries()) {
    const buffer = await pista;
    if (mio !== turno) return false;
    alDecir?.(i);
    if (!buffer) continue;
    const fuente = ctx.createBufferSource();
    fuente.buffer = buffer;
    fuente.connect(ctx.destination);
    actual = fuente;
    await new Promise<void>((fin) => {
      fuente.onended = () => fin();
      fuente.start();
    });
    if (mio !== turno) return false;
    await esperar(120);
    if (mio !== turno) return false;
  }
  return true;
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) void contexto?.suspend();
  else void contexto?.resume().catch(() => {});
});
