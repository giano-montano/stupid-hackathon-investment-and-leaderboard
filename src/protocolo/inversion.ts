// Protocolo de la feature "inversion" (ticket 06).
// Reemplaza `never` por una unión de objetos { tipo: "...", ... }.

/** Comandos que el cliente envía (dentro de { tipo: "cmd", id, cmd }). */
export type ComandoInversion = never;

/** Payloads de eventos que el servidor difunde (dentro de { tipo: "evento", evento }). */
export type EventoInversion = never;
