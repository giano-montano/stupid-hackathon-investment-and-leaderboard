import { describe, expect, it } from "vitest";
import type { Comando, RespuestaEquipo } from "../../../protocolo";
import { comandoAlarma, proximaAlarma } from "../../alarma";
import { ADMIN, SISTEMA, asistente, nuevaPartida, type Partida } from "../../pruebas";
import { montoEfectivo } from "./reglas";

function crear(p: Partida, id: string, nombre: string, proyecto?: string): RespuestaEquipo {
  return p.ok({ tipo: "crearEquipo", nombre, proyecto }, asistente(id)).respuesta as RespuestaEquipo;
}

function codigoError(r: ReturnType<Partida["aplicar"]>): string | null {
  return r.ok ? null : r.error.codigo;
}

const invertir = (monto: number): Comando => ({ tipo: "invertir", monto });

/**
 * 3 equipos: A (Ana, Alex), B (Beto), C (Caro). Orden A, B, C.
 * Sinequipo no tiene equipo. Todos conectados.
 */
function escenario() {
  const p = nuevaPartida();
  const ana = p.entrar("Ana");
  const alex = p.entrar("Alex");
  const beto = p.entrar("Beto");
  const caro = p.entrar("Caro");
  const sinEquipo = p.entrar("Solo");
  const a = crear(p, ana, "A", "Proyecto A");
  p.ok({ tipo: "unirseEquipo", codigo: a.codigo }, asistente(alex));
  const b = crear(p, beto, "B");
  const c = crear(p, caro, "C");
  return { p, ana, alex, beto, caro, sinEquipo, a: a.equipoId, b: b.equipoId, c: c.equipoId };
}

/** Escenario con el pitch de A iniciado y su ronda abierta. */
function conRondaDeA() {
  const s = escenario();
  s.p.ok({ tipo: "iniciarPitch", equipoId: s.a }, ADMIN);
  s.p.ok({ tipo: "abrirInversion" }, ADMIN);
  return s;
}

describe("comandos de admin de la ronda exigen token de admin", () => {
  it("un asistente no puede ejecutarlos", () => {
    const { p, beto } = conRondaDeA();
    for (const tipo of ["abrirInversion", "extender", "cerrarRonda"] as const) {
      expect(codigoError(p.aplicar({ tipo }, asistente(beto)))).toBe("no_admin");
    }
  });

  it("vencerRonda solo lo dispara el sistema", () => {
    const { p, beto } = conRondaDeA();
    p.avanzar(60_000);
    expect(codigoError(p.aplicar({ tipo: "vencerRonda" }, ADMIN))).toBe("solo_sistema");
    expect(codigoError(p.aplicar({ tipo: "vencerRonda" }, asistente(beto)))).toBe("solo_sistema");
    expect(p.vistaStage().ronda).not.toBeNull();
  });
});

