// Slice de estado de la feature "admin" (ticket 03).

export interface EstadoAdmin {
  /** Tokens de admin emitidos tras un login correcto. Nunca se proyectan. */
  adminTokens: string[];
  /** Intentos fallidos de login seguidos (se reinicia con un login correcto). */
  loginFallidos: number;
  /** Mientras `ahora` < esto, el login está bloqueado (ms absolutos). */
  loginBloqueadoHasta: number;
}

export function inicialAdmin(): EstadoAdmin {
  return { adminTokens: [], loginFallidos: 0, loginBloqueadoHasta: 0 };
}
