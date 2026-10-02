// Protocolo de la feature "revelado" (ticket 08).
// Fases: `pitches` -> `revelando(paso)` -> `revelado`. Los datos (ranking parcial) viven en la vista;
// los eventos solo sirven para animaciones y sonido.

/** Comandos que el cliente envía (dentro de { tipo: "cmd", id, cmd }). */
export type ComandoRevelado =
  /** Admin: empieza el revelado (paso 0). Solo sin pitch ni ronda abiertos. */
  | { tipo: "iniciarRevelado" }
  /** Admin (MC con espacio/flechas): avanza un paso. Al final no hace nada. */
  | { tipo: "siguientePaso" };

/** Payloads de eventos que el servidor difunde (dentro de { tipo: "evento", evento }). */
export type EventoRevelado =
  /** Para sonido/animación en el stage: `paso` recién alcanzado (0 = inicio). Sin montos. */
  { tipo: "pasoRevelado"; paso: number; totalPasos: number; enPodio: boolean };
