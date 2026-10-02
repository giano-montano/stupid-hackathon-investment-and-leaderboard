// Handlers de la feature "reacciones" (ticket 05). Ver "Receta: agregar un comando" en CLAUDE.md.
import type { ComandoReacciones, RespuestaReaccionar } from "../../../protocolo";
import type { HandlersDe } from "../../tipos";
import { esRechazo, exigirAsistente, rechazar } from "../../util";
import { equipoActivo } from "../pitch/comandos";
import { EMOJIS, type Emoji } from "./estado";

/** Máximo de reacciones aceptadas por asistente en cualquier ventana de 1 s. */
export const MAX_REACCIONES_POR_SEGUNDO = 5;
const VENTANA_MS = 1000;

export function esEmoji(x: unknown): x is Emoji {
  return typeof x === "string" && (EMOJIS as readonly string[]).includes(x);
}

export const comandos: HandlersDe<ComandoReacciones> = {
  reaccionar(e, cmd, actor, { ahora }) {
    const yo = exigirAsistente(e, actor);
    if (esRechazo(yo)) return yo;
    if (!esEmoji(cmd.emoji)) return rechazar("emoji_invalido", "Ese emoji no está en la botonera.");
    const equipo = equipoActivo(e);
    if (!equipo) return rechazar("sin_pitch", "Ahora no hay ningún pitch al que reaccionar.");

    // Límite de ritmo: el exceso se descarta en silencio (ok, sin eventos ni conteo).
    const recientes = (e.ritmoReacciones[yo.id] ?? []).filter((t) => ahora - t < VENTANA_MS);
    if (recientes.length >= MAX_REACCIONES_POR_SEGUNDO) {
      e.ritmoReacciones[yo.id] = recientes;
      return { respuesta: { aceptada: false } satisfies RespuestaReaccionar, diferible: true };
    }
    recientes.push(ahora);
    e.ritmoReacciones[yo.id] = recientes;

    const conteos = (e.reacciones[equipo.id] ??= {});
    conteos[cmd.emoji] = (conteos[cmd.emoji] ?? 0) + 1;

    return {
      respuesta: { aceptada: true } satisfies RespuestaReaccionar,
      // Muy frecuente: el DO agrupa la escritura en SQLite y no recalcula vistas.
      diferible: true,
      eventos: [
        { audiencia: { tipo: "stage" }, payload: { tipo: "reacciones", equipoId: equipo.id, conteos: { [cmd.emoji]: 1 } } },
      ],
    };
  },
};
