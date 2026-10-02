// Handlers de la feature "revelado" (ticket 08).
// Fases: `pitches` -> `revelando(paso)` -> `revelado`. El ranking se calcula en reglas.ts.
import type { ComandoRevelado } from "../../../protocolo";
import type { Estado, Evento, HandlersDe } from "../../tipos";
import { exigirAdmin, rechazar } from "../../util";
import { equipoActivo } from "../pitch/comandos";
import { estadoPaso, ranking, totalPasos } from "./reglas";

function eventoPaso(e: Estado): Evento[] {
  const n = ranking(e).length;
  const payload = {
    tipo: "pasoRevelado",
    paso: e.pasoRevelado,
    totalPasos: totalPasos(n),
    enPodio: estadoPaso(n, e.pasoRevelado).enPodio,
  } as const;
  return [{ audiencia: { tipo: "stage" }, payload }];
}

export const comandos: HandlersDe<ComandoRevelado> = {
  iniciarRevelado(e, _cmd, actor) {
    const noAdmin = exigirAdmin(actor);
    if (noAdmin) return noAdmin;
    if (e.fase === "revelando" || e.fase === "revelado") {
      return rechazar("ya_revelando", "El revelado ya empezó.");
    }
    const activo = equipoActivo(e);
    if (activo?.estado === "invirtiendo") {
      return rechazar("ronda_abierta", `La ronda de "${activo.nombre}" sigue abierta. Ciérrala primero.`);
    }
    if (activo) {
      return rechazar("pitch_en_curso", `"${activo.nombre}" está pitcheando. Termina su ronda o cancela su pitch.`);
    }
    if (ranking(e).length === 0) {
      return rechazar("sin_rondas", "Ningún equipo tiene su ronda cerrada todavía.");
    }
    e.fase = "revelando";
    e.pasoRevelado = 0;
    return { eventos: eventoPaso(e) };
  },

  siguientePaso(e, _cmd, actor) {
    const noAdmin = exigirAdmin(actor);
    if (noAdmin) return noAdmin;
    if (e.fase === "revelado") return; // Al final no hace nada.
    if (e.fase !== "revelando") return rechazar("sin_revelado", "Primero inicia el revelado.");
    const total = totalPasos(ranking(e).length);
    e.pasoRevelado = Math.min(e.pasoRevelado + 1, total);
    if (e.pasoRevelado >= total) e.fase = "revelado";
    return { eventos: eventoPaso(e) };
  },
};
