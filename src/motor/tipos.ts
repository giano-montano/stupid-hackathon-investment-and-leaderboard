// Tipos base del motor puro. Sin I/O: el tiempo (`ahora`) y el azar se inyectan.
import type { Comando, EventoPayload } from "../protocolo";
import type { Estado } from "./estado";

export type { Estado };

/** Quién ejecuta un comando. `anonimo` = socket sin sesión válida (p. ej. antes de `entrar`). */
export type Actor =
  | { tipo: "asistente"; id: string }
  | { tipo: "anonimo" }
  | { tipo: "admin" }
  | { tipo: "sistema" };

/** A quién se difunde un evento. `stage` incluye a /stage y /overlay. */
export type Audiencia =
  | { tipo: "asistente"; id: string }
  | { tipo: "asistentes" }
  | { tipo: "stage" }
  | { tipo: "admin" };

export interface Evento {
  audiencia: Audiencia;
  payload: EventoPayload;
}

/** Fuente de azar inyectable (los tests usan una determinista). */
export interface Azar {
  /** Id corto y único para entidades (personas, equipos...). */
  id(): string;
  /** Token opaco y largo para sesiones. */
  token(): string;
  /** Entero uniforme en [0, max). */
  entero(max: number): number;
}

/** Dependencias externas que el adaptador entrega al motor. */
export interface Entorno {
  azar: Azar;
  /** Secret ADMIN_PIN del Worker (ticket 03). */
  adminPin?: string;
}

export interface Ctx {
  ahora: number;
  entorno: Entorno;
}

export interface ErrorMotor {
  codigo: string;
  /** Mensaje en español, listo para mostrar en la UI. */
  mensaje: string;
}

export type Resultado =
  | {
      ok: true;
      estado: Estado;
      eventos: Evento[];
      /** Va en el `respuesta` del ack al socket que envió el comando. */
      respuesta?: unknown;
      /**
       * true = el DO puede agrupar la escritura en SQLite (comandos muy frecuentes, p. ej. reacciones).
       * Contrato: un comando diferible NO cambia ninguna proyección ni la alarma (el DO no las recalcula).
       */
      diferible: boolean;
    }
  | { ok: false; error: ErrorMotor };

/** Lo que devuelve un handler: nada, una salida, o un rechazo (ver `rechazar`). */
export type SalidaHandler =
  | void
  | { eventos?: Evento[]; respuesta?: unknown; diferible?: boolean }
  | { rechazo: ErrorMotor };

/**
 * Handler de un comando. Recibe un BORRADOR del estado (copia profunda) y puede mutarlo
 * libremente: si devuelve un rechazo, el borrador se descarta.
 */
export type Handler<C extends Comando> = (
  borrador: Estado,
  cmd: C,
  actor: Actor,
  ctx: Ctx,
) => SalidaHandler;

/** Mapa tipo -> handler para un subconjunto de comandos (lo que exporta cada feature). */
export type HandlersDe<C extends Comando> = {
  [K in C["tipo"]]: Handler<Extract<C, { tipo: K }>>;
};

/** Contexto que el adaptador pasa a las proyecciones (no es parte del estado persistido). */
export interface CtxVista {
  /** Ids de personas con al menos un WebSocket abierto. */
  conectados: ReadonlySet<string>;
}
