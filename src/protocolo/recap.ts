// Protocolo de la feature "recap" (ticket 10).
// Reemplaza `never` por una unión de objetos { tipo: "...", ... }.

/** Comandos que el cliente envía (dentro de { tipo: "cmd", id, cmd }). */
export type ComandoRecap = never;

/** Payloads de eventos que el servidor difunde (dentro de { tipo: "evento", evento }). */
export type EventoRecap = never;
