// Reglas puras de la ronda de inversión (ticket 06), compartidas con golden (07) y revelado (08).
import type { TeaserRonda } from "../../../protocolo";
import type { Estado } from "../../tipos";
import type { Equipo } from "../equipos/estado";
import type { Inversion } from "./estado";

export function claveInversion(personaId: string, equipoId: string): string {
  return `${personaId}:${equipoId}`;
}

/**
 * ÚNICA definición del monto efectivo de una inversión: monto × 2 si tiene Golden Ticket.
 * El total de un equipo (ranking, 08) es la suma cruda de esto sobre sus inversiones.
 */
export function montoEfectivo(inv: Inversion): number {
  return inv.golden ? inv.monto * 2 : inv.monto;
}

/** Inversiones registradas en la ronda de un equipo. */
export function inversionesDe(e: Estado, equipoId: string): Inversion[] {
  return Object.values(e.inversiones).filter((inv) => inv.equipoId === equipoId);
}

/** Inversores con monto > 0 en la ronda de un equipo. */
export function numInversores(e: Estado, equipoId: string): number {
  return inversionesDe(e, equipoId).filter((inv) => inv.monto > 0).length;
}

/** Total efectivo de un equipo (suma cruda de montos efectivos). Solo para admin/revelado. */
export function totalEquipo(e: Estado, equipoId: string): number {
  return inversionesDe(e, equipoId).reduce((s, inv) => s + montoEfectivo(inv), 0);
}

/** El equipo con la ronda abierta (estado `invirtiendo`), si hay. */
export function equipoInvirtiendo(e: Estado): Equipo | undefined {
  return Object.values(e.equipos).find((eq) => eq.estado === "invirtiendo");
}

/** Teaser de cierre de la ronda de un equipo: sin montos. */
export function teaserDe(e: Estado, equipo: Equipo): TeaserRonda {
  const invs = inversionesDe(e, equipo.id);
  return {
    equipoId: equipo.id,
    nombre: equipo.nombre,
    proyecto: equipo.proyecto,
    inversores: invs.filter((inv) => inv.monto > 0).length,
    // Un Golden con monto 0 no duplica nada (y no se consume): no cuenta.
    goldenTickets: invs.filter((inv) => inv.golden && inv.monto > 0).length,
  };
}

/**
 * ¿Por qué esta persona no puede invertir en la ronda de `equipo`? null = sí puede.
 * Lo usan el comando `invertir` y la vista del asistente (misma regla).
 */
export function motivoNoInvierte(
  e: Estado,
  personaId: string,
  equipo: Equipo,
): "sin_equipo" | "propio_equipo" | null {
  const persona = e.personas[personaId];
  if (!persona?.equipoId || !e.equipos[persona.equipoId]) return "sin_equipo";
  if (persona.equipoId === equipo.id) return "propio_equipo";
  return null;
}
