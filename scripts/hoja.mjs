// Uso: node scripts/hoja.mjs salida.png archivo...   Reúne imágenes para revisarlas de un vistazo.
import sharp from "sharp";

const [salida, ...archivos] = process.argv.slice(2);
const c = 230;
const partes = await Promise.all(
  archivos.map(async (f, i) => ({
    input: await sharp(f, { density: 150 }).resize(210, 210, { fit: "inside" }).png().toBuffer(),
    left: (i % 6) * c + 10,
    top: Math.floor(i / 6) * c + 10,
  })),
);
await sharp({
  create: {
    width: 6 * c,
    height: Math.ceil(archivos.length / 6) * c,
    channels: 4,
    background: "#fff1e0",
  },
})
  .composite(partes)
  .png()
  .toFile(salida);
