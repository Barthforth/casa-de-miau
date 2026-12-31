// Uso: node scripts/aplicar-revision.ts '{"fon-m":"A","foto-gato":"<id>"}'
// Aplica elecciones hechas por una persona en revision/index.html.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { esquemaFotos, esquemaVoces, type Foto } from "../contenido/esquema.ts";

const leer = (f: string) => JSON.parse(readFileSync(f, "utf8"));
const guardar = (f: string, o: unknown) => writeFileSync(f, `${JSON.stringify(o, null, 2)}\n`);
const elecciones = Object.entries(
  JSON.parse((process.argv[2] ?? "").replace(/^REVISIÓN\s*/, "")) as Record<string, string>,
);
const voces = esquemaVoces.parse(leer("contenido/voces.json"));
const manifiesto = esquemaFotos.parse(leer("contenido/fotos.json"));
const candidatas = leer("revision/candidatas.json") as Record<string, Foto[]>;

for (const [nombre, valor] of elecciones) {
  if (nombre.startsWith("foto-")) {
    const palabra = nombre.slice(5);
    manifiesto.fotos = manifiesto.fotos.filter((f) => f.palabra !== palabra);
    if (valor === "ninguna") continue;
    const foto = candidatas[palabra]?.find((c) => c.idProveedor === valor);
    if (!foto) throw new Error(`No existe esa candidata para ${palabra}`);
    manifiesto.fotos.push(foto);
    continue;
  }
  if (nombre.startsWith("voz-")) {
    console.warn(`Por rehacer: ${nombre.slice(4)}`);
    continue;
  }
  const voz = voces.voces.find((v) => v.id === nombre);
  if (voz?.tipo !== "fonema") throw new Error(`No existe el fonema ${nombre}`);
  voz.aprobado = valor !== "ninguna";
  if (voz.aprobado)
    copyFileSync(`revision/fonemas/${nombre}-${valor}.ogg`, `public/audio/${nombre}.ogg`);
}
guardar("contenido/voces.json", voces);
guardar("contenido/fotos.json", esquemaFotos.parse(manifiesto));
console.log(`Aplicadas ${elecciones.length} elecciones.`);
