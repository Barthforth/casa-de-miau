import { useCallback, useEffect, useRef, useState } from "react";
import { mundoDe } from "./contenido.ts";
import { pedirPersistencia } from "./datos/almacen.ts";
import { useProgreso } from "./datos/useProgreso.ts";
import type { PerfilId } from "./dominio/tipos.ts";
import { Adultos } from "./pantallas/Adultos.tsx";
import { Casa } from "./pantallas/Casa.tsx";
import { Comer } from "./pantallas/Comer.tsx";
import { Fin } from "./pantallas/Fin.tsx";
import { Mapa } from "./pantallas/Mapa.tsx";
import { Mundo } from "./pantallas/Mundo.tsx";
import { Perfiles } from "./pantallas/Perfiles.tsx";
import { type Resultado, Ronda } from "./pantallas/Ronda.tsx";
import { usePwa } from "./pwa.ts";

type Pantalla =
  | { en: "perfiles" }
  | { en: "adultos" }
  | { en: "mapa" }
  | { en: "mundo"; mundo: string }
  | { en: "casa" }
  | { en: "comer" }
  | { en: "ronda"; ronda: string; vez: number }
  | { en: "fin"; resultado: Resultado };

/** El botón Atrás de Android regresa una pantalla en vez de cerrar la app. */
function useNavegacion() {
  const [pantalla, setPantalla] = useState<Pantalla>({ en: "perfiles" });
  const actual = useRef(pantalla);
  const conSeguro = useRef(false);
  const ir = useCallback((destino: Pantalla) => {
    actual.current = destino;
    if (destino.en !== "perfiles" && !conSeguro.current) {
      history.pushState(null, "");
      conSeguro.current = true;
    }
    setPantalla(destino);
  }, []);
  useEffect(() => {
    const atras = () => {
      conSeguro.current = false;
      const { en } = actual.current;
      if (actual.current.en === "ronda")
        ir({ en: "mundo", mundo: mundoDe(actual.current.ronda).mundo });
      else ir({ en: en === "mapa" || en === "adultos" || en === "perfiles" ? "perfiles" : "mapa" });
    };
    window.addEventListener("popstate", atras);
    return () => window.removeEventListener("popstate", atras);
  }, [ir]);
  return { pantalla, ir };
}

export function App() {
  const { pantalla, ir } = useNavegacion();
  const [perfil, setPerfil] = useState<PerfilId>();
  const progreso = useProgreso(perfil);
  const { lista } = usePwa();
  const vez = useRef(0);
  const jugar = (ronda: string) => ir({ en: "ronda", ronda, vez: ++vez.current });
  const salir = () => {
    setPerfil(undefined);
    ir({ en: "perfiles" });
  };

  if (pantalla.en === "adultos")
    return <Adultos alSalir={() => ir({ en: "perfiles" })} fallo={progreso.fallo} />;
  if (pantalla.en === "perfiles" || !perfil)
    return (
      <Perfiles
        sinConexionLista={lista}
        alAbrirAdultos={() => ir({ en: "adultos" })}
        alElegir={(id) => {
          setPerfil(id);
          void pedirPersistencia().catch(() => {});
          ir({ en: "mapa" });
        }}
      />
    );
  switch (pantalla.en) {
    case "mapa":
      return (
        <Mapa
          perfil={perfil}
          estado={progreso.estado}
          alMundo={(mundo) => ir({ en: "mundo", mundo })}
          alIrCasa={() => ir({ en: "casa" })}
          alComer={() => ir({ en: "comer" })}
          alSalir={salir}
        />
      );
    case "mundo":
      return (
        <Mundo
          mundo={pantalla.mundo}
          estado={progreso.estado}
          alJugar={jugar}
          alSalir={() => ir({ en: "mapa" })}
        />
      );
    case "comer":
      return (
        <Comer
          progreso={progreso}
          alSalir={() => ir({ en: "mapa" })}
          alIrCasa={() => ir({ en: "casa" })}
        />
      );
    case "casa":
      return <Casa progreso={progreso} alSalir={() => ir({ en: "mapa" })} />;
    case "ronda":
      return (
        <Ronda
          key={pantalla.vez}
          ronda={pantalla.ronda}
          progreso={progreso}
          alSalir={() => ir({ en: "mundo", mundo: mundoDe(pantalla.ronda).mundo })}
          alTerminar={(resultado) => ir({ en: "fin", resultado })}
        />
      );
    case "fin":
      return (
        <Fin
          resultado={pantalla.resultado}
          alRepetir={() => jugar(pantalla.resultado.ronda)}
          alMapa={() => ir({ en: "mundo", mundo: mundoDe(pantalla.resultado.ronda).mundo })}
          alComer={() => ir({ en: "comer" })}
          alCasa={() => ir({ en: "casa" })}
        />
      );
  }
}
