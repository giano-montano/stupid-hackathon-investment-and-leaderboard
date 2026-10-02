// Aporte de la feature "recap" (ticket 10) a cada proyección por rol.
// El recap público (vistaRecap) solo trae datos si está publicado; nunca montos individuales.
import type { CtxVista, Estado } from "../../tipos";
import { miembrosDe } from "../equipos/vistas";
import { reaccionesDe } from "../reacciones/vistas";
import { ranking } from "../revelado/reglas";

function contenidoRecap(e: Estado) {
  const equipos = ranking(e).map((p) => ({
    equipoId: p.equipo.id,
    posicion: p.posicion,
    nombre: p.equipo.nombre,
    proyecto: p.equipo.proyecto,
    descripcion: p.equipo.descripcion,
    links: { ...p.equipo.links },
    /** Total del equipo (suma cruda). Nunca montos individuales. */
    total: p.total,
    inversores: p.inversores,
    miembros: miembrosDe(e, p.equipo.id),
    /** Reacción más usada durante su pitch ("💀 ×134"), o null. */
    reaccionTop: reaccionesDe(e, p.equipo.id)[0] ?? null,
  }));
  return { equipos };
}

export function vistaAsistente(e: Estado, _personaId: string | null, _cx: CtxVista) {
  return { recapPublicado: e.recapPublicado };
}

export function vistaStage(e: Estado, _cx: CtxVista) {
  return { recapPublicado: e.recapPublicado };
}

export function vistaAdmin(e: Estado, _cx: CtxVista) {
  return { recapPublicado: e.recapPublicado };
}

export function vistaRecap(e: Estado) {
  return {
    publicado: e.recapPublicado,
    /** null mientras no esté publicado (el endpoint responde 404). */
    recap: e.recapPublicado ? contenidoRecap(e) : null,
  };
}
