// Handlers de la feature "pitch" (ticket 04). Ver "Receta: agregar un comando" en CLAUDE.md.
// Máquina de estados: fase `lobby` -> `pitches` al iniciar el primer pitch; equipo `pendiente` -> `pitcheando`.
// (`pitcheando` -> `invirtiendo` -> `cerrado` es del ticket 06.)
import type { ComandoPitch } from "../../../protocolo";
import type { Estado, HandlersDe } from "../../tipos";
import { exigirAdmin, rechazar } from "../../util";
import type { Equipo } from "../equipos/estado";

/** Equipos en el orden de pitches (orden, y a igualdad, creación). */
export function equiposEnOrden(e: Estado): Equipo[] {
  return Object.values(e.equipos).sort((a, b) => a.orden - b.orden || a.creadoEn - b.creadoEn);
}

/** El equipo en `pitcheando` o `invirtiendo` (solo puede haber uno), o undefined. */
export function equipoActivo(e: Estado): Equipo | undefined {
  return Object.values(e.equipos).find((eq) => eq.estado === "pitcheando" || eq.estado === "invirtiendo");
}

/** El siguiente equipo pendiente en el orden de pitches, o undefined. */
export function siguienteEquipo(e: Estado): Equipo | undefined {
  return equiposEnOrden(e).find((eq) => eq.estado === "pendiente");
}

function renumerar(lista: Equipo[]): void {
  lista.forEach((eq, i) => {
    eq.orden = i;
  });
}

export const comandos: HandlersDe<ComandoPitch> = {
  ordenar(e, cmd, actor) {
    const noAdmin = exigirAdmin(actor);
    if (noAdmin) return noAdmin;
    const ids = cmd.equipoIds;
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) {
      return rechazar("orden_invalido", "Orden inválido.");
    }
    if (new Set(ids).size !== ids.length) return rechazar("orden_invalido", "Hay equipos repetidos en el orden.");
    if (ids.some((id) => !e.equipos[id])) {
      return rechazar("equipo_inexistente", "Algún equipo ya no existe. Vuelve a intentarlo.");
    }
    const listados = ids.map((id) => e.equipos[id]);
    const resto = equiposEnOrden(e).filter((eq) => !ids.includes(eq.id));
    renumerar([...listados, ...resto]);
  },

  ordenAleatorio(e, _cmd, actor, { entorno }) {
    const noAdmin = exigirAdmin(actor);
    if (noAdmin) return noAdmin;
    const todos = equiposEnOrden(e);
    const yaPitchearon = todos.filter((eq) => eq.estado !== "pendiente");
    const pendientes = todos.filter((eq) => eq.estado === "pendiente");
    // Fisher-Yates con el azar inyectado.
    for (let i = pendientes.length - 1; i > 0; i--) {
      const j = entorno.azar.entero(i + 1);
      [pendientes[i], pendientes[j]] = [pendientes[j], pendientes[i]];
    }
    renumerar([...yaPitchearon, ...pendientes]);
  },

  iniciarPitch(e, cmd, actor) {
    const noAdmin = exigirAdmin(actor);
    if (noAdmin) return noAdmin;
    if (e.fase !== "lobby" && e.fase !== "pitches") {
      return rechazar("fase_invalida", "Los pitches ya terminaron.");
    }
    const equipo = typeof cmd.equipoId === "string" ? e.equipos[cmd.equipoId] : undefined;
    if (!equipo) return rechazar("equipo_inexistente", "Ese equipo no existe.");
    const activo = equipoActivo(e);
    if (activo) {
      return rechazar(
        "pitch_en_curso",
        activo.estado === "invirtiendo"
          ? `La ronda de "${activo.nombre}" sigue abierta. Ciérrala primero.`
          : `"${activo.nombre}" está pitcheando. Termina su ronda (o cancela su pitch) primero.`,
      );
    }
    if (equipo.estado !== "pendiente") return rechazar("ya_pitcheo", `"${equipo.nombre}" ya pitcheó.`);

    equipo.estado = "pitcheando";
    e.fase = "pitches";
    const payload = { tipo: "pitchIniciado", equipoId: equipo.id, nombre: equipo.nombre, proyecto: equipo.proyecto } as const;
    return {
      eventos: [
        { audiencia: { tipo: "asistentes" }, payload },
        { audiencia: { tipo: "stage" }, payload },
      ],
    };
  },

  cancelarPitch(e, _cmd, actor) {
    const noAdmin = exigirAdmin(actor);
    if (noAdmin) return noAdmin;
    const equipo = Object.values(e.equipos).find((eq) => eq.estado === "pitcheando");
    if (!equipo) return rechazar("sin_pitch", "No hay ningún pitch en curso para cancelar.");
    equipo.estado = "pendiente";
    // Si fue el primer pitch (misclick), se vuelve al lobby y se desbloquean los cambios de equipo.
    if (e.fase === "pitches" && Object.values(e.equipos).every((eq) => eq.estado === "pendiente")) {
      e.fase = "lobby";
    }
  },

  mover(e, cmd, actor) {
    const noAdmin = exigirAdmin(actor);
    if (noAdmin) return noAdmin;
    const persona = typeof cmd.personaId === "string" ? e.personas[cmd.personaId] : undefined;
    if (!persona) return rechazar("persona_inexistente", "Esa persona ya no existe.");
    if (cmd.equipoId !== null && (typeof cmd.equipoId !== "string" || !e.equipos[cmd.equipoId])) {
      return rechazar("equipo_inexistente", "Ese equipo no existe.");
    }
    // Mover desde o hacia el equipo en ronda abierta permitiría invertir en el propio equipo.
    const origen = persona.equipoId ? e.equipos[persona.equipoId] : undefined;
    const destino = cmd.equipoId ? e.equipos[cmd.equipoId] : undefined;
    if (origen?.estado === "invirtiendo" || destino?.estado === "invirtiendo") {
      return rechazar("equipo_en_ronda", "Hay una ronda abierta para ese equipo: mueve a la persona cuando cierre.");
    }
    // Las inversiones ya hechas se mantienen (spec). El equipo anterior no se borra aunque quede vacío.
    persona.equipoId = cmd.equipoId;
  },

  eliminarEquipo(e, cmd, actor) {
    const noAdmin = exigirAdmin(actor);
    if (noAdmin) return noAdmin;
    const equipo = typeof cmd.equipoId === "string" ? e.equipos[cmd.equipoId] : undefined;
    if (!equipo) return rechazar("equipo_inexistente", "Ese equipo no existe.");
    if (e.fase === "revelando" || e.fase === "revelado") {
      return rechazar("en_revelado", "Ya empezó el revelado: no se puede cambiar el ranking ahora.");
    }
    if (equipo.estado === "pitcheando" || equipo.estado === "invirtiendo") {
      return rechazar("equipo_activo", `"${equipo.nombre}" está en pleno pitch o ronda: no se puede eliminar ahora.`);
    }
    const id = equipo.id;
    for (const p of Object.values(e.personas)) {
      if (p.equipoId === id) p.equipoId = null;
      // Un Golden Ticket gastado en este equipo vuelve a estar disponible.
      if (p.goldenEquipoId === id) p.goldenEquipoId = null;
    }
    for (const [clave, inv] of Object.entries(e.inversiones)) {
      if (inv.equipoId === id) delete e.inversiones[clave];
    }
    delete e.reacciones[id];
    delete e.equipos[id];
    renumerar(equiposEnOrden(e));
  },
};
