// Busca candidatas en Openverse y las guarda en revision/candidatas.json.
// Sin registro hay pocas búsquedas por día: al llegar al límite se detiene y
// la siguiente ejecución continúa donde quedó. Ninguna foto se aprueba sola.
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";

if (existsSync(".env")) process.loadEnvFile(".env");
const API = "https://api.openverse.org/v1";
const leer = async (f, vacio) => (existsSync(f) ? JSON.parse(await readFile(f, "utf8")) : vacio);
const cabeceras = { "User-Agent": "casa-de-miau (app educativa familiar)" };

const { OPENVERSE_CLIENT_ID: id, OPENVERSE_CLIENT_SECRET: secreto } = process.env;
if (id && secreto) {
  const r = await fetch(`${API}/auth_tokens/token/`, {
    method: "POST",
    headers: cabeceras,
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: id,
      client_secret: secreto,
    }),
  });
  if (!r.ok) throw new Error(`Openverse rechazó la clave (${r.status})`);
  cabeceras.Authorization = `Bearer ${(await r.json()).access_token}`;
}

await mkdir("revision", { recursive: true });
const { palabras } = await leer("contenido/palabras.json");
const { fotos } = await leer("contenido/fotos.json");
const candidatas = await leer("revision/candidatas.json", {});
const listas = new Set([...fotos.map((f) => f.palabra), ...Object.keys(candidatas)]);

for (const p of palabras.filter((p) => p.busqueda && !listas.has(p.id))) {
  const consulta = new URLSearchParams({
    q: p.busqueda,
    license: "cc0,pdm,by",
    category: "photograph",
    size: "medium,large",
    mature: "false",
    page_size: "12",
  });
  const r = await fetch(`${API}/images/?${consulta}`, { headers: cabeceras });
  if (r.status === 429 || r.status === 401) {
    console.log(`Límite de búsquedas alcanzado en «${p.texto}». Vuelve a ejecutar mañana.`);
    break;
  }
  if (!r.ok) throw new Error(`Openverse respondió ${r.status}`);
  const { results } = await r.json();
  candidatas[p.id] = results.map((x) => ({
    palabra: p.id,
    proveedor: "openverse",
    idProveedor: x.id,
    titulo: x.title ?? "Sin título",
    autor: x.creator ?? "Autoría no indicada",
    pagina: x.foreign_landing_url,
    archivo: x.url,
    licencia: x.license,
    versionLicencia: x.license_version ?? "",
    urlLicencia: x.license_url,
    miniatura: x.thumbnail,
  }));
  console.log(
    `${p.texto}: ${results.length} candidatas (quedan ${r.headers.get("x-ratelimit-available-anon_search") ?? "?"} búsquedas hoy)`,
  );
  await writeFile("revision/candidatas.json", JSON.stringify(candidatas, null, 2));
}
console.log(`Con candidatas: ${Object.keys(candidatas).length} de ${palabras.length} palabras.`);
