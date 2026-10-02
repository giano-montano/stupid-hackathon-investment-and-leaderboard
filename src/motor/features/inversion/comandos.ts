// Handlers de la feature "inversion" (ticket 06). Ver "Receta: agregar un comando" en CLAUDE.md.
// Máquina de estados por equipo: `pitcheando` -> `invirtiendo(deadline)` -> `cerrado`.
// La autoridad del cierre es el servidor: la alarma del DO dispara `vencerRonda` (ver motor/alarma.ts)
// y, aunque la alarma se atrase, `invertir` rechaza si `ahora` > deadline.
import type { ComandoInversion, RespuestaInvertir } from "../../../protocolo";
import { EXTENSION_SEG, MONTO_MAX } from "../../../protocolo/inversion";
import type { Estado, Evento, HandlersDe } from "../../tipos";
import { esRechazo, exigirAdmin, exigirAsistente, rechazar } from "../../util";
import type { Equipo } from "../equipos/estado";
import { claveInversion, equipoInvirtiendo, motivoNoInvierte, teaserDe } from "./reglas";

function sinRonda() {
  return rechazar("sin_ronda", "No hay ninguna ronda de inversión abierta.");
}

/** Cierra la ronda de `equipo` (manual o por alarma) y emite el teaser sin montos. */
function cerrar(e: Estado, equipo: Equipo): { eventos: Evento[] } {
  equipo.estado = "cerrado";
  equipo.deadline = null;
  e.ultimaRondaId = equipo.id;
  // Ticket 07: aquí se consume el Golden Ticket de quienes lo tenían activo en esta ronda.
  const payload = { tipo: "rondaCerrada", ...teaserDe(e, equipo) } as const;
  return {
    eventos: [
      { audiencia: { tipo: "asistentes" }, payload },
      { audiencia: { tipo: "stage" }, payload },
      { audiencia: { tipo: "admin" }, payload },
    ],
  };
}

export const comandos: HandlersDe<ComandoInversion> = {
  abrirInversion(e, _cmd, actor, { ahora }) {
    const noAdmin = exigirAdmin(actor);
    if (noAdmin) return noAdmin;
    const abierta = equipoInvirtiendo(e);
    if (abierta) return rechazar("ronda_abierta", `La ronda de "${abierta.nombre}" ya está abierta.`);
    const equipo = Object.values(e.equipos).find((eq) => eq.estado === "pitcheando");
    if (!equipo) return rechazar("sin_pitch", "Primero inicia el pitch de un equipo.");

    equipo.estado = "invirtiendo";
    equipo.deadline = ahora + e.config.duracionRondaSeg * 1000;
    const payload = { tipo: "rondaAbierta", equipoId: equipo.id, nombre: equipo.nombre, deadline: equipo.deadline } as const;
    return {
      eventos: [
        { audiencia: { tipo: "asistentes" }, payload },
        { audiencia: { tipo: "stage" }, payload },
      ],
    };
  },

  extender(e, _cmd, actor, { ahora }) {
    const noAdmin = exigirAdmin(actor);
    if (noAdmin) return noAdmin;
    const equipo = equipoInvirtiendo(e);
    if (!equipo || equipo.deadline === null) return sinRonda();
    if (ahora > equipo.deadline) return rechazar("ronda_vencida", "La ronda ya terminó.");

    equipo.deadline += EXTENSION_SEG * 1000;
    const payload = { tipo: "rondaExtendida", equipoId: equipo.id, deadline: equipo.deadline } as const;
    return {
      eventos: [
        { audiencia: { tipo: "asistentes" }, payload },
        { audiencia: { tipo: "stage" }, payload },
      ],
    };
  },

  cerrarRonda(e, _cmd, actor) {
    const noAdmin = exigirAdmin(actor);
    if (noAdmin) return noAdmin;
    const equipo = equipoInvirtiendo(e);
    if (!equipo) return sinRonda();
    return cerrar(e, equipo);
  },

  vencerRonda(e, _cmd, actor, { ahora }) {
    if (actor.tipo !== "sistema") return rechazar("solo_sistema", "Este comando lo dispara el servidor.");
    const equipo = equipoInvirtiendo(e);
    // Idempotente: sin ronda, o si la alarma sonó antes de tiempo, no hace nada
    // (el DO vuelve a programar la alarma en el deadline vigente tras cada comando exitoso).
    if (!equipo) return;
    if (equipo.deadline !== null && ahora < equipo.deadline) return;
    return cerrar(e, equipo);
  },

  invertir(e, cmd, actor, { ahora }) {
    const yo = exigirAsistente(e, actor);
    if (esRechazo(yo)) return yo;
    const equipo = equipoInvirtiendo(e);
    if (!equipo || equipo.deadline === null) return sinRonda();
    if (ahora > equipo.deadline) return rechazar("ronda_vencida", "Se acabó el tiempo: la ronda ya cerró.");
    const motivo = motivoNoInvierte(e, yo.id, equipo);
    if (motivo === "sin_equipo") return rechazar("sin_equipo", "Necesitas un equipo para poder invertir.");
    if (motivo === "propio_equipo") return rechazar("propio_equipo", "No puedes invertir en tu propio equipo.");
    const monto = cmd.monto;
    if (typeof monto !== "number" || !Number.isInteger(monto) || monto < 0 || monto > MONTO_MAX) {
      return rechazar("monto_invalido", "El monto debe ser un entero entre $0 y $1,000,000.");
    }

    const clave = claveInversion(yo.id, equipo.id);
    const previa = e.inversiones[clave];
    e.inversiones[clave] = { personaId: yo.id, equipoId: equipo.id, monto, golden: previa?.golden ?? false };
    const respuesta: RespuestaInvertir = { monto };
    return { respuesta };
  },
};
