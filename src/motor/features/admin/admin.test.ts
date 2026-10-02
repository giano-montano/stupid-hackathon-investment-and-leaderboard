import { describe, expect, it } from "vitest";
import type { Comando, RespuestaEntrar, RespuestaEquipo, RespuestaLogin } from "../../../protocolo";
import { resolverActor } from "../../identidad";
import { ADMIN, ANONIMO, asistente, nuevaPartida, type Partida } from "../../pruebas";
import { LOGIN_BLOQUEO_MS, LOGIN_MAX_FALLIDOS, igualesTiempoConstante } from "./comandos";

function login(p: Partida, pin: string) {
  return p.ok({ tipo: "login", pin }, ANONIMO).respuesta as RespuestaLogin;
}

function entrarConToken(p: Partida, nombre: string) {
  const r = p.ok({ tipo: "entrar", nombre }, ANONIMO);
  const { token, personaId } = r.respuesta as RespuestaEntrar;
  p.conectados.add(personaId);
  return { token, id: personaId };
}

function crearEquipo(p: Partida, personaId: string, nombre: string): RespuestaEquipo {
  return p.ok({ tipo: "crearEquipo", nombre }, asistente(personaId)).respuesta as RespuestaEquipo;
}

/** Inicia el pitch de `equipoId` y abre su ronda de inversión (ticket 06). */
function abrirRonda(p: Partida, equipoId: string) {
  p.ok({ tipo: "iniciarPitch", equipoId }, ADMIN);
  p.ok({ tipo: "abrirInversion" }, ADMIN);
}

describe("login de admin", () => {
  it("con el PIN correcto emite un token que resuelve al actor admin", () => {
    const p = nuevaPartida({ adminPin: "4321" });
    const r = login(p, "4321");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(resolverActor(p.estado, "admin", r.token)).toEqual(ADMIN);
    expect(resolverActor(p.estado, "admin", "otro")).toEqual(ANONIMO);
    // El token de admin no sirve como sesión de asistente.
    expect(resolverActor(p.estado, "asistente", r.token)).toEqual(ANONIMO);
  });

  it("con un PIN incorrecto no emite token", () => {
    const p = nuevaPartida({ adminPin: "4321" });
    const r = login(p, "1234");
    expect(r).toEqual({ ok: false, mensaje: "PIN incorrecto." });
    expect(p.estado.adminTokens).toEqual([]);
  });

  it("bloquea el login tras varios intentos fallidos, incluso con el PIN correcto", () => {
    const p = nuevaPartida({ adminPin: "4321" });
    for (let i = 0; i < LOGIN_MAX_FALLIDOS; i++) expect(login(p, "0000").ok).toBe(false);
    const bloqueado = p.aplicar({ tipo: "login", pin: "4321" }, ANONIMO);
    expect(bloqueado.ok ? null : bloqueado.error.codigo).toBe("login_bloqueado");
    p.avanzar(LOGIN_BLOQUEO_MS);
    expect(login(p, "4321").ok).toBe(true);
  });

  it("un login correcto reinicia el conteo de fallidos", () => {
    const p = nuevaPartida({ adminPin: "4321" });
    for (let i = 0; i < LOGIN_MAX_FALLIDOS - 1; i++) login(p, "0000");
    expect(login(p, "4321").ok).toBe(true);
    for (let i = 0; i < LOGIN_MAX_FALLIDOS - 1; i++) login(p, "0000");
    expect(login(p, "4321").ok).toBe(true);
  });

  it("sin ADMIN_PIN configurado nadie puede entrar (ni con PIN vacío)", () => {
    const p = nuevaPartida({ adminPin: "" });
    const r = p.aplicar({ tipo: "login", pin: "" }, ANONIMO);
    expect(r.ok ? null : r.error.codigo).toBe("admin_no_configurado");
  });

  it("rechaza un PIN que no es string", () => {
    const p = nuevaPartida();
    const r = p.aplicar({ tipo: "login", pin: 1234 as unknown as string }, ANONIMO);
    expect(r.ok).toBe(false);
  });

  it("los tokens de admin nunca aparecen en ninguna vista ni evento", () => {
    const p = nuevaPartida();
    const r = login(p, "1234");
    if (!r.ok) throw new Error("login falló");
    const a = p.entrar("Ana");
    const todo = JSON.stringify([p.vistaAsistente(a), p.vistaStage(), p.vistaAdmin(), p.vistaRecap(), p.eventos]);
    expect(todo).not.toContain(r.token);
  });

  it("igualesTiempoConstante compara contenido y longitud", () => {
    expect(igualesTiempoConstante("1234", "1234")).toBe(true);
    expect(igualesTiempoConstante("1234", "1235")).toBe(false);
    expect(igualesTiempoConstante("1234", "12345")).toBe(false);
    expect(igualesTiempoConstante("", "1")).toBe(false);
  });
});

