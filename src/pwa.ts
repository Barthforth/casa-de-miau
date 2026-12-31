import { registerSW } from "virtual:pwa-register";
import { useSyncExternalStore } from "react";

interface EstadoPwa {
  /** Toda la app está guardada en la tableta. */
  lista: boolean;
  hayVersionNueva: boolean;
}
let estado: EstadoPwa = { lista: false, hayVersionNueva: false };
const oyentes = new Set<() => void>();
const cambiar = (parte: Partial<EstadoPwa>) => {
  estado = { ...estado, ...parte };
  for (const o of oyentes) o();
};

const actualizar = registerSW({
  immediate: true,
  onOfflineReady: () => cambiar({ lista: true }),
  onNeedRefresh: () => cambiar({ hayVersionNueva: true }),
});
// En visitas posteriores: si ya hay uno activo, la descarga completa terminó.
void navigator.serviceWorker?.getRegistration().then((r) => {
  if (r?.active) cambiar({ lista: true });
});

export const aplicarActualizacion = () => actualizar(true);
export const usePwa = () =>
  useSyncExternalStore(
    (o) => {
      oyentes.add(o);
      return () => oyentes.delete(o);
    },
    () => estado,
  );
