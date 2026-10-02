// Slice de estado de la feature "reacciones" (ticket 05).

export const EMOJIS = ["🔥", "💀", "😂", "🗣️", "🤡", "🚀", "💸", "👏"] as const;
export type Emoji = (typeof EMOJIS)[number];

export interface EstadoReacciones {
  /** Conteos por equipo y emoji (para el recap). */
  reacciones: Record<string, Partial<Record<Emoji, number>>>;
  /**
   * Límite de ritmo: instantes (ms) de las reacciones aceptadas de cada persona en el último
   * segundo. Se poda en cada reacción, así que nunca pasa de `MAX_REACCIONES_POR_SEGUNDO`.
   */
  ritmoReacciones: Record<string, number[]>;
}

export function inicialReacciones(): EstadoReacciones {
  return { reacciones: {}, ritmoReacciones: {} };
}
