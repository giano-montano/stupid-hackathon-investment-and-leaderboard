// Protocolo de la feature "golden" (ticket 07).
// Reemplaza `never` por una unión de objetos { tipo: "...", ... }.

/** Comandos que el cliente envía (dentro de { tipo: "cmd", id, cmd }). */
export type ComandoGolden = never;

/** Payloads de eventos que el servidor difunde (dentro de { tipo: "evento", evento }). */
export type EventoGolden = never;
