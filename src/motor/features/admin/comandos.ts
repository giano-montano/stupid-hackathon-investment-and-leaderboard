// Handlers de la feature "admin" (ticket 03). Ver "Receta: agregar un comando" en CLAUDE.md.
import type { ComandoAdmin, RespuestaLogin } from "../../../protocolo";
import { estadoInicial } from "../../estado";
import type { Estado, HandlersDe } from "../../tipos";
import { exigirAdmin, rechazar } from "../../util";

export const DURACION_MIN_SEG = 10;
export const DURACION_MAX_SEG = 180;
/** Intentos fallidos seguidos antes de bloquear el login. */
export const LOGIN_MAX_FALLIDOS = 5;
export const LOGIN_BLOQUEO_MS = 60_000;
/** Tokens de admin vigentes a la vez (los más viejos caducan). */
const ADMIN_TOKENS_MAX = 20;

/** Compara dos strings en tiempo constante (respecto al contenido; recorre siempre el más largo). */
export function igualesTiempoConstante(a: string, b: string): boolean {
  const n = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < n; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

/**
 * Elimina a una persona: su ficha (y con ella su membresía de equipo y su Golden Ticket)
 * y todas sus inversiones. Las sesiones se tratan aparte (expulsar las borra; fusionar las re-apunta).
 */
function borrarPersona(e: Estado, personaId: string): void {
  delete e.personas[personaId];
  for (const [clave, inv] of Object.entries(e.inversiones)) {
    if (inv.personaId === personaId) delete e.inversiones[clave];
  }
}

export const comandos: HandlersDe<ComandoAdmin> = {
  login(e, cmd, _actor, { ahora, entorno }) {
    if (e.loginBloqueadoHasta > ahora) {
      const seg = Math.ceil((e.loginBloqueadoHasta - ahora) / 1000);
      return rechazar("login_bloqueado", `Demasiados intentos fallidos. Espera ${seg} s.`);
    }
    if (!entorno.adminPin) {
      return rechazar("admin_no_configurado", "Falta configurar ADMIN_PIN en el servidor.");
    }
    if (typeof cmd.pin !== "string" || cmd.pin.length > 64) {
      return rechazar("pin_invalido", "Escribe el PIN.");
    }

    if (!igualesTiempoConstante(cmd.pin, entorno.adminPin)) {
      // No es un rechazo: el intento fallido debe quedar registrado en el estado.
      e.loginFallidos += 1;
      let mensaje = "PIN incorrecto.";
      if (e.loginFallidos >= LOGIN_MAX_FALLIDOS) {
        e.loginFallidos = 0;
        e.loginBloqueadoHasta = ahora + LOGIN_BLOQUEO_MS;
        mensaje = `PIN incorrecto. Login bloqueado ${LOGIN_BLOQUEO_MS / 1000} s.`;
      }
      const respuesta: RespuestaLogin = { ok: false, mensaje };
      return { respuesta };
    }

    e.loginFallidos = 0;
    e.loginBloqueadoHasta = 0;
    const token = entorno.azar.token();
    e.adminTokens = [...e.adminTokens, token].slice(-ADMIN_TOKENS_MAX);
    const respuesta: RespuestaLogin = { ok: true, token };
    return { respuesta };
  },

  expulsar(e, cmd, actor) {
    const noAdmin = exigirAdmin(actor);
    if (noAdmin) return noAdmin;
    if (e.fase === "revelando" || e.fase === "revelado") {
      return rechazar("en_revelado", "Ya empezó el revelado: no se puede cambiar el ranking ahora.");
    }
    if (typeof cmd.personaId !== "string" || !e.personas[cmd.personaId]) {
      return rechazar("persona_inexistente", "Esa persona ya no existe.");
    }
    const id = cmd.personaId;
    for (const [token, pid] of Object.entries(e.sesiones)) {
      if (pid === id) delete e.sesiones[token];
    }
    borrarPersona(e, id);
  },

  fusionar(e, cmd, actor) {
    const noAdmin = exigirAdmin(actor);
    if (noAdmin) return noAdmin;
    if (e.fase === "revelando" || e.fase === "revelado") {
      return rechazar("en_revelado", "Ya empezó el revelado: no se puede cambiar el ranking ahora.");
    }
    const { duplicadoId, originalId } = cmd;
    if (typeof duplicadoId !== "string" || typeof originalId !== "string") {
      return rechazar("persona_inexistente", "Elige las dos cuentas.");
    }
    if (duplicadoId === originalId) {
      return rechazar("fusion_invalida", "No puedes fusionar una cuenta consigo misma.");
    }
    if (!e.personas[duplicadoId] || !e.personas[originalId]) {
      return rechazar("persona_inexistente", "Esa persona ya no existe.");
    }
    for (const [token, pid] of Object.entries(e.sesiones)) {
      if (pid === duplicadoId) e.sesiones[token] = originalId;
    }
    borrarPersona(e, duplicadoId);
  },

  fijarDuracion(e, cmd, actor) {
    const noAdmin = exigirAdmin(actor);
    if (noAdmin) return noAdmin;
    if (
      typeof cmd.seg !== "number" ||
      !Number.isInteger(cmd.seg) ||
      cmd.seg < DURACION_MIN_SEG ||
      cmd.seg > DURACION_MAX_SEG
    ) {
      return rechazar(
        "duracion_invalida",
        `La duración debe ser un entero entre ${DURACION_MIN_SEG} y ${DURACION_MAX_SEG} s.`,
      );
    }
    e.config.duracionRondaSeg = cmd.seg;
  },

  reset(e, _cmd, actor) {
    const noAdmin = exigirAdmin(actor);
    if (noAdmin) return noAdmin;
    // El recap publicado es el recuerdo del evento real: hay que despublicarlo a propósito antes de borrar todo.
    if (e.recapPublicado) return rechazar("recap_publicado", "Despublica el recap antes de resetear.");
    // Se conserva la configuración y las sesiones de admin; todo lo demás vuelve al valor inicial.
    const conservar: Partial<Estado> = { config: e.config, adminTokens: e.adminTokens };
    for (const clave of Object.keys(e)) delete (e as unknown as Record<string, unknown>)[clave];
    Object.assign(e, estadoInicial(), conservar);
    return {
      eventos: [
        { audiencia: { tipo: "stage" }, payload: { tipo: "eventoReseteado" } },
        { audiencia: { tipo: "admin" }, payload: { tipo: "eventoReseteado" } },
      ],
    };
  },
};
