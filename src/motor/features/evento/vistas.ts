// Aporte de "evento" (fase y config) a las proyecciones.
import type { CtxVista, Estado } from "../../tipos";

export function vistaAsistente(e: Estado, _personaId: string | null, _cx: CtxVista) {
  return { fase: e.fase };
}

export function vistaStage(e: Estado, _cx: CtxVista) {
  return { fase: e.fase };
}

export function vistaAdmin(e: Estado, _cx: CtxVista) {
  return { fase: e.fase, config: e.config };
}

export function vistaRecap(e: Estado) {
  return { fechaEvento: e.config.fechaEvento };
}
