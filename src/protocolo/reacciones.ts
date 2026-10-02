// Protocolo de la feature "reacciones" (ticket 05).
import type { Emoji } from "../motor/features/reacciones/estado";

export type { Emoji };

/** Conteo por emoji (solo los emojis con al menos una reacción). */
export type ConteoEmojis = Partial<Record<Emoji, number>>;

/** Comandos que el cliente envía (dentro de { tipo: "cmd", id, cmd }). */
export type ComandoReacciones =
  /**
   * Reacciona al equipo en `pitcheando` o `invirtiendo`. Solo emojis de `EMOJIS`.
   * Límite ~5/s por asistente: el exceso se descarta en silencio (ack con `{ aceptada: false }`).
   */
  { tipo: "reaccionar"; emoji: Emoji };

/** Respuesta (ack) de `reaccionar`. */
export interface RespuestaReaccionar {
  aceptada: boolean;
}

/** Payloads de eventos que el servidor difunde (dentro de { tipo: "evento", evento }). */
export type EventoReacciones =
  /**
   * Reacciones agrupadas para el stage y el overlay. El motor emite una por comando
   * (conteos de 1); el Durable Object las agrupa en ventanas de ~300 ms antes de difundir.
   */
  { tipo: "reacciones"; equipoId: string; conteos: ConteoEmojis };
