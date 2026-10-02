// Aporte de la feature "reacciones" (ticket 05) a cada proyección por rol.
// Lo que devuelvas aquí se mezcla (spread) en la vista final del rol: usa claves propias.
// Regla: nada de montos en vistaAsistente/vistaStage antes del revelado.
import type { CtxVista, Estado } from "../../tipos";

export function vistaAsistente(_e: Estado, _personaId: string | null, _cx: CtxVista) {
  return {};
}

export function vistaStage(_e: Estado, _cx: CtxVista) {
  return {};
}

export function vistaAdmin(_e: Estado, _cx: CtxVista) {
  return {};
}

export function vistaRecap(_e: Estado) {
  return {};
}
