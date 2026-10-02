// Agregación de reacciones en ventanas (~300 ms) antes de difundirlas al stage/overlay (ticket 05).
// Puro: el Durable Object decide CUÁNDO vaciar (timer); aquí solo se suman conteos.
import type { ConteoEmojis, EventoPayload, EventoReacciones } from "../../../protocolo";
import type { Emoji } from "./estado";

export const VENTANA_AGREGACION_MS = 300;

export function esEventoReacciones(p: EventoPayload): p is EventoReacciones {
  return p.tipo === "reacciones";
}

export class AgregadorReacciones {
  private porEquipo = new Map<string, ConteoEmojis>();

  get vacio(): boolean {
    return this.porEquipo.size === 0;
  }

  agregar(ev: EventoReacciones): void {
    const acumulado = this.porEquipo.get(ev.equipoId) ?? {};
    for (const [emoji, n] of Object.entries(ev.conteos) as [Emoji, number][]) {
      acumulado[emoji] = (acumulado[emoji] ?? 0) + n;
    }
    this.porEquipo.set(ev.equipoId, acumulado);
  }

  /** Devuelve un evento por equipo con los conteos acumulados y deja el buffer vacío. */
  vaciar(): EventoReacciones[] {
    const salida = [...this.porEquipo].map(([equipoId, conteos]) => ({ tipo: "reacciones" as const, equipoId, conteos }));
    this.porEquipo.clear();
    return salida;
  }
}
