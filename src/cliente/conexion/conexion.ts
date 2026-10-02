// Cliente WebSocket compartido por todas las vistas. Uno por rol (singleton).
// - Al abrir manda { tipo: "hola", rol, token } y recibe el snapshot (vista) de su rol.
// - Reconecta con backoff exponencial y vuelve a pedir el snapshot.
// - `enviar(cmd)` devuelve una promesa con el ack o el error del servidor.
import type { Comando, EventoPayload, MensajeCliente, MensajeServidor, Rol, VistaPorRol } from "../../protocolo";
import { leerTokenAdmin, leerTokenSesion } from "./sesion";

export type EstadoSocket = "conectando" | "abierto" | "cerrado";

export type ResultadoComando =
  | { ok: true; respuesta: unknown }
  | { ok: false; codigo: string; mensaje: string };

export interface Instantanea<R extends Rol> {
  /** undefined hasta recibir el primer snapshot. */
  vista: VistaPorRol[R] | undefined;
  estadoSocket: EstadoSocket;
  /** true cuando la vista actual ya corresponde al último `hola` (token vigente). */
  identificado: boolean;
}

const TIMEOUT_COMANDO_MS = 10_000;
const PING_MS = 10_000;
/** Sin ningún mensaje del servidor (ni el pong) durante este tiempo, el socket se da por muerto. */
const SILENCIO_MAX_MS = 25_000;

export class Conexion<R extends Rol> {
  private ws: WebSocket | null = null;
  private intentos = 0;
  private reintento: ReturnType<typeof setTimeout> | null = null;
  private ping: ReturnType<typeof setInterval> | null = null;
  private secuencia = 0;
  private pendientes = new Map<string, (r: ResultadoComando) => void>();
  private escuchas = new Set<() => void>();
  private escuchasEventos = new Set<(e: EventoPayload) => void>();
  private iniciada = false;
  /** Hora del último mensaje recibido: detecta sockets "zombie" (OPEN pero muertos tras cambiar de red). */
  private ultimoMensaje = Date.now();
  /** Diferencia reloj servidor - reloj cliente (ms). Úsala con `ahoraServidor()` para timers. */
  desfaseMs = 0;
  instantanea: Instantanea<R> = { vista: undefined, estadoSocket: "conectando", identificado: false };

  constructor(
    readonly rol: R,
    private readonly obtenerToken: () => string | null,
  ) {}

