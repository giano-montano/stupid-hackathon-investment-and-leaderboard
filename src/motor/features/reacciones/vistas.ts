// Aporte de la feature "reacciones" (ticket 05) a cada proyección por rol.
// Lo que devuelvas aquí se mezcla (spread) en la vista final del rol: usa claves propias.
// Regla: nada de montos en vistaAsistente/vistaStage antes del revelado.
//
// Las reacciones en vivo viajan como eventos (`reacciones`), no en las vistas: así el DO no
// recalcula proyecciones por cada toque. Los conteos persistidos son para el recap (ticket 10).
import type { CtxVista, Estado } from "../../tipos";
import { EMOJIS, type Emoji } from "./estado";

/** Conteos por emoji de un equipo, de mayor a menor (para el recap: "💀 ×134"). */
export function reaccionesDe(e: Estado, equipoId: string): { emoji: Emoji; conteo: number }[] {
  const conteos = e.reacciones[equipoId] ?? {};
  return EMOJIS.map((emoji) => ({ emoji, conteo: conteos[emoji] ?? 0 }))
    .filter((r) => r.conteo > 0)
    .sort((a, b) => b.conteo - a.conteo);
}

export function vistaAsistente(_e: Estado, _personaId: string | null, _cx: CtxVista) {
  return {};
}

export function vistaStage(_e: Estado, _cx: CtxVista) {
  return {};
}

export function vistaAdmin(_e: Estado, _cx: CtxVista) {
  return {};
}

export function vistaRecap(e: Estado) {
  // El recap (10) usa `reaccionesDe`; esto queda para los tests de 05. /api/recap responde 404 sin publicar.
  const porEquipo: Record<string, { emoji: Emoji; conteo: number }[]> = {};
  for (const equipoId of Object.keys(e.equipos)) porEquipo[equipoId] = reaccionesDe(e, equipoId);
  return {
    /** Conteos de reacciones por equipo (id), de mayor a menor. */
    reaccionesPorEquipo: porEquipo,
  };
}
