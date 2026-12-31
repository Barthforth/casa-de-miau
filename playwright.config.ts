import { defineConfig } from "@playwright/test";

const url = "http://localhost:4173/casa-de-miau/";
export default defineConfig({
  testDir: "pruebas/e2e",
  timeout: 90_000,
  fullyParallel: true,
  workers: 4,
  use: { baseURL: url, hasTouch: true, locale: "es-MX" },
  webServer: {
    command: "npx vite preview --port 4173 --strictPort",
    url,
    reuseExistingServer: true,
  },
});
