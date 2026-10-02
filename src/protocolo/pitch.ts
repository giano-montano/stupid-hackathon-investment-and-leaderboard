// Protocolo de la feature "pitch" (ticket 04): orden de pitches, iniciar pitch y
// acciones de admin sobre equipos (mover, eliminar). Editar cualquier equipo es `editarEquipo`
// con `equipoId` (ver equipos.ts). Todos son comandos de admin.

/** Comandos que el cliente envía (dentro de { tipo: "cmd", id, cmd }). */
export type ComandoPitch =
  /**
   * Fija el orden de pitches. `equipoIds` va del primero al último; los equipos que no estén en
   * la lista (p. ej. creados mientras el admin arrastraba) quedan al final en su orden previo.
   */
  | { tipo: "ordenar"; equipoIds: string[] }
  /** Baraja el orden de los equipos que aún no pitchearon (los que ya pitchearon quedan primero). */
  | { tipo: "ordenAleatorio" }
  /** Pasa el equipo a `pitcheando`. El primero mueve el evento a `pitches`. */
  | { tipo: "iniciarPitch"; equipoId: string }
  /** Deshace un pitch iniciado por error: el equipo en `pitcheando` vuelve a `pendiente`. */
  | { tipo: "cancelarPitch" }
  /** Mueve a una persona a otro equipo (`null` = dejarla sin equipo). Sus inversiones se mantienen. */
  | { tipo: "mover"; personaId: string; equipoId: string | null }
  /** Elimina un equipo (sus miembros quedan sin equipo). No se puede si está pitcheando o invirtiendo. */
  | { tipo: "eliminarEquipo"; equipoId: string };

/** Payloads de eventos que el servidor difunde (dentro de { tipo: "evento", evento }). */
export type EventoPitch =
  /** Empezó el pitch de un equipo (para animaciones/sonido; el dato persistente está en la vista). */
  { tipo: "pitchIniciado"; equipoId: string; nombre: string; proyecto: string };
