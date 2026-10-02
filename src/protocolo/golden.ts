// Protocolo de la feature "golden" (ticket 07): un Golden Ticket por asistente para toda la noche.
// Activo en una ronda = su inversión en esa ronda cuenta doble (ver `montoEfectivo`).

/** Comandos que el cliente envía (dentro de { tipo: "cmd", id, cmd }). */
export type ComandoGolden =
  /** Asistente: activa (true) o quita (false) su Golden Ticket en la ronda abierta. */
  { tipo: "golden"; activar: boolean };

/** Payloads de eventos que el servidor difunde (dentro de { tipo: "evento", evento }). */
export type EventoGolden =
  /** Al activarlo (una vez por persona y ronda), para el anuncio en stage y overlay. Sin montos. */
  { tipo: "goldenUsado"; personaId: string; nombre: string; equipoId: string; equipoNombre: string };
