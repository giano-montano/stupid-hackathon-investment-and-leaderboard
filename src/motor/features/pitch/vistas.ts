// Aporte de la feature "pitch" (ticket 04) a cada proyección por rol.
// Lo que devuelvas aquí se mezcla (spread) en la vista final del rol: usa claves propias.
// Regla: nada de montos en vistaAsistente/vistaStage antes del revelado.
import type { CtxVista, Estado } from "../../tipos";
import { miembrosDe } from "../equipos/vistas";
import { equipoActivo, equiposEnOrden, siguienteEquipo } from "./comandos";

/** Equipo que está pitcheando (o en su ronda de inversión, 06), con miembros. */
function pitchActual(e: Estado) {
  const eq = equipoActivo(e);
  if (!eq) return null;
  return {
    id: eq.id,
    nombre: eq.nombre,
    proyecto: eq.proyecto,
    /** "pitcheando" o "invirtiendo" (06). */
    estado: eq.estado,
    miembros: miembrosDe(e, eq.id),
  };
}

function progreso(e: Estado) {
  const todos = equiposEnOrden(e);
  const activo = equipoActivo(e);
  const hechos = todos.filter((eq) => eq.estado === "cerrado").length;
  return {
    /** Número (1-based) del pitch actual o del próximo; total de equipos. */
    numero: hechos + 1,
    total: todos.length,
    hayActivo: Boolean(activo),
  };
}

export function vistaAsistente(e: Estado, personaId: string | null, _cx: CtxVista) {
  const actual = pitchActual(e);
  const persona = personaId ? e.personas[personaId] : undefined;
  return {
    pitchActual: actual,
    /** Soy miembro del equipo que está pitcheando ("Es tu pitch, suerte 🗣️"). */
    esMiPitch: Boolean(actual && persona?.equipoId === actual.id),
  };
}

export function vistaStage(e: Estado, _cx: CtxVista) {
  const sig = siguienteEquipo(e);
  return {
    pitchActual: pitchActual(e),
    siguientePitch: sig ? { id: sig.id, nombre: sig.nombre, proyecto: sig.proyecto } : null,
    progresoPitches: progreso(e),
  };
}

export function vistaAdmin(e: Estado, _cx: CtxVista) {
  return {
    pitchActualId: equipoActivo(e)?.id ?? null,
    siguienteEquipoId: siguienteEquipo(e)?.id ?? null,
  };
}

export function vistaRecap(_e: Estado) {
  return {};
}