describe("máquina de estados: pitcheando -> invirtiendo(deadline) -> cerrado", () => {
  it("abrirInversion usa la duración de la config y todos ven el deadline", () => {
    const { p, a, beto } = escenario();
    p.ok({ tipo: "fijarDuracion", seg: 45 }, ADMIN);
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    expect(p.vistaStage().ronda).toBeNull();
    p.ok({ tipo: "abrirInversion" }, ADMIN);

    const deadline = p.ahora + 45_000;
    expect(p.vistaStage().ronda).toEqual({ equipoId: a, nombre: "A", deadline, inversores: 0 });
    expect(p.vistaStage().pitchActual?.estado).toBe("invirtiendo");
    expect(p.vistaAsistente(beto).ronda).toMatchObject({ equipoId: a, deadline, motivo: null, miMonto: null });
    expect(p.vistaAdmin().ronda).toMatchObject({ equipoId: a, deadline });
    expect(p.vistaAdmin().equipos.find((e) => e.id === a)?.estado).toBe("invirtiendo");
    const ev = p.eventos.filter((e) => e.payload.tipo === "rondaAbierta");
    expect(ev.map((e) => e.audiencia.tipo).sort()).toEqual(["asistentes", "stage"]);
  });

  it("abrirInversion requiere un equipo pitcheando y una sola ronda a la vez", () => {
    const { p, a } = escenario();
    expect(codigoError(p.aplicar({ tipo: "abrirInversion" }, ADMIN))).toBe("sin_pitch");
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    p.ok({ tipo: "abrirInversion" }, ADMIN);
    expect(codigoError(p.aplicar({ tipo: "abrirInversion" }, ADMIN))).toBe("ronda_abierta");
  });

  it("con la ronda abierta no se puede iniciar otro pitch, cancelar ni eliminar el equipo", () => {
    const { p, a, b } = conRondaDeA();
    expect(codigoError(p.aplicar({ tipo: "iniciarPitch", equipoId: b }, ADMIN))).toBe("pitch_en_curso");
    expect(codigoError(p.aplicar({ tipo: "cancelarPitch" }, ADMIN))).toBe("sin_pitch");
    expect(codigoError(p.aplicar({ tipo: "eliminarEquipo", equipoId: a }, ADMIN))).toBe("equipo_activo");
  });

  it("cerrarRonda (manual) cierra antes del timer y permite iniciar el siguiente pitch", () => {
    const { p, a, b } = conRondaDeA();
    p.avanzar(5_000);
    p.ok({ tipo: "cerrarRonda" }, ADMIN);
    expect(p.vistaStage().ronda).toBeNull();
    expect(p.vistaStage().pitchActual).toBeNull();
    expect(p.vistaAdmin().equipos.find((e) => e.id === a)?.estado).toBe("cerrado");
    expect(codigoError(p.aplicar({ tipo: "cerrarRonda" }, ADMIN))).toBe("sin_ronda");

    expect(p.vistaAdmin().siguienteEquipoId).toBe(b);
    expect(p.vistaStage().progresoPitches).toEqual({ numero: 2, total: 3, hayActivo: false });
    p.ok({ tipo: "iniciarPitch", equipoId: b }, ADMIN);
    expect(p.vistaStage().progresoPitches).toEqual({ numero: 2, total: 3, hayActivo: true });
    expect(codigoError(p.aplicar({ tipo: "iniciarPitch", equipoId: a }, ADMIN))).toBe("pitch_en_curso");
  });

  it("un equipo cerrado no vuelve a pitchear; al terminar todos, el contador no pasa del total", () => {
    const { p, a, b, c } = escenario();
    for (const id of [a, b, c]) {
      p.ok({ tipo: "iniciarPitch", equipoId: id }, ADMIN);
      p.ok({ tipo: "abrirInversion" }, ADMIN);
      p.ok({ tipo: "cerrarRonda" }, ADMIN);
    }
    expect(codigoError(p.aplicar({ tipo: "iniciarPitch", equipoId: a }, ADMIN))).toBe("ya_pitcheo");
    expect(p.vistaAdmin().siguienteEquipoId).toBeNull();
    expect(p.vistaStage().siguientePitch).toBeNull();
    const { numero, total } = p.vistaStage().progresoPitches;
    expect(Math.min(numero, total)).toBe(3);
  });
});