describe("comandos de admin sin token válido", () => {
  const comandos: Comando[] = [
    { tipo: "expulsar", personaId: "id1" },
    { tipo: "fusionar", duplicadoId: "id1", originalId: "id2" },
    { tipo: "fijarDuracion", seg: 60 },
    { tipo: "reset" },
  ];

  it.each(comandos)("$tipo → error no_admin para anónimos y asistentes", (cmd) => {
    const p = nuevaPartida();
    const a = p.entrar("Ana");
    p.entrar("Beto");
    const antes = p.vistaAdmin();
    for (const actor of [ANONIMO, asistente(a)]) {
      const r = p.aplicar(cmd, actor);
      expect(r.ok ? null : r.error.codigo).toBe("no_admin");
    }
    expect(p.vistaAdmin()).toEqual(antes);
  });

  it("un token de admin inventado resuelve a anónimo y el comando falla", () => {
    const p = nuevaPartida();
    const actor = resolverActor(p.estado, "admin", "token-inventado");
    const r = p.aplicar({ tipo: "reset" }, actor);
    expect(r.ok ? null : r.error.codigo).toBe("no_admin");
  });
});

describe("expulsar", () => {
  it("borra a la persona y sus sesiones: su vista queda sin `yo` y puede volver a entrar", () => {
    const p = nuevaPartida();
    const ana = entrarConToken(p, "Ana");
    const beto = p.entrar("Beto");
    p.ok({ tipo: "expulsar", personaId: ana.id }, ADMIN);

    expect(resolverActor(p.estado, "asistente", ana.token)).toEqual(ANONIMO);
    expect(p.vistaAsistente(ana.id).yo).toBeNull();
    expect(p.vistaAdmin().personas.map((x) => x.id)).toEqual([beto]);
    expect(p.vistaStage().personas.registradas).toBe(1);

    // Puede volver a entrar (incluso con el mismo nombre).
    const otra = p.ok({ tipo: "entrar", nombre: "Ana" }, resolverActor(p.estado, "asistente", ana.token));
    expect((otra.respuesta as RespuestaEntrar).personaId).not.toBe(ana.id);
  });

  it("borra su membresía de equipo y sus inversiones", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    const beto = p.entrar("Beto");
    const caro = p.entrar("Caro");
    const eqA = crearEquipo(p, ana, "A").equipoId;
    const eqB = crearEquipo(p, beto, "B").equipoId;
    const eqC = crearEquipo(p, caro, "C").equipoId;
    abrirRonda(p, eqC);
    p.ok({ tipo: "invertir", monto: 500_000 }, asistente(ana));
    p.ok({ tipo: "invertir", monto: 300_000 }, asistente(beto));
    expect(p.vistaAdmin().ronda?.invirtieron).toBe(2);

    p.ok({ tipo: "expulsar", personaId: ana }, ADMIN);

    expect(p.vistaAdmin().ronda?.invirtieron).toBe(1);
    expect(p.vistaAsistente(beto).ronda?.miMonto).toBe(300_000);
    expect(p.vistaAdmin().personas.filter((x) => x.equipoId === eqA)).toEqual([]);
    expect(p.vistaAdmin().personas.find((x) => x.id === beto)?.equipoId).toBe(eqB);
    p.ok({ tipo: "cerrarRonda" }, ADMIN);
    expect(p.vistaStage().ultimaRonda?.inversores).toBe(1);
  });

  it("rechaza una persona inexistente", () => {
    const p = nuevaPartida();
    const r = p.aplicar({ tipo: "expulsar", personaId: "nadie" }, ADMIN);
    expect(r.ok ? null : r.error.codigo).toBe("persona_inexistente");
  });
});

describe("fusionar", () => {
  it("las sesiones del duplicado pasan al original y el duplicado desaparece", () => {
    const p = nuevaPartida();
    const original = entrarConToken(p, "Ana");
    const duplicado = entrarConToken(p, "Ana P");
    p.ok({ tipo: "fusionar", duplicadoId: duplicado.id, originalId: original.id }, ADMIN);

    expect(resolverActor(p.estado, "asistente", duplicado.token)).toEqual(asistente(original.id));
    expect(resolverActor(p.estado, "asistente", original.token)).toEqual(asistente(original.id));
    expect(p.vistaAsistente(duplicado.id).yo).toBeNull();
    expect(p.vistaAdmin().personas.map((x) => x.id)).toEqual([original.id]);
  });

  it("borra las inversiones del duplicado; el original conserva las suyas, su equipo y su Golden", () => {
    const p = nuevaPartida();
    const original = p.entrar("Ana");
    const duplicado = p.entrar("Ana P");
    const beto = p.entrar("Beto");
    const eqA = crearEquipo(p, original, "A").equipoId;
    const eqC = crearEquipo(p, duplicado, "C").equipoId;
    const eqB = crearEquipo(p, beto, "B").equipoId;
    abrirRonda(p, eqB);
    p.ok({ tipo: "invertir", monto: 500_000 }, asistente(original));
    p.ok({ tipo: "invertir", monto: 900_000 }, asistente(duplicado));
    expect(p.vistaAdmin().ronda?.invirtieron).toBe(2);
    // Golden Ticket forzado: su comando es del ticket 07.
    p.estado.personas[original].goldenEquipoId = eqB;

    p.ok({ tipo: "fusionar", duplicadoId: duplicado, originalId: original }, ADMIN);

    expect(p.vistaAdmin().ronda?.invirtieron).toBe(1);
    expect(p.vistaAsistente(original).ronda?.miMonto).toBe(500_000);
    expect(p.vistaAsistente(original).miEquipo?.id).toBe(eqA);
    expect(p.estado.personas[original].goldenEquipoId).toBe(eqB);
    expect(p.vistaAdmin().personas.some((x) => x.equipoId === eqC)).toBe(false);
  });

  it("rechaza fusionar consigo misma o con inexistentes", () => {
    const p = nuevaPartida();
    const a = p.entrar("Ana");
    const r1 = p.aplicar({ tipo: "fusionar", duplicadoId: a, originalId: a }, ADMIN);
    expect(r1.ok ? null : r1.error.codigo).toBe("fusion_invalida");
    const r2 = p.aplicar({ tipo: "fusionar", duplicadoId: "x", originalId: a }, ADMIN);
    expect(r2.ok ? null : r2.error.codigo).toBe("persona_inexistente");
  });
});

