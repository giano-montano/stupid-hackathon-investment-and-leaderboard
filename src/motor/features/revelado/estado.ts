// Slice de estado de la feature "revelado" (ticket 08). La fase vive en features/evento.

export interface EstadoRevelado {
  /** Paso actual del revelado (0 = nada revelado aún). */
  pasoRevelado: number;
}

export function inicialRevelado(): EstadoRevelado {
  return { pasoRevelado: 0 };
}
