// Puente puro con la alarma del Durable Object (ticket 06). El DO ya está cableado:
// - tras cada comando exitoso programa la alarma en `proximaAlarma(estado)` (o la borra si es null);
// - cuando suena, aplica `comandoAlarma(estado)` con actor `sistema`.
// `vencerRonda` es idempotente: si la alarma suena antes del deadline (p. ej. tras un `extender`
// que no alcanzó a reprogramarla), no cierra nada y el DO vuelve a programarla en el deadline vigente.
import type { Comando } from "../protocolo";
import { equipoInvirtiendo } from "./features/inversion/reglas";
import type { Estado } from "./tipos";

/** Deadline (ms absolutos) de la ronda abierta, o null si no hay ninguna. */
export function proximaAlarma(e: Estado): number | null {
  return equipoInvirtiendo(e)?.deadline ?? null;
}

export function comandoAlarma(e: Estado): Comando | null {
  return equipoInvirtiendo(e) ? { tipo: "vencerRonda" } : null;
}
