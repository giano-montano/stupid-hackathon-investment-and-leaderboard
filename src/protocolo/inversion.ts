// Protocolo de la feature "inversion" (ticket 06): ronda de inversión con timer.
// Estado por equipo: `pitcheando` -> `invirtiendo(deadline)` -> `cerrado`.
// El timer: la vista trae el `deadline` absoluto (ms, reloj del servidor) y cada sobre del
// servidor trae su `ahora`; el cliente corrige el desfase con `conexion.ahoraServidor()`.

/** Segundos que suma `extender`. */
export const EXTENSION_SEG = 15;
/** Monto máximo por ronda (el Cheque). */
export const MONTO_MAX = 1_000_000;

/** Comandos que el cliente envía (dentro de { tipo: "cmd", id, cmd }). */
export type ComandoInversion =
  /** Admin: el equipo en `pitcheando` pasa a `invirtiendo` con deadline = ahora + duración de la config. */
  | { tipo: "abrirInversion" }
  /** Admin: suma EXTENSION_SEG al deadline de la ronda abierta. */
  | { tipo: "extender" }
  /** Admin: cierra la ronda abierta antes del timer. */
  | { tipo: "cerrarRonda" }
  /** Sistema (alarma del Durable Object): cierra la ronda si ya venció. Idempotente. */
  | { tipo: "vencerRonda" }
  /** Asistente: entero de 0 a 1,000,000 en la ronda abierta. Cuenta la última. */
  | { tipo: "invertir"; monto: number };

/** Teaser de cierre: SIN montos. */
export interface TeaserRonda {
  equipoId: string;
  nombre: string;
  proyecto: string;
  /** Inversores con monto > 0. */
  inversores: number;
  /** Golden Tickets activos con monto > 0 en la ronda (ticket 07). */
  goldenTickets: number;
}

/** Payloads de eventos que el servidor difunde (dentro de { tipo: "evento", evento }). */
export type EventoInversion =
  /** Para animaciones/sonido; el dato persistente (deadline) está en la vista. */
  | { tipo: "rondaAbierta"; equipoId: string; nombre: string; deadline: number }
  | { tipo: "rondaExtendida"; equipoId: string; deadline: number }
  | ({ tipo: "rondaCerrada" } & TeaserRonda);

/** `respuesta` del ack de `invertir`: lo que el servidor registró. */
export interface RespuestaInvertir {
  monto: number;
}
