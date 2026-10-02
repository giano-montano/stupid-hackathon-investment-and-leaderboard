// Proyecciones por rol = mezcla de lo que aporta cada feature (features/<f>/vistas.ts).
// NO edites este archivo para agregar campos: edita el vistas.ts de tu feature.
import type { CtxVista, Estado } from "./tipos";
import * as evento from "./features/evento/vistas";
import * as personas from "./features/personas/vistas";
import * as equipos from "./features/equipos/vistas";
import * as admin from "./features/admin/vistas";
import * as pitch from "./features/pitch/vistas";
import * as reacciones from "./features/reacciones/vistas";
import * as inversion from "./features/inversion/vistas";
import * as golden from "./features/golden/vistas";
import * as revelado from "./features/revelado/vistas";
import * as proyecto from "./features/proyecto/vistas";
import * as recap from "./features/recap/vistas";

export function vistaAsistente(e: Estado, personaId: string | null, cx: CtxVista) {
  return {
    ...evento.vistaAsistente(e, personaId, cx),
    ...personas.vistaAsistente(e, personaId, cx),
    ...equipos.vistaAsistente(e, personaId, cx),
    ...admin.vistaAsistente(e, personaId, cx),
    ...pitch.vistaAsistente(e, personaId, cx),
    ...reacciones.vistaAsistente(e, personaId, cx),
    ...inversion.vistaAsistente(e, personaId, cx),
    ...golden.vistaAsistente(e, personaId, cx),
    ...revelado.vistaAsistente(e, personaId, cx),
    ...proyecto.vistaAsistente(e, personaId, cx),
    ...recap.vistaAsistente(e, personaId, cx),
  };
}

/** Vista pública del proyector (/stage y /overlay). */
export function vistaStage(e: Estado, cx: CtxVista) {
  return {
    ...evento.vistaStage(e, cx),
    ...personas.vistaStage(e, cx),
    ...equipos.vistaStage(e, cx),
    ...admin.vistaStage(e, cx),
    ...pitch.vistaStage(e, cx),
    ...reacciones.vistaStage(e, cx),
    ...inversion.vistaStage(e, cx),
    ...golden.vistaStage(e, cx),
    ...revelado.vistaStage(e, cx),
    ...proyecto.vistaStage(e, cx),
    ...recap.vistaStage(e, cx),
  };
}

export function vistaAdmin(e: Estado, cx: CtxVista) {
  return {
    ...evento.vistaAdmin(e, cx),
    ...personas.vistaAdmin(e, cx),
    ...equipos.vistaAdmin(e, cx),
    ...admin.vistaAdmin(e, cx),
    ...pitch.vistaAdmin(e, cx),
    ...reacciones.vistaAdmin(e, cx),
    ...inversion.vistaAdmin(e, cx),
    ...golden.vistaAdmin(e, cx),
    ...revelado.vistaAdmin(e, cx),
    ...proyecto.vistaAdmin(e, cx),
    ...recap.vistaAdmin(e, cx),
  };
}

/** Vista pública del recap (HTTP GET /api/recap). */
export function vistaRecap(e: Estado) {
  return {
    ...evento.vistaRecap(e),
    ...personas.vistaRecap(e),
    ...equipos.vistaRecap(e),
    ...admin.vistaRecap(e),
    ...pitch.vistaRecap(e),
    ...reacciones.vistaRecap(e),
    ...inversion.vistaRecap(e),
    ...golden.vistaRecap(e),
    ...revelado.vistaRecap(e),
    ...proyecto.vistaRecap(e),
    ...recap.vistaRecap(e),
  };
}

export type VistaAsistente = ReturnType<typeof vistaAsistente>;
export type VistaStage = ReturnType<typeof vistaStage>;
export type VistaAdmin = ReturnType<typeof vistaAdmin>;
export type VistaRecap = ReturnType<typeof vistaRecap>;
