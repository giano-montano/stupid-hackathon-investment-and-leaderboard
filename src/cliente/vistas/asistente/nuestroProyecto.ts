// Navegación a "Nuestro proyecto" (ticket 09). Se abre con el hash #proyecto (así el botón "atrás"
// del celular vuelve a Mi equipo) y, si el evento ya pasó, se abre solo al volver con la sesión guardada.
import { useCallback, useEffect, useState } from "react";
import { obtenerConexion } from "../../conexion/conexion";

const HASH = "#proyecto";
/** Solo se abre automáticamente una vez por carga de página (si lo cierran, no insistimos). */
let autoAbierto = false;

export function abrirNuestroProyecto(): void {
  if (location.hash !== HASH) location.hash = HASH;
}

/** `finEvento`: ms desde los que el evento ya pasó (null mientras no haya proyecto/equipo). */
export function useNuestroProyecto(finEvento: number | null) {
  const [abierto, setAbierto] = useState(() => location.hash === HASH);

  useEffect(() => {
    const alCambiar = () => setAbierto(location.hash === HASH);
    window.addEventListener("hashchange", alCambiar);
    return () => window.removeEventListener("hashchange", alCambiar);
  }, []);

  useEffect(() => {
    if (finEvento === null || autoAbierto) return;
    autoAbierto = true;
    // Hora del servidor: corrige relojes de celular desfasados.
    if (obtenerConexion("asistente").ahoraServidor() >= finEvento) abrirNuestroProyecto();
  }, [finEvento]);

  const cerrar = useCallback(() => {
    history.replaceState(history.state, "", location.pathname + location.search);
    setAbierto(false);
  }, []);

  return { abierto, cerrar };
}
