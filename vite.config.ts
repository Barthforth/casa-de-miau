import { existsSync, readdirSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";

const base = "/casa-de-miau/";
// Fotos aprobadas y descargadas: palabra-idcorto.webp
const fotos = Object.fromEntries(
  (existsSync("public/fotos") ? readdirSync("public/fotos") : [])
    .filter((f) => f.endsWith(".webp"))
    .map((f) => [f.slice(0, f.lastIndexOf("-")), `fotos/${f}`]),
);
const politica =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'";

export default defineConfig({
  base,
  define: { __FOTOS__: JSON.stringify(fotos), __VERSION_APP__: JSON.stringify("0.1.0") },
  build: { target: "chrome120", assetsInlineLimit: 0 },
  plugins: [
    react(),
    {
      // Solo al compilar: la app no puede conectarse a ningún otro sitio.
      name: "politica-de-contenido",
      apply: "build",
      transformIndexHtml: () => [
        {
          tag: "meta",
          attrs: { "http-equiv": "Content-Security-Policy", content: politica },
          injectTo: "head-prepend",
        },
      ],
    },
    VitePWA({
      registerType: "prompt",
      injectRegister: false,
      manifest: {
        id: base,
        name: "Casa de Miau",
        short_name: "Miau",
        description: "Juegos cortos para aprender a leer y escribir.",
        lang: "es-MX",
        start_url: base,
        scope: base,
        display: "standalone",
        orientation: "any",
        background_color: "#fff6e6",
        theme_color: "#fff6e6",
        icons: [
          { src: "img/iconos/icono-192.png", sizes: "192x192", type: "image/png" },
          { src: "img/iconos/icono-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "img/iconos/icono-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // Todo queda guardado en la primera carga: audio, imágenes y letras.
        globPatterns: ["**/*.{js,css,html,svg,webp,png,ogg,woff2,txt}"],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: { include: ["pruebas/*.test.ts"] },
});