describe("timer y alarma", () => {
  it("la alarma apunta al deadline de la ronda abierta y dispara vencerRonda", () => {
    const { p } = escenario();
    expect(proximaAlarma(p.estado)).toBeNull();
    expect(comandoAlarma(p.estado)).toBeNull();
    const a = p.vistaAdmin().equipos[0].id;
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    expect(proximaAlarma(p.estado)).toBeNull();
    p.ok({ tipo: "abrirInversion" }, ADMIN);
    expect(proximaAlarma(p.estado)).toBe(p.ahora + 30_000);
    expect(comandoAlarma(p.estado)).toEqual({ tipo: "vencerRonda" });
  });

  it("vencerRonda cierra al llegar el deadline", () => {
    const { p, a } = conRondaDeA();
    p.avanzar(30_000);
    p.ok({ tipo: "vencerRonda" }, SISTEMA);
    expect(p.vistaStage().ronda).toBeNull();
    expect(p.vistaAdmin().equipos.find((e) => e.id === a)?.estado).toBe("cerrado");
    expect(proximaAlarma(p.estado)).toBeNull();
    expect(comandoAlarma(p.estado)).toBeNull();
  });

  it("vencerRonda antes del deadline (alarma adelantada) no cierra nada", () => {
    const { p } = conRondaDeA();
    p.avanzar(29_000);
    p.ok({ tipo: "vencerRonda" }, SISTEMA);
    expect(p.vistaStage().ronda).not.toBeNull();
    expect(proximaAlarma(p.estado)).toBe(p.ahora + 1_000);
  });

  it("vencerRonda sin ronda abierta es un no-op", () => {
    const { p } = escenario();
    expect(p.aplicar({ tipo: "vencerRonda" }, SISTEMA).ok).toBe(true);
    expect(p.eventos.some((e) => e.payload.tipo === "rondaCerrada")).toBe(false);
  });

  it("extender suma 15 s al deadline y mueve la alarma", () => {
    const { p, beto } = conRondaDeA();
    const antes = p.vistaStage().ronda!.deadline;
    p.avanzar(20_000);
    p.ok({ tipo: "extender" }, ADMIN);
    expect(p.vistaStage().ronda!.deadline).toBe(antes + 15_000);
    expect(p.vistaAsistente(beto).ronda!.deadline).toBe(antes + 15_000);
    expect(proximaAlarma(p.estado)).toBe(antes + 15_000);
    // Pasado el deadline original, todavía se puede invertir…
    p.avanzar(15_000);
    p.ok(invertir(100), asistente(beto));
    // …y la alarma en el deadline original no cierra.
    p.ok({ tipo: "vencerRonda" }, SISTEMA);
    expect(p.vistaStage().ronda).not.toBeNull();
    const ev = p.eventos.filter((e) => e.payload.tipo === "rondaExtendida");
    expect(ev.map((e) => e.audiencia.tipo).sort()).toEqual(["asistentes", "stage"]);
  });

  it("extender sin ronda o con la ronda ya vencida -> error", () => {
    const { p } = escenario();
    expect(codigoError(p.aplicar({ tipo: "extender" }, ADMIN))).toBe("sin_ronda");
    const { p: q } = conRondaDeA();
    q.avanzar(30_001);
    expect(codigoError(q.aplicar({ tipo: "extender" }, ADMIN))).toBe("ronda_vencida");
  });
});

