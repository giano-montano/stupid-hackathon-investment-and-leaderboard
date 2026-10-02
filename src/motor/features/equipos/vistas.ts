// Aporte de la feature "equipos" (ticket 02) a cada proyección por rol.
// Lo que devuelvas aquí se mezcla (spread) en la vista final del rol: usa claves propias.
// Regla: nada de montos en vistaAsistente/vistaStage antes del revelado.
import type { CtxVista, Estado } from "../../tipos";
import type { Equipo } from "./estado";

export interface MiembroVista {
  id: string;
  nombre: string;
}

/** Miembros del equipo (derivados de persona.equipoId), en orden de llegada al evento. */
export function miembrosDe(e: Estado, equipoId: string): MiembroVista[] {
  return Object.values(e.personas)
    .filter((p) => p.equipoId === equipoId)
    .sort((a, b) => a.creadoEn - b.creadoEn)
    .map((p) => ({ id: p.id, nombre: p.nombre }));
}

function equiposOrdenados(e: Estado): Equipo[] {
  return Object.values(e.equipos).sort((a, b) => a.orden - b.orden || a.creadoEn - b.creadoEn);
}

export function vistaAsistente(e: Estado, personaId: string | null, _cx: CtxVista) {
  const persona = personaId ? e.personas[personaId] : undefined;
  const eq = persona?.equipoId ? e.equipos[persona.equipoId] : undefined;
  return {
    /** Mi equipo (con código para compartir) o null si no tengo. */
    miEquipo: eq
      ? {
          id: eq.id,
          codigo: eq.codigo,
          nombre: eq.nombre,
          proyecto: eq.proyecto,
          /** Los miembros pueden editar nombre/proyecto hasta que empiece su pitch. */
          editable: eq.estado === "pendiente",
          miembros: miembrosDe(e, eq.id),
        }
      : null,
    /** Salir o cambiarse de equipo por cuenta propia (solo en lobby). */
    puedeCambiarEquipo: e.fase === "lobby",
  };
}

export function vistaStage(e: Estado, _cx: CtxVista) {
  // Sin códigos: el proyector no debe permitir que cualquiera se una a cualquier equipo.
  return {
    equipos: equiposOrdenados(e).map((eq) => ({
      id: eq.id,
      nombre: eq.nombre,
      proyecto: eq.proyecto,
      miembros: miembrosDe(e, eq.id),
    })),
  };
}

export function vistaAdmin(e: Estado, _cx: CtxVista) {
  return {
    equipos: equiposOrdenados(e).map((eq) => ({
      id: eq.id,
      codigo: eq.codigo,
      nombre: eq.nombre,
      proyecto: eq.proyecto,
      estado: eq.estado,
      orden: eq.orden,
      miembros: miembrosDe(e, eq.id),
    })),
  };
}

export function vistaRecap(_e: Estado) {
  return {};
}
