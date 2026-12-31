// Convierte recursos/ a WebP en public/img/. Los íconos se copian en PNG.
import { cp, mkdir, readdir } from "node:fs/promises";
import sharp from "sharp";

const webp = { quality: 84, alphaQuality: 90, effort: 5 };
for (const carpeta of ["mascota", "stickers"]) {
  await mkdir(`public/img/${carpeta}`, { recursive: true });
  for (const archivo of await readdir(`recursos/${carpeta}`)) {
    if (!archivo.endsWith(".png")) continue;
    const salida = `public/img/${carpeta}/${archivo.replace(".png", ".webp")}`;
    await sharp(`recursos/${carpeta}/${archivo}`).webp(webp).toFile(salida);
  }
}
await mkdir("public/img/fondos", { recursive: true });
for (const ancho of [960, 1280, 1920, 2560]) {
  await sharp("recursos/fondos/casa.png")
    .resize(ancho)
    .webp({ quality: 78, effort: 5 })
    .toFile(`public/img/fondos/sala-${ancho}.webp`);
}
for (const archivo of await readdir("recursos/cuartos")) {
  const nombre = archivo.replace(/\.\w+$/, "");
  for (const ancho of [960, 1280, 1920, 2560]) {
    await sharp(`recursos/cuartos/${archivo}`, { density: 144 })
      .resize(ancho)
      .webp({ quality: 80, effort: 5 })
      .toFile(`public/img/fondos/${nombre}-${ancho}.webp`);
  }
}
await cp("recursos/iconos", "public/img/iconos", { recursive: true });
console.log("Imágenes listas en public/img/");
