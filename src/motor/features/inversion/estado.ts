// Slice de estado de la feature "inversión" (ticket 06). Golden (07) usa el campo `golden`.
// El estado de la ronda (pitcheando -> invirtiendo(deadline) -> cerrado) vive en el Equipo
// (`estado` y `deadline`, slice "equipos").

export interface Inversion {
  personaId: string;
  equipoId: string;
  /** Entero 0..1_000_000 (sin duplicar). Para totales usa `montoEfectivo` (reglas.ts). */
  monto: number;
  /** Golden Ticket activo en esta inversión (07). */
  golden: boolean;
}

export interface EstadoInversion {
  /** Clave: `${personaId}:${equipoId}` (ver `claveInversion`). */
  inversiones: Record<string, Inversion>;
  /** Equipo de la última ronda cerrada (para el teaser de cierre), o null. */
  ultimaRondaId: string | null;
}

export function inicialInversion(): EstadoInversion {
  return { inversiones: {}, ultimaRondaId: null };
}
