// Hooks de React sobre la conexión compartida.
import { useEffect, useRef, useSyncExternalStore } from "react";
import type { EventoPayload, Rol } from "../../protocolo";
import { obtenerConexion } from "./conexion";

/**
 * Vista confirmada por el servidor + estado del socket + `enviar`.
 * `vista` es undefined hasta el primer snapshot.
 */
export function useConexion<R extends Rol>(rol: R) {
  const conexion = obtenerConexion(rol);
  const inst = useSyncExternalStore(conexion.suscribir, () => conexion.instantanea);
  return {
    ...inst,
    conexion,
    enviar: conexion.enviar.bind(conexion),
  };
}

/** Escucha eventos efímeros del servidor (anuncios, reacciones...). */
export function useEventos(rol: Rol, alEvento: (e: EventoPayload) => void): void {
  const ref = useRef(alEvento);
  ref.current = alEvento;
  useEffect(() => obtenerConexion(rol).alEvento((e) => ref.current(e)), [rol]);
}
