// Slice de estado de la feature "admin" (ticket 03).

export interface EstadoAdmin {
  /** Tokens de admin emitidos tras un login correcto. */
  adminTokens: string[];
}

export function inicialAdmin(): EstadoAdmin {
  return { adminTokens: [] };
}
