// Crea revision/index.html para escuchar fonemas y elegir fotos.
// La página no aprueba nada: produce un texto que la persona copia.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const leer = (f: string) => JSON.parse(readFileSync(f, "utf8"));
const escapar = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const enlace = (u: string) => (/^https:\/\//.test(u) ? escapar(u) : "#");
const guia: Record<string, [string, string]> = {
  a: ["Vocal corta y pura, como en «abeja»", "«ah» con cola o «ai»"],
  e: ["Vocal corta y pura, como en «enero»", "«ei»"],
  i: ["Vocal corta y pura, como en «isla»", "«ie»"],
  o: ["Vocal corta y pura, como en «oso»", "«ou»"],
  u: ["Vocal corta y pura, como en «uva»", "«iu»"],
  m: ["Labios cerrados y sonido sostenido", "«eme» o «ma»"],
  p: ["Explosión breve, casi sin vocal", "«pe» o «pa»"],
  s: ["Aire continuo, como una serpiente", "«ese», «es» o zumbido"],
  l: ["Lengua arriba y sonido sostenido", "«ele» o «la»"],
};
const voces = leer("contenido/voces.json").voces.filter(
  (v: { tipo: string; aprobado?: boolean }) => v.tipo === "fonema" && !v.aprobado,
);
const candidatas = existsSync("revision/candidatas.json") ? leer("revision/candidatas.json") : {};
const audios = existsSync("revision/fonemas") ? readdirSync("revision/fonemas") : [];

const escuchar = (tipos: string[]) =>
  leer("contenido/voces.json")
    .voces.filter((v: { tipo: string }) => tipos.includes(v.tipo))
    .map(
      (v: { id: string; texto: string }) =>
        `<label><audio controls preload="none" src="../public/audio/${v.id}.ogg"></audio> ${escapar(v.texto)} <input type="checkbox" name="voz-${v.id}" value="mal"> Suena mal</label>`,
    )
    .join("");
const fonemas = voces
  .map((v: { id: string; ipa: string; texto: string }) => {
    const versiones = audios.filter((a) => a.startsWith(`${v.id}-`)).sort();
    const [bien, mal] = guia[v.ipa] ?? ["", ""];
    return `<fieldset><legend>${v.texto}</legend><p><b>Debe sonar:</b> ${bien}. <b>Rechaza si suena:</b> ${mal}.</p>
${versiones
  .map((a) => {
    const n = a.slice(v.id.length + 1, -4);
    return `<label><input type="radio" name="${v.id}" value="${n}"> Versión ${n} <audio controls preload="none" src="fonemas/${a}"></audio></label>`;
  })
  .join("")}
<label><input type="radio" name="${v.id}" value="ninguna"> Ninguna sirve</label></fieldset>`;
  })
  .join("");
type C = {
  palabra: string;
  idProveedor: string;
  titulo: string;
  autor: string;
  pagina: string;
  licencia: string;
  versionLicencia: string;
  miniatura: string;
};
const fotos = Object.entries(candidatas as Record<string, C[]>)
  .map(
    ([p, lista]) =>
      `<fieldset><legend>${escapar(p)}</legend><div class="fotos">${lista
        .map(
          (c) =>
            `<label class="foto"><input type="radio" name="foto-${p}" value="${escapar(c.idProveedor)}"><img loading="lazy" src="${enlace(c.miniatura)}" alt="${escapar(c.titulo)}"><small>${escapar(c.autor)} · ${escapar(c.licencia.toUpperCase())} ${escapar(c.versionLicencia)} · <a href="${enlace(c.pagina)}" target="_blank" rel="noreferrer">ver original</a></small></label>`,
        )
        .join(
          "",
        )}<label class="foto"><input type="radio" name="foto-${p}" value="ninguna"> Ninguna: usar la ilustración</label></div></fieldset>`,
  )
  .join("");

writeFileSync(
  "revision/index.html",
  `<!doctype html><html lang="es-MX"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Revisión de Casa de Miau</title>
<style>body{font:17px/1.5 system-ui;margin:0 auto;max-width:1100px;padding:24px 24px 120px;background:#fff8ec;color:#432414}fieldset{border:2px solid #d9b48f;border-radius:14px;margin:18px 0;padding:14px;background:#fff}legend{font-weight:700;font-size:1.3em;padding:0 8px}label{display:flex;align-items:center;gap:10px;margin:8px 0}.fotos{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:14px}.foto{display:block;border:2px solid #eee;border-radius:10px;padding:8px}.foto:has(:checked){border-color:#0b7674;background:#e4f6f4}.foto img{display:block;width:100%;height:160px;object-fit:cover;border-radius:6px}footer{position:fixed;inset:auto 0 0;background:#432414;color:#fff;padding:14px 24px;display:flex;gap:16px;align-items:center}button{font:inherit;font-weight:700;padding:10px 18px;border:0;border-radius:10px;background:#ffc93c;color:#432414}</style>
<h1>Revisión de Casa de Miau</h1><p>Elige una opción por grupo y copia el resultado. Nada entra a la app sin tu elección. Las miniaturas se cargan desde Openverse.</p>
<h2>Fonemas</h2>${fonemas}<h2>Palabras alargadas</h2><p>Marca solo las que suenen mal.</p>${escuchar(["alargada"])}<h2>Sílabas</h2><p>Marca solo las que suenen mal.</p>${escuchar(["silaba"])}<h2>Palabras y frases</h2><p>Marca solo las que suenen mal.</p><details><summary>Escuchar todas</summary>${escuchar(["frase", "palabra"])}</details><h2>Fotos</h2>${fotos || "<p>Todavía no hay candidatas.</p>"}
<footer><button id="copiar">Copiar mi selección</button><span id="estado" role="status"></span></footer>
<script>copiar.onclick=async()=>{const r=Object.fromEntries([...document.querySelectorAll("input:checked")].map(i=>[i.name,i.value]));const t="REVISIÓN "+JSON.stringify(r);try{await navigator.clipboard.writeText(t);estado.textContent="Copiado: "+Object.keys(r).length+" elecciones. Pégalo en el chat."}catch{prompt("Copia este texto:",t)}}</script></html>`,
);
console.log("Abre revision/index.html");