describe("invertir", () => {
  it("registra el monto y el asistente ve lo que el servidor registró", () => {
    const { p, beto } = conRondaDeA();
    const r = p.ok(invertir(250_000), asistente(beto));
    expect(r.respuesta).toEqual({ monto: 250_000 });
    expect(p.vistaAsistente(beto).ronda?.miMonto).toBe(250_000);
  });

  it("cuenta la última inversión", () => {
    const { p, beto } = conRondaDeA();
    p.ok(invertir(1_000_000), asistente(beto));
    p.ok(invertir(10), asistente(beto));
    expect(p.vistaAsistente(beto).ronda?.miMonto).toBe(10);
    expect(p.vistaAdmin().ronda?.invirtieron).toBe(1);
    p.ok(invertir(0), asistente(beto));
    expect(p.vistaAsistente(beto).ronda?.miMonto).toBe(0);
    expect(p.vistaAdmin().ronda?.invirtieron).toBe(0);
  });

  it("acepta los extremos 0 y 1,000,000", () => {
    const { p, beto, caro } = conRondaDeA();
    p.ok(invertir(0), asistente(beto));
    p.ok(invertir(1_000_000), asistente(caro));
  });

  it("monto fuera de rango o no entero -> error", () => {
    const { p, beto } = conRondaDeA();
    for (const monto of [-1, 1_000_001, 10.5, Number.NaN, Infinity, "100" as unknown as number, null as unknown as number]) {
      expect(codigoError(p.aplicar(invertir(monto), asistente(beto)))).toBe("monto_invalido");
    }
    expect(p.vistaAsistente(beto).ronda?.miMonto).toBeNull();
  });

  it("en su propio equipo -> error; la vista lo explica", () => {
    const { p, ana, alex } = conRondaDeA();
    expect(codigoError(p.aplicar(invertir(100), asistente(ana)))).toBe("propio_equipo");
    expect(codigoError(p.aplicar(invertir(100), asistente(alex)))).toBe("propio_equipo");
    expect(p.vistaAsistente(ana).ronda?.motivo).toBe("propio_equipo");
  });

  it("sin equipo -> error; al unirse a otro equipo durante la ronda ya puede", () => {
    const { p, sinEquipo, beto } = conRondaDeA();
    expect(codigoError(p.aplicar(invertir(100), asistente(sinEquipo)))).toBe("sin_equipo");
    expect(p.vistaAsistente(sinEquipo).ronda?.motivo).toBe("sin_equipo");
    const codigoB = p.vistaAsistente(beto).miEquipo!.codigo;
    p.ok({ tipo: "unirseEquipo", codigo: codigoB }, asistente(sinEquipo));
    expect(p.vistaAsistente(sinEquipo).ronda?.motivo).toBeNull();
    p.ok(invertir(100), asistente(sinEquipo));
  });

  it("sin sesión -> error", () => {
    const { p } = conRondaDeA();
    expect(codigoError(p.aplicar(invertir(100), { tipo: "anonimo" }))).toBe("sin_sesion");
    expect(codigoError(p.aplicar(invertir(100), ADMIN))).toBe("sin_sesion");
  });

  it("sin ronda abierta -> error (antes de abrir, durante el pitch y después de cerrar)", () => {
    const { p, a, beto } = escenario();
    expect(codigoError(p.aplicar(invertir(100), asistente(beto)))).toBe("sin_ronda");
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    expect(codigoError(p.aplicar(invertir(100), asistente(beto)))).toBe("sin_ronda");
    p.ok({ tipo: "abrirInversion" }, ADMIN);
    p.ok({ tipo: "cerrarRonda" }, ADMIN);
    expect(codigoError(p.aplicar(invertir(100), asistente(beto)))).toBe("sin_ronda");
  });

  it("después del deadline -> error aunque la alarma aún no haya sonado", () => {
    const { p, beto, caro } = conRondaDeA();
    p.avanzar(30_000);
    p.ok(invertir(5), asistente(caro)); // justo en el deadline aún vale
    p.avanzar(1);
    expect(codigoError(p.aplicar(invertir(100), asistente(beto)))).toBe("ronda_vencida");
    expect(p.vistaStage().ronda).not.toBeNull(); // la alarma no ha sonado
    p.ok({ tipo: "vencerRonda" }, SISTEMA);
    expect(p.vistaAsistente(beto).ultimaRonda).toMatchObject({ inversores: 1, miMonto: null });
  });

  it("las inversiones de una ronda no cuentan en la siguiente (clave persona+equipo)", () => {
    const { p, beto, caro, b } = conRondaDeA();
    p.ok(invertir(300), asistente(caro));
    p.ok({ tipo: "cerrarRonda" }, ADMIN);
    p.ok({ tipo: "iniciarPitch", equipoId: b }, ADMIN);
    p.ok({ tipo: "abrirInversion" }, ADMIN);
    expect(p.vistaAsistente(caro).ronda?.miMonto).toBeNull();
    expect(p.vistaAsistente(beto).ronda?.motivo).toBe("propio_equipo");
    expect(p.vistaAdmin().ronda?.invirtieron).toBe(0);
  });
});

describe('"X/Y invirtieron" (solo admin)', () => {
  it("X = monto > 0; Y = conectados con equipo que no son del equipo de la ronda", () => {
    const { p, beto, caro, sinEquipo } = conRondaDeA();
    // Conectados: Ana, Alex (A), Beto (B), Caro (C), Solo (sin equipo) -> Y = 2 (Beto, Caro).
    expect(p.vistaAdmin().ronda).toMatchObject({ invirtieron: 0, elegibles: 2 });
    p.ok(invertir(1), asistente(beto));
    expect(p.vistaAdmin().ronda).toMatchObject({ invirtieron: 1, elegibles: 2 });
    p.ok(invertir(0), asistente(caro));
    expect(p.vistaAdmin().ronda).toMatchObject({ invirtieron: 1, elegibles: 2 });
    // Desconectarse baja Y (X se mantiene: la inversión cuenta).
    p.conectados.delete(beto);
    expect(p.vistaAdmin().ronda).toMatchObject({ invirtieron: 1, elegibles: 1 });
    // Un asistente sin equipo que se une a otro equipo suma a Y.
    p.ok({ tipo: "unirseEquipo", codigo: p.vistaAsistente(caro).miEquipo!.codigo }, asistente(sinEquipo));
    expect(p.vistaAdmin().ronda).toMatchObject({ invirtieron: 1, elegibles: 2 });
    expect(p.vistaAdmin().ronda).not.toHaveProperty("total");
  });
});

