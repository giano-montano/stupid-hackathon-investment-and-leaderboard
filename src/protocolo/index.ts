// Protocolo cliente <-> servidor. Un solo lugar, con una sección (archivo) por feature.
// Para agregar comandos o eventos edita SOLO el archivo de tu feature; esta unión ya los incluye.
import type { VistaAdmin, VistaAsistente, VistaStage } from "../motor/proyecciones";
import type { ComandoPersonas, EventoPersonas } from "./personas";
import type { ComandoEquipos, EventoEquipos } from "./equipos";
import type { ComandoAdmin, EventoAdmin } from "./admin";
import type { ComandoPitch, EventoPitch } from "./pitch";
import type { ComandoReacciones, EventoReacciones } from "./reacciones";
import type { ComandoInversion, EventoInversion } from "./inversion";
import type { ComandoGolden, EventoGolden } from "./golden";
import type { ComandoRevelado, EventoRevelado } from "./revelado";
import type { ComandoProyecto, EventoProyecto } from "./proyecto";
import type { ComandoRecap, EventoRecap } from "./recap";

export type * from "./personas";
export type * from "./equipos";
export type * from "./admin";
export type * from "./pitch";
export type * from "./reacciones";
export type * from "./inversion";
export type * from "./golden";
export type * from "./revelado";
export type * from "./proyecto";
export type * from "./recap";

export type Comando =
  | ComandoPersonas
  | ComandoEquipos
  | ComandoAdmin
  | ComandoPitch
  | ComandoReacciones
  | ComandoInversion
  | ComandoGolden
  | ComandoRevelado
  | ComandoProyecto
  | ComandoRecap;

export type TipoComando = Comando["tipo"];

export type EventoPayload =
  | EventoPersonas
  | EventoEquipos
  | EventoAdmin
  | EventoPitch
  | EventoReacciones
  | EventoInversion
  | EventoGolden
  | EventoRevelado
  | EventoProyecto
  | EventoRecap;

/** Rol con el que se identifica un WebSocket. `/overlay` usa "stage". */
export type Rol = "asistente" | "stage" | "admin";

/** Vista (snapshot) que recibe cada rol. Admin sin token válido recibe `null`. */
export interface VistaPorRol {
  asistente: VistaAsistente;
  stage: VistaStage;
  admin: VistaAdmin | null;
}

// ---------- Sobres (envelopes) ----------

export type MensajeCliente =
  /** Primer mensaje tras abrir el socket (y de nuevo si cambia el token). */
  | { tipo: "hola"; rol: Rol; token?: string | null }
  /** Comando con id del cliente; el servidor responde ack o error con ese id. */
  | { tipo: "cmd"; id: string; cmd: Comando }
  | { tipo: "ping" };

export type MensajeServidor =
  /**
   * Snapshot completo de la vista del rol. Se reenvía cada vez que cambia.
   * `respuestaHola: true` = es la respuesta directa al último `hola` (la vista ya refleja ese token).
   */
  | { tipo: "vista"; rol: Rol; vista: VistaPorRol[Rol]; ahora: number; respuestaHola?: boolean }
  /** Evento efímero (anuncios, reacciones...) para la audiencia del socket. */
  | { tipo: "evento"; evento: EventoPayload; ahora: number }
  | { tipo: "ack"; id: string; respuesta?: unknown; ahora: number }
  | { tipo: "error"; id: string | null; codigo: string; mensaje: string; ahora: number }
  | { tipo: "pong" };
