// Protocolo de la feature "proyecto" (ticket 09): links y descripción de "Nuestro proyecto".
// Independiente de `editarEquipo` (nombre del equipo y del proyecto).

/** Links del proyecto. "" o null = borrar ese link. */
export interface LinksProyecto {
  github?: string | null;
  slides?: string | null;
  video?: string | null;
}

/** Comandos que el cliente envía (dentro de { tipo: "cmd", id, cmd }). */
export type ComandoProyecto =
  /**
   * Edita links y/o descripción (una línea, ≤ 140). Los campos omitidos no cambian.
   * Un asistente edita el de su equipo hasta 7 días después del evento;
   * el admin pasa `equipoId` y puede editar cualquiera siempre.
   */
  { tipo: "editarProyecto"; equipoId?: string; links?: LinksProyecto; descripcion?: string };

/** Payloads de eventos que el servidor difunde (dentro de { tipo: "evento", evento }). */
export type EventoProyecto = never;
