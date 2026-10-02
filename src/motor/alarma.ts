// Puente puro con la alarma del Durable Object (ticket 06). El DO ya está cableado:
// - tras cada comando exitoso programa la alarma en `proximaAlarma(estado)` (o la borra si es null);
// - cuando suena, aplica `comandoAlarma(estado)` con actor `sistema`.
import type { Comando } from "../protocolo";
import type { Estado } from "./tipos";

export function proximaAlarma(_e: Estado): number | null {
  // Ticket 06: devolver el `deadline` del equipo en estado "invirtiendo".
  return null;
}

export function comandoAlarma(_e: Estado): Comando | null {
  // Ticket 06: return { tipo: "vencerRonda" };
  return null;
}