describe("teaser de cierre", () => {
  it("cuenta inversores con monto > 0, Golden en 0, sin montos; para asistentes, stage y admin", () => {
    const { p, a, beto, caro, sinEquipo, ana } = conRondaDeA();
    p.ok(invertir(400_000), asistente(beto));
    p.ok(invertir(0), asistente(caro));
    p.ok({ tipo: "cerrarRonda" }, ADMIN);

    const teaser = { equipoId: a, nombre: "A", proyecto: "Proyecto A", inversores: 1, goldenTickets: 0 };
    const ev = p.eventos.filter((e) => e.payload.tipo === "rondaCerrada");
    expect(ev.map((e) => e.audiencia.tipo).sort()).toEqual(["admin", "asistentes", "stage"]);
    for (const e of ev) expect(e.payload).toEqual({ tipo: "rondaCerrada", ...teaser });

    expect(p.vistaStage().ultimaRonda).toEqual(teaser);
    expect(p.vistaAdmin().ultimaRonda).toEqual(teaser);
    expect(p.vistaAsistente(beto).ultimaRonda).toEqual({ ...teaser, miMonto: 400_000 });
    expect(p.vistaAsistente(caro).ultimaRonda).toEqual({ ...teaser, miMonto: 0 });
    expect(p.vistaAsistente(sinEquipo).ultimaRonda).toEqual({ ...teaser, miMonto: null });
    expect(p.vistaAsistente(ana).ultimaRonda).toEqual({ ...teaser, miMonto: null });
  });

  it("el teaser se actualiza con la siguiente ronda cerrada", () => {
    const { p, b, caro } = conRondaDeA();
    p.ok({ tipo: "cerrarRonda" }, ADMIN);
    p.ok({ tipo: "iniciarPitch", equipoId: b }, ADMIN);
    expect(p.vistaStage().ultimaRonda?.nombre).toBe("A");
    p.ok({ tipo: "abrirInversion" }, ADMIN);
    p.ok(invertir(7), asistente(caro));
    p.avanzar(30_000);
    p.ok({ tipo: "vencerRonda" }, SISTEMA);
    expect(p.vistaStage().ultimaRonda).toMatchObject({ equipoId: b, inversores: 1 });
  });
});

describe("expulsar, fusionar y eliminar equipo borran inversiones", () => {
  it("expulsar elimina las inversiones de la persona (baja X y el teaser)", () => {
    const { p, beto, caro } = conRondaDeA();
    p.ok(invertir(100), asistente(beto));
    p.ok(invertir(200), asistente(caro));
    expect(p.vistaAdmin().ronda?.invirtieron).toBe(2);
    p.ok({ tipo: "expulsar", personaId: beto }, ADMIN);
    expect(p.vistaAdmin().ronda?.invirtieron).toBe(1);
    p.ok({ tipo: "cerrarRonda" }, ADMIN);
    expect(p.vistaStage().ultimaRonda?.inversores).toBe(1);
  });

  it("fusionar borra las inversiones del duplicado; el original conserva las suyas", () => {
    const { p, a, beto, caro } = escenario();
    const dup = p.entrar("Beto P");
    p.ok({ tipo: "unirseEquipo", codigo: p.vistaAsistente(caro).miEquipo!.codigo }, asistente(dup));
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    p.ok({ tipo: "abrirInversion" }, ADMIN);
    p.ok(invertir(100), asistente(beto));
    p.ok(invertir(900), asistente(dup));
    expect(p.vistaAdmin().ronda?.invirtieron).toBe(2);

    p.ok({ tipo: "fusionar", duplicadoId: dup, originalId: beto }, ADMIN);
    expect(p.vistaAdmin().ronda?.invirtieron).toBe(1);
    expect(p.vistaAsistente(beto).ronda?.miMonto).toBe(100);
    expect(p.vistaAsistente(dup).ronda?.miMonto).toBeNull();
  });

  it("mover (admin) conserva las inversiones ya hechas", () => {
    const { p, beto, c } = conRondaDeA();
    p.ok(invertir(100), asistente(beto));
    p.ok({ tipo: "mover", personaId: beto, equipoId: c }, ADMIN);
    expect(p.vistaAsistente(beto).ronda?.miMonto).toBe(100);
    expect(p.vistaAdmin().ronda?.invirtieron).toBe(1);
  });

  it("eliminar un equipo cerrado borra su ronda y su teaser", () => {
    const { p, a, caro } = conRondaDeA();
    p.ok(invertir(100), asistente(caro));
    p.ok({ tipo: "cerrarRonda" }, ADMIN);
    p.ok({ tipo: "eliminarEquipo", equipoId: a }, ADMIN);
    expect(p.vistaStage().ultimaRonda).toBeNull();
    expect(p.vistaAsistente(caro).ultimaRonda).toBeNull();
  });

  it("reset borra rondas e inversiones", () => {
    const { p, caro } = conRondaDeA();
    p.ok(invertir(100), asistente(caro));
    p.ok({ tipo: "reset" }, ADMIN);
    expect(p.vistaStage().ronda).toBeNull();
    expect(p.vistaStage().ultimaRonda).toBeNull();
    expect(proximaAlarma(p.estado)).toBeNull();
  });
});

