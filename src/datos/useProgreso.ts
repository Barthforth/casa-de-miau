import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { calcularEstado } from "../dominio/historial.ts";
import { diaLocal, yaDioPuntos } from "../dominio/puntos.ts";
import type { DatosEvento, Evento, PerfilId } from "../dominio/tipos.ts";
import { agregarEvento, leerEventos } from "./almacen.ts";

export function useProgreso(perfil: PerfilId | undefined) {
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [fallo, setFallo] = useState(false);
  const lista = useRef<Evento[]>([]);

  const recargar = useCallback(async () => {
    lista.current = [];
    setEventos([]);
    if (!perfil) return;
    try {
      const leidos = await leerEventos(perfil);
      lista.current = leidos;
      setEventos(leidos);
    } catch {
      setFallo(true);
    }
  }, [perfil]);

  useEffect(() => {
    void recargar();
  }, [recargar]);

  const registrar = useCallback(
    async (datos: DatosEvento): Promise<boolean> => {
      if (!perfil) return false;
      try {
        const evento = await agregarEvento(perfil, datos);
        lista.current = [...lista.current, evento];
        setEventos(lista.current);
        return true;
      } catch {
        // El juego sigue; la zona de adultos avisa que no se pudo guardar.
        setFallo(true);
        return false;
      }
    },
    [perfil],
  );

  const daPuntosHoy = useCallback(
    (ejercicio: string) => !yaDioPuntos(lista.current, ejercicio, diaLocal(new Date())),
    [],
  );
  const estado = useMemo(() => calcularEstado(eventos), [eventos]);
  return { estado, registrar, daPuntosHoy, fallo };
}
export type Progreso = ReturnType<typeof useProgreso>;
