// Estado completo del evento = unión de los slices de cada feature.
// Cada feature define su slice en features/<feature>/estado.ts; este archivo solo los compone.
import { inicialEvento, type EstadoEvento } from "./features/evento/estado";
import { inicialPersonas, type EstadoPersonas } from "./features/personas/estado";
import { inicialEquipos, type EstadoEquipos } from "./features/equipos/estado";
import { inicialAdmin, type EstadoAdmin } from "./features/admin/estado";
import { inicialPitch, type EstadoPitch } from "./features/pitch/estado";
import { inicialReacciones, type EstadoReacciones } from "./features/reacciones/estado";
import { inicialInversion, type EstadoInversion } from "./features/inversion/estado";
import { inicialGolden, type EstadoGolden } from "./features/golden/estado";
import { inicialRevelado, type EstadoRevelado } from "./features/revelado/estado";
import { inicialProyecto, type EstadoProyecto } from "./features/proyecto/estado";
import { inicialRecap, type EstadoRecap } from "./features/recap/estado";

export type Estado = EstadoEvento &
  EstadoPersonas &
  EstadoEquipos &
  EstadoAdmin &
  EstadoPitch &
  EstadoReacciones &
  EstadoInversion &
  EstadoGolden &
  EstadoRevelado &
  EstadoProyecto &
  EstadoRecap;

export function estadoInicial(): Estado {
  return {
    ...inicialEvento(),
    ...inicialPersonas(),
    ...inicialEquipos(),
    ...inicialAdmin(),
    ...inicialPitch(),
    ...inicialReacciones(),
    ...inicialInversion(),
    ...inicialGolden(),
    ...inicialRevelado(),
    ...inicialProyecto(),
    ...inicialRecap(),
  };
}

/** Rehidrata un estado guardado; los campos nuevos (de features agregadas después) toman su valor inicial. */
export function rehidratar(guardado: unknown): Estado {
  const base = estadoInicial();
  if (typeof guardado !== "object" || guardado === null) return base;
  return { ...base, ...(guardado as Partial<Estado>) };
}
