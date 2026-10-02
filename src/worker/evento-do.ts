// Durable Object del evento: adaptador DELGADO entre WebSocket <-> motor <-> SQLite <-> difusión.
// No pongas reglas de juego aquí: van en src/motor.
//
// Flujo:
// - Al despertar: carga el estado (JSON en una fila de SQLite) en memoria.
// - Socket nuevo: el cliente manda { tipo: "hola", rol, token }; se guarda en el attachment
//   (sobrevive a la hibernación) y se responde con la vista del rol.
// - Comando: se resuelve el actor desde (rol, token), se llama a `aplicar`, se persiste,
//   se responde ack/error con el id, se difunden los eventos por audiencia y se reenvía la
//   vista a cada socket cuya proyección cambió.
// - "Conectado" = persona con al menos un WebSocket de asistente abierto.
import { DurableObject } from "cloudflare:workers";
import type { Comando, EventoPayload, MensajeCliente, MensajeServidor, Rol } from "../protocolo";
import {
  aplicar,
  azarCripto,
  comandoAlarma,
  proximaAlarma,
  rehidratar,
  resolverActor,
  vistaAdmin,
  vistaAsistente,
  vistaRecap,
  vistaStage,
  type Actor,
  type Audiencia,
  type Entorno,
  type Estado,
  type Evento,
} from "../motor";
import { AgregadorReacciones, esEventoReacciones, VENTANA_AGREGACION_MS } from "../motor/features/reacciones/agregador";

interface Adjunto {
  rol: Rol | null;
  token: string | null;
}

const ROLES: readonly Rol[] = ["asistente", "stage", "admin"];
const RETRASO_PERSISTENCIA_DIFERIBLE_MS = 2000;

const MAX_COMANDOS_POR_SEGUNDO = 15;

