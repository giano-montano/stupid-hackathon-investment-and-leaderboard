// Protocolo de la feature "equipos" (ticket 02).

/** Comandos que el cliente envía (dentro de { tipo: "cmd", id, cmd }). */
export type ComandoEquipos =
  /** Crea un equipo y deja al creador dentro. El proyecto es opcional. */
  | { tipo: "crearEquipo"; nombre: string; proyecto?: string }
  /** Unirse por código de 4 letras (también lo usa el QR del equipo: `/?equipo=ABCD`). */
  | { tipo: "unirseEquipo"; codigo: string }
  | { tipo: "salirEquipo" }
  /**
   * Editar nombre del equipo y/o del proyecto. Un asistente edita el suyo (hasta que empiece su pitch);
   * el admin puede pasar `equipoId` y editar cualquiera siempre (ticket 04).
   */
  | { tipo: "editarEquipo"; equipoId?: string; nombre?: string; proyecto?: string };

/** Payloads de eventos que el servidor difunde (dentro de { tipo: "evento", evento }). */
export type EventoEquipos = never;

/** Lo que viene en el `respuesta` del ack de `crearEquipo` y `unirseEquipo`. */
export interface RespuestaEquipo {
  equipoId: string;
  codigo: string;
}
