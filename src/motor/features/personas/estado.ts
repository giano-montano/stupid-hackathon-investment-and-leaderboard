// Slice de estado "personas" (ticket 01). Forma según spec.md (tablas `personas` y `sesiones`).

export interface Persona {
  id: string;
  nombre: string;
  creadoEn: number;
  /** Equipo actual (ticket 02). */
  equipoId: string | null;
  /** Equipo donde se consumió el Golden Ticket (ticket 07). */
  goldenEquipoId: string | null;
}

export interface EstadoPersonas {
  personas: Record<string, Persona>;
  /** token de sesión -> id de persona. Nunca se proyecta. */
  sesiones: Record<string, string>;
}

export function inicialPersonas(): EstadoPersonas {
  return { personas: {}, sesiones: {} };
}

/** Normaliza un nombre para comparar duplicados (recortado, espacios colapsados, sin mayúsculas). */
export function claveNombre(nombre: string): string {
  return nombre.trim().replace(/\s+/g, " ").toLocaleLowerCase("es");
}
