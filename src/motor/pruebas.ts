// Utilidades para los tests del motor (no es un test en sí). Úsalas en features/<f>/<f>.test.ts.
// Los tests verifican solo comportamiento observable: errores, vistas por rol y eventos con audiencia.
import type { Comando, RespuestaEntrar } from "../protocolo";
import { aplicar } from "./aplicar";
import { azarDeterminista } from "./azar";
import { estadoInicial, type Estado } from "./estado";
import { vistaAdmin, vistaAsistente, vistaRecap, vistaStage } from "./proyecciones";
import type { Actor, Entorno, Evento, Resultado } from "./tipos";

export const ADMIN: Actor = { tipo: "admin" };
export const SISTEMA: Actor = { tipo: "sistema" };
export const ANONIMO: Actor = { tipo: "anonimo" };
export const asistente = (id: string): Actor => ({ tipo: "asistente", id });

/** 2 de octubre de 2026, 19:00 en Lima (UTC-5). */
export const T0 = Date.UTC(2026, 9, 3, 0, 0, 0);

export function nuevaPartida(opciones: { ahora?: number; estado?: Estado; adminPin?: string } = {}) {
  let estado = opciones.estado ?? estadoInicial();
  let ahora = opciones.ahora ?? T0;
  const entorno: Entorno = { azar: azarDeterminista(), adminPin: opciones.adminPin ?? "1234" };
  const conectados = new Set<string>();
  /** Todos los eventos emitidos por comandos exitosos (para tests de no-spoiler). */
  const eventos: Evento[] = [];

  const partida = {
    get estado() {
      return estado;
    },
    get ahora() {
      return ahora;
    },
    eventos,
    conectados,
    avanzar(ms: number) {
      ahora += ms;
    },
    /** Aplica un comando; si es exitoso, el estado avanza. Devuelve el Resultado tal cual. */
    aplicar(cmd: Comando, actor: Actor): Resultado {
      const r = aplicar(estado, cmd, actor, ahora, entorno);
      if (r.ok) {
        estado = r.estado;
        eventos.push(...r.eventos);
      }
      return r;
    },
    /** Como `aplicar` pero lanza si el motor rechaza el comando. */
    ok(cmd: Comando, actor: Actor) {
      const r = partida.aplicar(cmd, actor);
      if (!r.ok) throw new Error(`Comando ${cmd.tipo} rechazado: ${r.error.codigo} (${r.error.mensaje})`);
      return r;
    },
    /** Entra con un nombre y devuelve el id de la persona (la marca como conectada). */
    entrar(nombre: string): string {
      const r = partida.ok({ tipo: "entrar", nombre }, ANONIMO);
      const { personaId } = r.respuesta as RespuestaEntrar;
      conectados.add(personaId);
      return personaId;
    },
    vistaAsistente: (id: string | null) => vistaAsistente(estado, id, { conectados }),
    vistaStage: () => vistaStage(estado, { conectados }),
    vistaAdmin: () => vistaAdmin(estado, { conectados }),
    vistaRecap: () => vistaRecap(estado),
  };
  return partida;
}

export type Partida = ReturnType<typeof nuevaPartida>;
