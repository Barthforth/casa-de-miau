// Con --estricto (publicación) también falla si queda un fonema sin aprobar.
import { validarContenido } from "./validar.ts";

const { errores, pendientes } = validarContenido();
for (const p of pendientes) console.warn(`Pendiente: ${p}`);
for (const e of errores) console.error(`Error: ${e}`);
const bloquea =
  pendientes.some((p) => p.startsWith("fonema")) && process.argv.includes("--estricto");
if (bloquea) console.error("No se publica con fonemas sin aprobar.");
if (errores.length > 0 || bloquea) process.exit(1);
console.log("Contenido válido.");
