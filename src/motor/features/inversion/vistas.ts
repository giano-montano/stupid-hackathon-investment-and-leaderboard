// Aporte de la feature "inversion" (ticket 06) a cada proyección por rol.
// Lo que devuelvas aquí se mezcla (spread) en la vista final del rol: usa claves propias.
// Regla: nada de montos en vistaAsistente/vistaStage antes del revelado. El asistente solo ve
// SU propio monto (`miMonto`); stage/overlay solo conteos.
// Timer: `deadline` es absoluto (reloj del servidor); el sobre `vista` trae `ahora` del servidor.
import type { CtxVista, Estado } from "../../tipos";
import { claveInversion, equipoInvirtiendo, motivoNoInvierte, numInversores, teaserDe } from "./reglas";

/** Ronda abierta (equipo en `invirtiendo`), datos comunes a todos los roles. */
function rondaBase(e: Estado) {
  const eq = equipoInvirtiendo(e);
  if (!eq || eq.deadline === null) return null;
  return { equipoId: eq.id, nombre: eq.nombre, deadline: eq.deadline };
}

/** Teaser de la última ronda cerrada (sin montos), mientras el equipo exista. */
function ultimaRonda(e: Estado) {
  const eq = e.ultimaRondaId ? e.equipos[e.ultimaRondaId] : undefined;
  return eq && eq.estado === "cerrado" ? teaserDe(e, eq) : null;
}

/** Lo que el servidor registró para esta persona en la ronda de `equipoId` (null = no invirtió). */
function miMonto(e: Estado, personaId: string | null, equipoId: string): number | null {
  if (!personaId) return null;
  return e.inversiones[claveInversion(personaId, equipoId)]?.monto ?? null;
}

export function vistaAsistente(e: Estado, personaId: string | null, _cx: CtxVista) {
  const base = rondaBase(e);
  const eq = equipoInvirtiendo(e);
  const teaser = ultimaRonda(e);
  return {
    /** Ronda abierta, o null. `motivo` != null = no puedes invertir en esta ronda. */
    ronda:
      base && eq
        ? {
            ...base,
            motivo: personaId ? motivoNoInvierte(e, personaId, eq) : ("sin_equipo" as const),
            /** Monto confirmado por el servidor (null = aún no invertiste; cuenta como 0). */
            miMonto: miMonto(e, personaId, eq.id),
          }
        : null,
    /** Teaser de la última ronda cerrada + mi propio monto en ella. */
    ultimaRonda: teaser ? { ...teaser, miMonto: miMonto(e, personaId, teaser.equipoId) } : null,
  };
}

export function vistaStage(e: Estado, _cx: CtxVista) {
  const base = rondaBase(e);
  return {
    /** Ronda abierta con el número de inversores (> 0) hasta ahora; sin montos. */
    ronda: base ? { ...base, inversores: numInversores(e, base.equipoId) } : null,
    ultimaRonda: ultimaRonda(e),
  };
}

export function vistaAdmin(e: Estado, cx: CtxVista) {
  const base = rondaBase(e);
  let ronda = null;
  if (base) {
    // "X/Y invirtieron" (spec): X = asistentes con monto > 0 en la ronda;
    // Y = asistentes conectados con equipo que no pertenecen al equipo de la ronda.
    const elegibles = Object.values(e.personas).filter(
      (p) => cx.conectados.has(p.id) && p.equipoId && e.equipos[p.equipoId] && p.equipoId !== base.equipoId,
    ).length;
    ronda = { ...base, invirtieron: numInversores(e, base.equipoId), elegibles };
  }
  return { ronda, ultimaRonda: ultimaRonda(e) };
}

export function vistaRecap(_e: Estado) {
  return {};
}
