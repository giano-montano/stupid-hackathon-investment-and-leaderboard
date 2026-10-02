// Protocolo de la feature "reacciones" (ticket 05).
// Reemplaza `never` por una unión de objetos { tipo: "...", ... }.

/** Comandos que el cliente envía (dentro de { tipo: "cmd", id, cmd }). */
export type ComandoReacciones = never;

/** Payloads de eventos que el servidor difunde (dentro de { tipo: "evento", evento }). */
export type EventoReacciones = never;