describe("fijarDuracion", () => {
  it("acepta enteros de 10 a 180 s y se ve en la vista admin", () => {
    const p = nuevaPartida();
    expect(p.vistaAdmin().config.duracionRondaSeg).toBe(30);
    p.ok({ tipo: "fijarDuracion", seg: 10 }, ADMIN);
    expect(p.vistaAdmin().config.duracionRondaSeg).toBe(10);
    p.ok({ tipo: "fijarDuracion", seg: 180 }, ADMIN);
    expect(p.vistaAdmin().config.duracionRondaSeg).toBe(180);
  });

  it("rechaza valores fuera de rango o no enteros", () => {
    const p = nuevaPartida();
    for (const seg of [9, 181, 0, -5, 30.5, Number.NaN, "60" as unknown as number]) {
      const r = p.aplicar({ tipo: "fijarDuracion", seg }, ADMIN);
      expect(r.ok ? null : r.error.codigo).toBe("duracion_invalida");
    }
    expect(p.vistaAdmin().config.duracionRondaSeg).toBe(30);
  });
});

describe("reset", () => {
  it("vuelve al lobby sin datos de juego y conserva la configuración y la sesión de admin", () => {
    const p = nuevaPartida();
    const r = login(p, "1234");
    if (!r.ok) throw new Error("login falló");
    const ana = entrarConToken(p, "Ana");
    const beto = p.entrar("Beto");
    crearEquipo(p, ana.id, "A");
    abrirRonda(p, crearEquipo(p, beto, "B").equipoId);
    p.ok({ tipo: "invertir", monto: 500_000 }, asistente(ana.id));
    // Forzado: reacciones (05), revelado (08) y recap (10) aún no tienen comandos.
    p.estado.recapPublicado = true;
    p.estado.pasoRevelado = 3;
    p.estado.reacciones.eqA = { "🔥": 10 };
    p.ok({ tipo: "fijarDuracion", seg: 45 }, ADMIN);

    p.ok({ tipo: "reset" }, resolverActor(p.estado, "admin", r.token));

    // Resincroniza a todos: los asistentes quedan sin sesión (ven "Sesión cerrada")…
    expect(resolverActor(p.estado, "asistente", ana.token)).toEqual(ANONIMO);
    expect(p.vistaAsistente(ana.id).yo).toBeNull();
    expect(p.vistaAsistente(beto).yo).toBeNull();
    // …el stage vuelve al lobby vacío…
    expect(p.vistaStage()).toEqual(nuevaPartida().vistaStage());
    expect(p.vistaStage().fase).toBe("lobby");
    // …y el admin sigue siendo admin, con la config conservada y sin datos de juego.
    expect(resolverActor(p.estado, "admin", r.token)).toEqual(ADMIN);
    const admin = p.vistaAdmin();
    expect(admin.personas).toEqual([]);
    expect(admin.fase).toBe("lobby");
    expect(admin.config.duracionRondaSeg).toBe(45);
    expect(admin.ronda).toBeNull();
    expect(admin.ultimaRonda).toBeNull();
    expect(p.estado.inversiones).toEqual({});
    expect(p.estado.recapPublicado).toBe(false);
    expect(p.vistaRecap()).toEqual(nuevaPartida().vistaRecap());
  });

  it("avisa al stage y al admin para que descarten su estado efímero", () => {
    const p = nuevaPartida();
    p.ok({ tipo: "reset" }, ADMIN);
    expect(p.eventos).toEqual([
      { audiencia: { tipo: "stage" }, payload: { tipo: "eventoReseteado" } },
      { audiencia: { tipo: "admin" }, payload: { tipo: "eventoReseteado" } },
    ]);
  });

  it("tras el reset se puede volver a entrar con el mismo nombre", () => {
    const p = nuevaPartida();
    p.entrar("Ana");
    p.ok({ tipo: "reset" }, ADMIN);
    expect(p.aplicar({ tipo: "entrar", nombre: "Ana" }, ANONIMO).ok).toBe(true);
  });
});
