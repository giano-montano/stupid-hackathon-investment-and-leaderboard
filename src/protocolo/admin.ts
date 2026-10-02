// Protocolo de la feature "admin" (ticket 03): login con PIN, expulsar, fusionar, duración y reset.

/** Comandos que el cliente envía (dentro de { tipo: "cmd", id, cmd }). */
export type ComandoAdmin =
  /** Único comando de admin que no exige token: canjea el PIN por un token de admin. */
  | { tipo: "login"; pin: string }
  | { tipo: "expulsar"; personaId: string }
  /** La cuenta `duplicadoId` se funde en `originalId` (sus sesiones pasan al original). */
  | { tipo: "fusionar"; duplicadoId: string; originalId: string }
  | { tipo: "fijarDuracion"; seg: number }
  | { tipo: "reset" };

/** Payloads de eventos que el servidor difunde (dentro de { tipo: "evento", evento }). */
export type EventoAdmin =
  /** El organizador reseteó el evento: los clientes descartan cualquier estado efímero. */
  { tipo: "eventoReseteado" };

/**
 * `respuesta` del ack de `login`. Un PIN incorrecto NO es un error de protocolo (así el motor
 * puede contar el intento fallido): llega como `{ ok: false, mensaje }`.
 */
export type RespuestaLogin = { ok: true; token: string } | { ok: false; mensaje: string };
