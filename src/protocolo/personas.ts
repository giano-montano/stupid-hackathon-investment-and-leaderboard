// Protocolo de la feature "personas" (ticket 01): entrar con un nombre.

/** Comandos que el cliente envía (dentro de { tipo: "cmd", id, cmd }). */
export type ComandoPersonas = { tipo: "entrar"; nombre: string };

/** Payloads de eventos que el servidor difunde (dentro de { tipo: "evento", evento }). */
export type EventoPersonas = { tipo: "personaEntro"; personaId: string; nombre: string };

/** Lo que viene en el `respuesta` del ack de `entrar`. */
export interface RespuestaEntrar {
  token: string;
  personaId: string;
}