  iniciar(): void {
    if (this.iniciada) return;
    this.iniciada = true;
    this.conectar();
    const despertar = () => {
      const abierto = this.ws?.readyState === WebSocket.OPEN;
      if (abierto && Date.now() - this.ultimoMensaje > PING_MS + 5_000) {
        // Celular desbloqueado o cambio WiFi -> datos: el socket puede seguir "OPEN" pero muerto.
        this.forzarReconexion();
      } else if (!abierto && this.ws?.readyState !== WebSocket.CONNECTING) {
        this.intentos = 0;
        this.conectar();
      }
    };
    window.addEventListener("online", despertar);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") despertar();
    });
  }

  /** Vuelve a mandar `hola` con el token actual (p. ej. justo después de `entrar` o del login). */
  identificar(): void {
    this.actualizar({ identificado: false });
    this.mandar({ tipo: "hola", rol: this.rol, token: this.obtenerToken() });
  }

  enviar(cmd: Comando): Promise<ResultadoComando> {
    const id = `c${Date.now().toString(36)}${(++this.secuencia).toString(36)}`;
    if (this.ws?.readyState !== WebSocket.OPEN) {
      return Promise.resolve({ ok: false, codigo: "desconectado", mensaje: "Sin conexión. Reintentando…" });
    }
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pendientes.delete(id);
        resolve({ ok: false, codigo: "timeout", mensaje: "El servidor no respondió. Intenta de nuevo." });
        this.forzarReconexion();
      }, TIMEOUT_COMANDO_MS);
      this.pendientes.set(id, (r) => {
        clearTimeout(timer);
        resolve(r);
      });
      this.mandar({ tipo: "cmd", id, cmd });
    });
  }

  /** Hora actual según el servidor (corrige el desfase del reloj del dispositivo). */
  ahoraServidor(): number {
    return Date.now() + this.desfaseMs;
  }

  suscribir = (fn: () => void): (() => void) => {
    this.escuchas.add(fn);
    return () => this.escuchas.delete(fn);
  };

  alEvento(fn: (e: EventoPayload) => void): () => void {
    this.escuchasEventos.add(fn);
    return () => this.escuchasEventos.delete(fn);
  }

  // ---------- internos ----------

  /** Abandona el socket actual (aunque parezca abierto) y abre uno nuevo de inmediato. */
  private forzarReconexion(): void {
    const viejo = this.ws;
    this.ws = null; // su onclose tardío se ignora (compara con this.ws)
    if (this.ping) clearInterval(this.ping);
    for (const resolver of this.pendientes.values()) {
      resolver({ ok: false, codigo: "desconectado", mensaje: "Se cortó la conexión. Intenta de nuevo." });
    }
    this.pendientes.clear();
    try {
      viejo?.close();
    } catch {
      /* ya cerrado */
    }
    this.intentos = 0;
    this.conectar();
  }

  private conectar(): void {
    if (this.reintento) clearTimeout(this.reintento);
    this.reintento = null;
    this.actualizar({ estadoSocket: "conectando" });
    const proto = location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${proto}//${location.host}/ws`);
    this.ws = ws;

    ws.onopen = () => {
      this.intentos = 0;
      this.ultimoMensaje = Date.now();
      this.actualizar({ estadoSocket: "abierto" });
      this.identificar();
      if (this.ping) clearInterval(this.ping);
      this.ping = setInterval(() => {
        if (Date.now() - this.ultimoMensaje > SILENCIO_MAX_MS) return this.forzarReconexion();
        this.mandar({ tipo: "ping" });
      }, PING_MS);
    };
    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      this.ultimoMensaje = Date.now();
      this.recibir(ev.data as string);
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      if (this.ping) clearInterval(this.ping);
      for (const resolver of this.pendientes.values()) {
        resolver({ ok: false, codigo: "desconectado", mensaje: "Se cortó la conexión. Intenta de nuevo." });
      }
      this.pendientes.clear();
      this.actualizar({ estadoSocket: "cerrado" });
      const espera = Math.min(10_000, 500 * 2 ** this.intentos) + Math.random() * 300;
      this.intentos++;
      this.reintento = setTimeout(() => this.conectar(), espera);
    };
  }

  private recibir(texto: string): void {
    let msg: MensajeServidor;
    try {
      msg = JSON.parse(texto);
    } catch {
      return;
    }
    if ("ahora" in msg) this.desfaseMs = msg.ahora - Date.now();
    switch (msg.tipo) {
      case "vista":
        this.actualizar({
          vista: msg.vista as VistaPorRol[R],
          ...(msg.respuestaHola ? { identificado: true } : {}),
        });
        break;
      case "evento":
        for (const fn of this.escuchasEventos) fn(msg.evento);
        break;
      case "ack":
        this.pendientes.get(msg.id)?.({ ok: true, respuesta: msg.respuesta });
        this.pendientes.delete(msg.id);
        break;
      case "error":
        if (msg.id) {
          this.pendientes.get(msg.id)?.({ ok: false, codigo: msg.codigo, mensaje: msg.mensaje });
          this.pendientes.delete(msg.id);
        } else {
          console.warn("Error del servidor", msg.codigo, msg.mensaje);
        }
        break;
    }
  }

  private mandar(msg: MensajeCliente): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  private actualizar(parcial: Partial<Instantanea<R>>): void {
    this.instantanea = { ...this.instantanea, ...parcial };
    for (const fn of this.escuchas) fn();
  }
}

const conexiones: Partial<{ [K in Rol]: Conexion<K> }> = {};

const TOKENS: Record<Rol, () => string | null> = {
  asistente: leerTokenSesion,
  stage: () => null,
  admin: leerTokenAdmin,
};

/** Conexión única por rol; se inicia la primera vez que se pide. */
export function obtenerConexion<R extends Rol>(rol: R): Conexion<R> {
  let c = conexiones[rol] as Conexion<R> | undefined;
  if (!c) {
    c = new Conexion(rol, TOKENS[rol]);
    (conexiones as Record<Rol, Conexion<Rol>>)[rol] = c as unknown as Conexion<Rol>;
    c.iniciar();
  }
  return c;
}
