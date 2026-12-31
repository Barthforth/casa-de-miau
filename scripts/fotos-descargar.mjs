// Descarga y optimiza solo las fotos aprobadas en contenido/fotos.json.
// Si una ya no está disponible, avisa y la app usa la ilustración.
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm } from "node:fs/promises";
import sharp from "sharp";

const { fotos } = JSON.parse(await readFile("contenido/fotos.json", "utf8"));
await mkdir("public/fotos", { recursive: true });
const vigentes = new Set(fotos.map((f) => `${f.palabra}-${f.idProveedor.slice(0, 8)}.webp`));
for (const archivo of await readdir("public/fotos")) {
  if (!vigentes.has(archivo)) await rm(`public/fotos/${archivo}`);
}
let faltan = 0;
for (const f of fotos) {
  const destino = `public/fotos/${f.palabra}-${f.idProveedor.slice(0, 8)}.webp`;
  if (existsSync(destino)) continue;
  try {
    const r = await fetch(f.archivo, {
      headers: { "User-Agent": "casa-de-miau (app educativa familiar)" },
      signal: AbortSignal.timeout(30000),
    });
    if (!r.ok) throw new Error(`respuesta ${r.status}`);
    await sharp(Buffer.from(await r.arrayBuffer()))
      .rotate()
      .resize(640, 640, { fit: "cover", position: "attention" })
      .webp({ quality: 78 })
      .toFile(destino);
  } catch (error) {
    faltan++;
    console.warn(`Sin foto de «${f.palabra}» (${error.message}); se usará la ilustración.`);
  }
}
console.log(`Fotos: ${fotos.length - faltan} de ${fotos.length} aprobadas disponibles.`);
