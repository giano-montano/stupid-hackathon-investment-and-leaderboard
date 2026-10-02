// Handlers de la feature "golden" (ticket 07).
// Reglas: un solo uso por asistente; se activa/quita mientras la ronda está abierta; se consume
// al cerrar la ronda (ver `consumirGolden`, llamado desde `cerrar` en inversion/comandos.ts).
import type { ComandoGolden } from "../../../protocolo";
import type { Estado, HandlersDe } from "../../tipos";
import { esRechazo, exigirAsistente, rechazar } from "../../util";
import type { Equipo } from "../equipos/estado";
import { claveInversion, equipoInvirtiendo, inversionesDe, motivoNoInvierte } from "../inversion/reglas";

/**
 * Al cerrar la ronda de `equipo`: quien tenía el Golden activo con monto > 0 lo gasta en este
 * equipo. Con monto 0 no duplica nada, así que no se gasta (se desactiva).
 */
export function consumirGolden(e: Estado, equipo: Equipo): void {
  for (const inv of inversionesDe(e, equipo.id)) {
    if (!inv.golden) continue;
    const persona = e.personas[inv.personaId];
    if (inv.monto > 0 && persona && !persona.goldenEquipoId) persona.goldenEquipoId = equipo.id;
    else inv.golden = false;
  }
}

export const comandos: HandlersDe<ComandoGolden> = {
  golden(e, cmd, actor, { ahora }) {
    const yo = exigirAsistente(e, actor);
    if (esRechazo(yo)) return yo;
    if (typeof cmd.activar !== "boolean") return rechazar("golden_invalido", "Comando inválido.");
    const equipo = equipoInvirtiendo(e);
    if (!equipo || equipo.deadline === null) {
      return rechazar("sin_ronda", "No hay ninguna ronda de inversión abierta.");
    }
    if (ahora > equipo.deadline) return rechazar("ronda_vencida", "Se acabó el tiempo: la ronda ya cerró.");
    const motivo = motivoNoInvierte(e, yo.id, equipo);
    if (motivo === "sin_equipo") return rechazar("sin_equipo", "Necesitas un equipo para poder invertir.");
    if (motivo === "propio_equipo") return rechazar("propio_equipo", "No puedes usarlo en tu propio equipo.");

    const clave = claveInversion(yo.id, equipo.id);
    const inv = e.inversiones[clave];
    if (!cmd.activar) {
      if (inv) inv.golden = false;
      return { respuesta: { activo: false } };
    }
    if (yo.goldenEquipoId) {
      const donde = e.equipos[yo.goldenEquipoId]?.nombre;
      return rechazar("golden_usado", `Ya usaste tu Golden Ticket${donde ? ` en "${donde}"` : ""}.`);
    }
    if (inv) inv.golden = true;
    else e.inversiones[clave] = { personaId: yo.id, equipoId: equipo.id, monto: 0, golden: true };

    if (e.goldenAnunciado[yo.id] === equipo.id) return { respuesta: { activo: true } };
    e.goldenAnunciado[yo.id] = equipo.id;
    const payload = {
      tipo: "goldenUsado",
      personaId: yo.id,
      nombre: yo.nombre,
      equipoId: equipo.id,
      equipoNombre: equipo.nombre,
    } as const;
    return {
      respuesta: { activo: true },
      eventos: [
        { audiencia: { tipo: "stage" }, payload },
        { audiencia: { tipo: "admin" }, payload },
      ],
    };
  },
};
