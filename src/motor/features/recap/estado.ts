// Slice de estado de la feature "recap" (ticket 10).

export interface EstadoRecap {
  recapPublicado: boolean;
}

export function inicialRecap(): EstadoRecap {
  return { recapPublicado: false };
}
