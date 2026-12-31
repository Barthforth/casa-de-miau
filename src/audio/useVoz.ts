import { useCallback, useEffect, useState } from "react";
import { callar, decir } from "./reproductor.ts";

/**
 * Dice una instrucción al entrar y permite repetirla.
 * `sonando` es la posición del audio actual, o -1 en silencio.
 */
export function useVoz(ids: readonly string[]) {
  const [sonando, setSonando] = useState(-1);
  const clave = ids.join("|");
  const hablar = useCallback(async (lista: readonly string[]) => {
    const completo = await decir(lista, setSonando);
    if (completo) setSonando(-1);
    return completo;
  }, []);
  const repetir = useCallback(() => hablar(clave.split("|")), [hablar, clave]);
  useEffect(() => {
    void repetir();
    return () => {
      callar();
      setSonando(-1);
    };
  }, [repetir]);
  return { sonando, repetir, hablar };
}