export class EventoDO extends DurableObject<Env> {
  private estado!: Estado;
  /** Último JSON de vista enviado a cada socket (se pierde al hibernar: entonces se reenvía). */
  private ultimaVista = new WeakMap<WebSocket, string>();
  private persistenciaPendiente: ReturnType<typeof setTimeout> | null = null;
  /** Reacciones (ticket 05): se acumulan y se difunden al stage cada ~300 ms. */
  private reacciones = new AgregadorReacciones();
  private envioReaccionesPendiente: ReturnType<typeof setTimeout> | null = null;
  /** Último JSON escrito en SQLite: si no cambió, no se reescribe (cuida el cupo de escrituras). */
  private ultimoJsonPersistido: string | null = null;
  /** Límite de comandos por socket (anti-spam desde devtools); se pierde al hibernar, no importa. */
  private cuotaComandos = new WeakMap<WebSocket, { desde: number; n: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      ctx.storage.sql.exec(
        "CREATE TABLE IF NOT EXISTS estado (id INTEGER PRIMARY KEY CHECK (id = 1), json TEXT NOT NULL, actualizado INTEGER NOT NULL)",
      );
      const fila = ctx.storage.sql.exec<{ json: string }>("SELECT json FROM estado WHERE id = 1").toArray()[0];
      this.estado = rehidratar(fila ? JSON.parse(fila.json) : null);
    });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"tipo":"ping"}', '{"tipo":"pong"}'));
  }

  // ---------- HTTP ----------

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/ws") {
      if (request.headers.get("Upgrade") !== "websocket") {
        return new Response("Se esperaba un WebSocket", { status: 426 });
      }
      const { 0: cliente, 1: servidor } = new WebSocketPair();
      this.ctx.acceptWebSocket(servidor);
      servidor.serializeAttachment({ rol: null, token: null } satisfies Adjunto);
      return new Response(null, { status: 101, webSocket: cliente });
    }
    if (url.pathname === "/api/recap") {
      // Sin publicar: 404 sin datos. Publicado: JSON con caché corta (se puede despublicar).
      const recap = vistaRecap(this.estado);
      const cache = { "Cache-Control": "public, max-age=30" };
      if (!recap.publicado) return Response.json({ publicado: false }, { status: 404, headers: { "Cache-Control": "no-store" } });
      return Response.json(recap, { headers: cache });
    }
    return new Response("No encontrado", { status: 404 });
  }

  // ---------- WebSocket (hibernación) ----------

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    let msg: MensajeCliente;
    try {
      msg = JSON.parse(typeof data === "string" ? data : new TextDecoder().decode(data));
    } catch {
      return this.enviar(ws, { tipo: "error", id: null, codigo: "json_invalido", mensaje: "Mensaje inválido.", ahora: Date.now() });
    }

    if (typeof msg !== "object" || msg === null) {
      return this.enviar(ws, { tipo: "error", id: null, codigo: "json_invalido", mensaje: "Mensaje inválido.", ahora: Date.now() });
    }

    if (msg.tipo === "ping") return this.enviar(ws, { tipo: "pong" });

    if (msg.tipo === "hola") {
      const rol = ROLES.includes(msg.rol) ? msg.rol : null;
      if (!rol) {
        return this.enviar(ws, { tipo: "error", id: null, codigo: "rol_invalido", mensaje: "Rol inválido.", ahora: Date.now() });
      }
      ws.serializeAttachment({ rol, token: typeof msg.token === "string" ? msg.token : null } satisfies Adjunto);
      this.ultimaVista.delete(ws);
      // Este socket recibe su snapshot marcado como respuesta al hola; el resto (stage/admin)
      // recibe la vista actualizada si cambió el conteo de conectados.
      return this.difundirVistas(undefined, ws);
    }

    if (msg.tipo === "cmd") {
      if (typeof msg.id !== "string") {
        // Sin id string el cliente no recibiría el ack (p. ej. el token de `entrar`): no se ejecuta.
        return this.enviar(ws, { tipo: "error", id: null, codigo: "id_invalido", mensaje: "Mensaje inválido.", ahora: Date.now() });
      }
      const id = msg.id;
      if (this.excedeCuota(ws)) {
        return this.enviar(ws, { tipo: "error", id, codigo: "demasiado_rapido", mensaje: "Más despacio 🙂", ahora: Date.now() });
      }
      const adj = this.adjunto(ws);
      const actor = resolverActor(this.estado, adj.rol, adj.token);
      const respuesta = this.ejecutar(msg.cmd, actor);
      if (!respuesta.ok) {
        return this.enviar(ws, { tipo: "error", id, codigo: respuesta.codigo, mensaje: respuesta.mensaje, ahora: Date.now() });
      }
      if (id) this.enviar(ws, { tipo: "ack", id, respuesta: respuesta.respuesta, ahora: Date.now() });
      return;
    }

    this.enviar(ws, { tipo: "error", id: null, codigo: "mensaje_desconocido", mensaje: "Mensaje desconocido.", ahora: Date.now() });
  }

  async webSocketClose(ws: WebSocket, code: number, _reason: string, _wasClean: boolean): Promise<void> {
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code, "adiós");
    } catch {
      /* ya cerrado */
    }
    this.difundirVistas(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    this.difundirVistas(ws);
  }

  async alarm(): Promise<void> {
    const cmd = comandoAlarma(this.estado);
    if (cmd) this.ejecutar(cmd, { tipo: "sistema" });
  }

  // ---------- Núcleo del adaptador ----------

  /** Aplica un comando, persiste, difunde eventos y vistas. Devuelve lo necesario para el ack. */
  private ejecutar(
    cmd: Comando,
    actor: Actor,
  ): { ok: true; respuesta?: unknown } | { ok: false; codigo: string; mensaje: string } {
    const entorno: Entorno = { azar: azarCripto, adminPin: this.env.ADMIN_PIN };
    const r = aplicar(this.estado, cmd, actor, Date.now(), entorno);
    if (!r.ok) return { ok: false, codigo: r.error.codigo, mensaje: r.error.mensaje };

    this.estado = r.estado;
    if (r.diferible) {
      // Comando muy frecuente (reacciones): no cambia proyecciones ni alarmas, así que solo
      // se agrupa la escritura y se difunden sus eventos (que a su vez se agrupan, ver abajo).
      this.programarPersistencia();
      this.difundirEventos(r.eventos);
      return { ok: true, respuesta: r.respuesta };
    }
    this.persistir();
    this.sincronizarAlarma();
    this.difundirEventos(r.eventos);
    this.difundirVistas();
    return { ok: true, respuesta: r.respuesta };
  }

  private persistir(): void {
    if (this.persistenciaPendiente) {
      clearTimeout(this.persistenciaPendiente);
      this.persistenciaPendiente = null;
    }
    const json = JSON.stringify(this.estado);
    if (json === this.ultimoJsonPersistido) return;
    try {
      this.ctx.storage.sql.exec("INSERT OR REPLACE INTO estado (id, json, actualizado) VALUES (1, ?, ?)", json, Date.now());
      this.ultimoJsonPersistido = json;
    } catch (err) {
      // Si SQLite falla (p. ej. cupo diario agotado) el juego sigue en memoria en vez de congelarse.
      console.error("No se pudo persistir el estado", err);
    }
  }

  /** true si el socket mandó más de MAX_COMANDOS_POR_SEGUNDO en el último segundo. */
  private excedeCuota(ws: WebSocket): boolean {
    const ahora = Date.now();
    const c = this.cuotaComandos.get(ws);
    if (!c || ahora - c.desde >= 1000) {
      this.cuotaComandos.set(ws, { desde: ahora, n: 1 });
      return false;
    }
    c.n += 1;
    return c.n > MAX_COMANDOS_POR_SEGUNDO;
  }

  /** Para comandos muy frecuentes (reacciones): agrupa escrituras (free tier: 100k filas escritas/día). */
  private programarPersistencia(): void {
    if (this.persistenciaPendiente) return;
    this.persistenciaPendiente = setTimeout(() => this.persistir(), RETRASO_PERSISTENCIA_DIFERIBLE_MS);
  }

  private sincronizarAlarma(): void {
    const t = proximaAlarma(this.estado);
    if (t === null) void this.ctx.storage.deleteAlarm();
    else void this.ctx.storage.setAlarm(t);
  }

  // ---------- Difusión ----------

  private adjunto(ws: WebSocket): Adjunto {
    return (ws.deserializeAttachment() as Adjunto | null) ?? { rol: null, token: null };
  }

  private socketsAbiertos(excluir?: WebSocket): WebSocket[] {
    return this.ctx.getWebSockets().filter((ws) => ws !== excluir && ws.readyState === WebSocket.OPEN);
  }

  private conectados(sockets: WebSocket[]): Set<string> {
    const ids = new Set<string>();
    for (const ws of sockets) {
      const adj = this.adjunto(ws);
      const actor = resolverActor(this.estado, adj.rol, adj.token);
      if (adj.rol === "asistente" && actor.tipo === "asistente") ids.add(actor.id);
    }
    return ids;
  }

  /**
   * Recalcula la vista de cada socket y la envía solo si cambió.
   * `saludado`: socket que acaba de mandar `hola`; recibe su vista siempre, con `respuestaHola: true`.
   */
  private difundirVistas(excluir?: WebSocket, saludado?: WebSocket): void {
    const sockets = this.socketsAbiertos(excluir);
    const cx = { conectados: this.conectados(sockets) };
    const ahora = Date.now();
    let stage: string | null = null;
    let admin: string | null = null;
    let adminNull: string | null = null;

    for (const ws of sockets) {
      const adj = this.adjunto(ws);
      if (!adj.rol) continue;
      const actor = resolverActor(this.estado, adj.rol, adj.token);
      let json: string;
      if (adj.rol === "stage") {
        json = stage ??= JSON.stringify(vistaStage(this.estado, cx));
      } else if (adj.rol === "admin") {
        json = actor.tipo === "admin"
          ? (admin ??= JSON.stringify(vistaAdmin(this.estado, cx)))
          : (adminNull ??= "null");
      } else {
        json = JSON.stringify(vistaAsistente(this.estado, actor.tipo === "asistente" ? actor.id : null, cx));
      }
      const esSaludado = ws === saludado;
      if (!esSaludado && this.ultimaVista.get(ws) === json) continue;
      this.ultimaVista.set(ws, json);
      this.enviarCrudo(
        ws,
        `{"tipo":"vista","rol":${JSON.stringify(adj.rol)},"vista":${json},"ahora":${ahora}${esSaludado ? ',"respuestaHola":true' : ""}}`,
      );
    }
  }

  /** Reacciones (ticket 05): van al buffer y se difunden agregadas al vencer la ventana. */
  private agruparReacciones(eventos: Evento[]): Evento[] {
    const otros: Evento[] = [];
    for (const ev of eventos) {
      if (esEventoReacciones(ev.payload)) this.reacciones.agregar(ev.payload);
      else otros.push(ev);
    }
    if (!this.reacciones.vacio && !this.envioReaccionesPendiente) {
      this.envioReaccionesPendiente = setTimeout(() => {
        this.envioReaccionesPendiente = null;
        const agregados = this.reacciones.vaciar();
        this.difundirEventos(agregados.map((payload) => ({ audiencia: { tipo: "stage" }, payload })), false);
      }, VENTANA_AGREGACION_MS);
    }
    return otros;
  }

  private difundirEventos(eventos: Evento[], agrupar = true): void {
    if (agrupar) eventos = this.agruparReacciones(eventos);
    if (eventos.length === 0) return;
    const sockets = this.socketsAbiertos();
    const ahora = Date.now();
    for (const ws of sockets) {
      const adj = this.adjunto(ws);
      const actor = resolverActor(this.estado, adj.rol, adj.token);
      for (const ev of eventos) {
        if (this.esAudiencia(ev.audiencia, adj.rol, actor)) {
          this.enviar(ws, { tipo: "evento", evento: ev.payload as EventoPayload, ahora });
        }
      }
    }
  }

  private esAudiencia(a: Audiencia, rol: Rol | null, actor: Actor): boolean {
    switch (a.tipo) {
      case "stage":
        return rol === "stage";
      case "admin":
        return rol === "admin" && actor.tipo === "admin";
      case "asistentes":
        return rol === "asistente" && actor.tipo === "asistente";
      case "asistente":
        return rol === "asistente" && actor.tipo === "asistente" && actor.id === a.id;
    }
  }

  private enviar(ws: WebSocket, msg: MensajeServidor): void {
    this.enviarCrudo(ws, JSON.stringify(msg));
  }

  private enviarCrudo(ws: WebSocket, texto: string): void {
    try {
      ws.send(texto);
    } catch {
      /* socket cerrándose */
    }
  }
}
