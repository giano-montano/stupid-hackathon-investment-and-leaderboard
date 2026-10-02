// Slice de estado "evento": fase global y configuración (la config sobrevive al reset).

export type Fase = "lobby" | "pitches" | "revelando" | "revelado";

export interface Config {
  /** Duración por defecto de la ronda de inversión (editable desde admin, ticket 03). */
  duracionRondaSeg: number;
  /** Fecha del evento (YYYY-MM-DD, hora de Lima). Base de la ventana de 7 días del ticket 09. */
  fechaEvento: string;
}

export interface EstadoEvento {
  fase: Fase;
  config: Config;
}

export function inicialEvento(): EstadoEvento {
  return {
    fase: "lobby",
    config: { duracionRondaSeg: 30, fechaEvento: "2026-10-02" },
  };
}
