// Slice de estado de la feature "golden" (ticket 07). El consumo vive en `Persona.goldenEquipoId`
// y el flag activo por ronda en `Inversion.golden`.

export interface EstadoGolden {
  /** personaId -> equipoId de la ronda en la que ya se anunció su Golden (evita spam al alternar). */
  goldenAnunciado: Record<string, string>;
}

export function inicialGolden(): EstadoGolden {
  return { goldenAnunciado: {} };
}
