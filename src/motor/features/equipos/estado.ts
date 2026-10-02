// Slice de estado de la feature "equipos". Forma pre-declarada según spec.md (tabla `equipos`).
// Pitch (04), inversión (06) y proyecto (09) también leen/escriben estos campos.

export type EstadoDelEquipo = "pendiente" | "pitcheando" | "invirtiendo" | "cerrado";

export interface Equipo {
  id: string;
  /** 4 letras mayúsculas sin ambiguas (sin O, I). */
  codigo: string;
  nombre: string;
  /** Nombre del proyecto (opcional al crear). */
  proyecto: string;
  creadoEn: number;
  /** Posición en el orden de pitches (04). */
  orden: number;
  estado: EstadoDelEquipo;
  /** Deadline absoluto (ms) de la ronda si estado = "invirtiendo" (06). */
  deadline: number | null;
  /** Links del recap (09). */
  links: { github: string | null; slides: string | null; video: string | null };
  descripcion: string;
}

export interface EstadoEquipos {
  equipos: Record<string, Equipo>;
}

export function inicialEquipos(): EstadoEquipos {
  return { equipos: {} };
}