describe("monto efectivo", () => {
  it("es el monto, ×2 con Golden Ticket", () => {
    expect(montoEfectivo({ personaId: "p", equipoId: "e", monto: 300, golden: false })).toBe(300);
    expect(montoEfectivo({ personaId: "p", equipoId: "e", monto: 300, golden: true })).toBe(600);
  });
});

describe("no-spoiler", () => {
  it("ninguna proyección ni evento para asistentes/stage/overlay contiene montos ajenos; el asistente ve el suyo", () => {
    const { p, a, b, ana, alex, beto, caro, sinEquipo } = escenario();
    const montos: Record<string, number> = { [beto]: 123_457, [caro]: 765_431 };
    const montosB: Record<string, number> = { [ana]: 314_159, [caro]: 271_828 };
    const todos = [...Object.values(montos), ...Object.values(montosB)];

    const publicas: unknown[] = [];
    const porAsistente = new Map<string, unknown[]>();
    const capturar = () => {
      publicas.push(p.vistaStage());
      for (const id of [ana, alex, beto, caro, sinEquipo]) {
        porAsistente.set(id, [...(porAsistente.get(id) ?? []), p.vistaAsistente(id)]);
      }
    };

    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    p.ok({ tipo: "abrirInversion" }, ADMIN);
    capturar();
    for (const [id, m] of Object.entries(montos)) p.ok(invertir(m), asistente(id));
    capturar();
    p.ok({ tipo: "extender" }, ADMIN);
    p.avanzar(45_000);
    p.ok({ tipo: "vencerRonda" }, SISTEMA);
    capturar();
    p.ok({ tipo: "iniciarPitch", equipoId: b }, ADMIN);
    p.ok({ tipo: "abrirInversion" }, ADMIN);
    for (const [id, m] of Object.entries(montosB)) p.ok(invertir(m), asistente(id));
    capturar();
    p.ok({ tipo: "cerrarRonda" }, ADMIN);
    capturar();

    // Eventos para stage/overlay y asistentes (incluye los dirigidos a un asistente puntual).
    const eventosPublicos = p.eventos.filter((e) => e.audiencia.tipo !== "admin");
    const stage = JSON.stringify([publicas, eventosPublicos]);
    for (const m of todos) expect(stage).not.toContain(String(m));
    expect(stage).not.toMatch(/monto/i);
    // Ni totales por equipo (sumas) ni montos con formato.
    for (const s of [123_457 + 765_431, 314_159 + 271_828]) expect(stage).not.toContain(String(s));
    expect(stage).not.toMatch(/\d{1,3},\d{3}/);

    // Cada asistente ve solo sus propios montos.
    const propios: Record<string, number[]> = {
      [ana]: [montosB[ana]],
      [beto]: [montos[beto]],
      [caro]: [montos[caro], montosB[caro]],
      [alex]: [],
      [sinEquipo]: [],
    };
    for (const [id, vistas] of porAsistente) {
      const json = JSON.stringify(vistas);
      for (const m of todos) {
        if (propios[id].includes(m)) expect(json).toContain(String(m));
        else expect(json).not.toContain(String(m));
      }
    }

    // El admin tampoco recibe montos (ni el organizador debe ver spoilers antes del revelado).
    const admin = JSON.stringify([p.vistaAdmin(), p.eventos.filter((e) => e.audiencia.tipo === "admin")]);
    for (const m of todos) expect(admin).not.toContain(String(m));
  });
});
