// Slice de estado de la feature "inversión" (ticket 06). Golden (07) usa el campo `golden`.

export interface Inversion {
  personaId: string;
  equipoId: string;
  /** Entero 0..1_000_000 (sin duplicar). */
  monto: number;
  /** Golden Ticket activo en esta inversión (07). */
  golden: boolean;
}

export interface EstadoInversion {
  /** Clave: `${personaId}:${equipoId}`. */
  inversiones: Record<string, Inversion>;
}

export function inicialInversion(): EstadoInversion {
  return { inversiones: {} };
}
