// Aporte de la feature "golden" (ticket 07) a cada proyección por rol. Sin montos.
import type { CtxVista, Estado } from "../../tipos";
import { claveInversion, equipoInvirtiendo } from "../inversion/reglas";

export function vistaAsistente(e: Estado, personaId: string | null, _cx: CtxVista) {
  const persona = personaId ? e.personas[personaId] : undefined;
  if (!persona) return { golden: null };
  if (persona.goldenEquipoId) {
    return {
      golden: {
        estado: "usado" as const,
        /** Equipo donde se gastó (null si ese equipo ya no existe). */
        equipoNombre: e.equipos[persona.goldenEquipoId]?.nombre ?? null,
      },
    };
  }
  const ronda = equipoInvirtiendo(e);
  const activo = Boolean(ronda && e.inversiones[claveInversion(persona.id, ronda.id)]?.golden);
  return { golden: { estado: activo ? ("activo" as const) : ("disponible" as const), equipoNombre: null } };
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
