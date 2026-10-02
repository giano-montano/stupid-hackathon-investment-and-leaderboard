// Aporte de la feature "proyecto" (ticket 09) a cada proyección por rol.
// Lo que devuelvas aquí se mezcla (spread) en la vista final del rol: usa claves propias.
// Regla: nada de montos en vistaAsistente/vistaStage antes del revelado.
import type { CtxVista, Estado } from "../../tipos";
import type { Equipo } from "../equipos/estado";
import { finDiaEvento, finVentanaProyecto } from "./reglas";

function datosProyecto(eq: Equipo) {
  return { links: { ...eq.links }, descripcion: eq.descripcion };
}

/** Fechas de la ventana de edición (ms). Las vistas no conocen `ahora`: el cliente compara con la hora del servidor. */
function ventana(e: Estado) {
  return {
    /** Desde aquí el evento ya pasó: al volver, el celular abre directo "Nuestro proyecto". */
    finEvento: finDiaEvento(e.config.fechaEvento),
    /** Los miembros pueden editar mientras ahora < editableHasta. */
    editableHasta: finVentanaProyecto(e.config.fechaEvento),
  };
}

export function vistaAsistente(e: Estado, personaId: string | null, _cx: CtxVista) {
  const persona = personaId ? e.personas[personaId] : undefined;
  const eq = persona?.equipoId ? e.equipos[persona.equipoId] : undefined;
  return {
    /** Links y descripción del proyecto de mi equipo (null si no tengo equipo). */
    miProyecto: eq ? { ...datosProyecto(eq), ...ventana(e) } : null,
  };
}

export function vistaStage(_e: Estado, _cx: CtxVista) {
  return {};
}

export function vistaAdmin(e: Estado, _cx: CtxVista) {
  return {
    /** Links y descripción por equipoId (el admin los edita siempre). */
    proyectos: Object.fromEntries(Object.values(e.equipos).map((eq) => [eq.id, datosProyecto(eq)])),
    proyectoVentana: ventana(e),
  };
}

export function vistaRecap(_e: Estado) {
  return {};
}
