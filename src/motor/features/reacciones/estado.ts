// Slice de estado de la feature "reacciones" (ticket 05).

export const EMOJIS = ["🔥", "💀", "😂", "🗣️", "🤡", "🚀", "💸", "👏"] as const;
export type Emoji = (typeof EMOJIS)[number];

export interface EstadoReacciones {
  /** Conteos por equipo y emoji (para el recap). */
  reacciones: Record<string, Partial<Record<Emoji, number>>>;
}

export function inicialReacciones(): EstadoReacciones {
  return { reacciones: {} };
}
