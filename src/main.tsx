import "@fontsource/andika/latin-400.css";
import "@fontsource/andika/latin-700.css";
import "./estilos.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";

document.addEventListener("contextmenu", (e) => e.preventDefault());
createRoot(document.getElementById("raiz") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
