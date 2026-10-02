// Protocolo de la feature "recap" (ticket 10). El recap en sí se sirve por HTTP GET /api/recap.

/** Comandos que el cliente envía (dentro de { tipo: "cmd", id, cmd }). */
export type ComandoRecap =
  /** Admin: publica (true, solo en fase `revelado`) o despublica (false, siempre) el recap. */
  { tipo: "publicarRecap"; publicar: boolean };

/** Payloads de eventos que el servidor difunde (dentro de { tipo: "evento", evento }). */
export type EventoRecap = never;
