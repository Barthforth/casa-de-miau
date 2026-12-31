// Reúne las licencias de lo que viaja dentro de la app publicada.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const { packages } = JSON.parse(readFileSync("package-lock.json", "utf8"));
const partes = Object.entries(packages)
  .filter(([ruta, p]) => ruta && !p.dev && !p.devOptional && !ruta.includes("@types/"))
  .map(([ruta, p]) => {
    const archivo = readdirSync(ruta).find((f) => /^licen[cs]e/i.test(f));
    if (!archivo) throw new Error(`${ruta} no incluye su licencia`);
    const texto = readFileSync(`${ruta}/${archivo}`, "utf8").replaceAll("\r\n", "\n").trim();
    return `${ruta.replace("node_modules/", "")} ${p.version} (${p.license})\n\n${texto}`;
  });
writeFileSync("public/licencias-terceros.txt", `${partes.join(`\n\n${"=".repeat(72)}\n\n`)}\n`);
console.log(`Licencias de terceros: ${partes.length}`);
