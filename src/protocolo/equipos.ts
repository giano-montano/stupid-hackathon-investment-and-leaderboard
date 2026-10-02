// Protocolo de la feature "equipos" (ticket 02).
// Reemplaza `never` por una unión de objetos { tipo: "...", ... }.

/** Comandos que el cliente envía (dentro de { tipo: "cmd", id, cmd }). */
export type ComandoEquipos = never;

/** Payloads de eventos que el servidor difunde (dentro de { tipo: "evento", evento }). */
export type EventoEquipos = never;
