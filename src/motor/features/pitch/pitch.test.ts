import { describe, expect, it } from "vitest";
import type { Comando, RespuestaEquipo } from "../../../protocolo";
import { ADMIN, asistente, nuevaPartida, type Partida } from "../../pruebas";

function crear(p: Partida, id: string, nombre: string, proyecto?: string): RespuestaEquipo {
  return p.ok({ tipo: "crearEquipo", nombre, proyecto }, asistente(id)).respuesta as RespuestaEquipo;
}

function codigoError(r: ReturnType<Partida["aplicar"]>): string | null {
  return r.ok ? null : r.error.codigo;
}

/** Partida con 3 equipos (A, B, C) de un miembro cada uno (+ Beto2 en A). */
function conEquipos() {
  const p = nuevaPartida();
  const ana = p.entrar("Ana");
  const beto = p.entrar("Beto");
  const caro = p.entrar("Caro");
  const a = crear(p, ana, "A", "Proyecto A");
  const b = crear(p, beto, "B");
  const c = crear(p, caro, "C");
  return { p, ana, beto, caro, a: a.equipoId, b: b.equipoId, c: c.equipoId, codigoA: a.codigo };
}

const ordenStage = (p: Partida) => p.vistaStage().equipos.map((e) => e.nombre);

describe("comandos de admin de pitch exigen token de admin", () => {
  it("un asistente no puede ejecutarlos", () => {
    const { p, ana, a } = conEquipos();
    const cmds: Comando[] = [
      { tipo: "ordenar", equipoIds: [a] },
      { tipo: "ordenAleatorio" },
      { tipo: "iniciarPitch", equipoId: a },
      { tipo: "cancelarPitch" },
      { tipo: "mover", personaId: ana, equipoId: null },
      { tipo: "eliminarEquipo", equipoId: a },
    ];
    for (const cmd of cmds) expect(codigoError(p.aplicar(cmd, asistente(ana)))).toBe("no_admin");
  });
});

describe("orden de pitches", () => {
  it("ordenar fija el orden; los equipos omitidos quedan al final", () => {
    const { p, a, b, c } = conEquipos();
    p.ok({ tipo: "ordenar", equipoIds: [c, a, b] }, ADMIN);
    expect(ordenStage(p)).toEqual(["C", "A", "B"]);
    p.ok({ tipo: "ordenar", equipoIds: [b] }, ADMIN);
    expect(ordenStage(p)).toEqual(["B", "C", "A"]);
    expect(p.vistaAdmin().equipos.map((e) => e.orden)).toEqual([0, 1, 2]);
  });

  it("ordenar valida la lista", () => {
    const { p, a } = conEquipos();
    expect(codigoError(p.aplicar({ tipo: "ordenar", equipoIds: [a, a] }, ADMIN))).toBe("orden_invalido");
    expect(codigoError(p.aplicar({ tipo: "ordenar", equipoIds: "x" as unknown as string[] }, ADMIN))).toBe(
      "orden_invalido",
    );
    expect(codigoError(p.aplicar({ tipo: "ordenar", equipoIds: ["nope"] }, ADMIN))).toBe("equipo_inexistente");
  });

  it("ordenAleatorio permuta los equipos y no mueve a los que ya pitchearon", () => {
    const p = nuevaPartida();
    const nombres: string[] = [];
    for (let i = 0; i < 8; i++) {
      const id = p.entrar(`P${i}`);
      crear(p, id, `E${i}`);
      nombres.push(`E${i}`);
    }
    const primero = p.vistaAdmin().equipos[0].id;
    p.ok({ tipo: "iniciarPitch", equipoId: primero }, ADMIN);
    let distinto = false;
    for (let k = 0; k < 5; k++) {
      p.ok({ tipo: "ordenAleatorio" }, ADMIN);
      const orden = ordenStage(p);
      expect([...orden].sort()).toEqual([...nombres].sort());
      expect(orden[0]).toBe("E0"); // el que ya pitcheó queda primero
      if (orden.join() !== nombres.join()) distinto = true;
    }
    expect(distinto).toBe(true);
  });

  it("el siguiente equipo es el primer pendiente en el orden", () => {
    const { p, a, b, c } = conEquipos();
    p.ok({ tipo: "ordenar", equipoIds: [b, c, a] }, ADMIN);
    expect(p.vistaAdmin().siguienteEquipoId).toBe(b);
    expect(p.vistaStage().siguientePitch).toEqual({ id: b, nombre: "B", proyecto: "" });
  });
});

describe("iniciarPitch", () => {
  it("lobby -> pitches; el equipo pasa a pitcheando y todos lo ven", () => {
    const { p, ana, beto, caro, a } = conEquipos();
    expect(p.vistaStage().fase).toBe("lobby");
    expect(p.vistaAsistente(ana).pitchActual).toBeNull();

    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);

    expect(p.vistaStage().fase).toBe("pitches");
    const esperado = {
      id: a,
      nombre: "A",
      proyecto: "Proyecto A",
      estado: "pitcheando",
      miembros: [{ id: ana, nombre: "Ana" }],
    };
    expect(p.vistaStage().pitchActual).toEqual(esperado);
    expect(p.vistaStage().progresoPitches).toEqual({ numero: 1, total: 3, hayActivo: true });
    expect(p.vistaAsistente(beto).pitchActual).toEqual(esperado);
    expect(p.vistaAsistente(ana).esMiPitch).toBe(true);
    expect(p.vistaAsistente(beto).esMiPitch).toBe(false);
    expect(p.vistaAsistente(caro).esMiPitch).toBe(false);
    expect(p.vistaAdmin().pitchActualId).toBe(a);
    expect(p.vistaAdmin().equipos.find((e) => e.id === a)?.estado).toBe("pitcheando");
  });

  it("emite pitchIniciado para asistentes y stage", () => {
    const { p, a } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    const ev = p.eventos.filter((e) => e.payload.tipo === "pitchIniciado");
    expect(ev.map((e) => e.audiencia.tipo).sort()).toEqual(["asistentes", "stage"]);
    expect(ev[0].payload).toEqual({ tipo: "pitchIniciado", equipoId: a, nombre: "A", proyecto: "Proyecto A" });
  });

  it("solo un equipo activo a la vez", () => {
    const { p, a, b } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    expect(codigoError(p.aplicar({ tipo: "iniciarPitch", equipoId: b }, ADMIN))).toBe("pitch_en_curso");
    expect(codigoError(p.aplicar({ tipo: "iniciarPitch", equipoId: a }, ADMIN))).toBe("pitch_en_curso");
    // Con la ronda abierta (06) tampoco.
    p.ok({ tipo: "abrirInversion" }, ADMIN);
    expect(codigoError(p.aplicar({ tipo: "iniciarPitch", equipoId: b }, ADMIN))).toBe("pitch_en_curso");
    expect(p.vistaStage().pitchActual?.id).toBe(a);
  });

  it("un equipo que ya pitcheó no puede volver a pitchear; el siguiente sí", () => {
    const { p, a, b } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    p.ok({ tipo: "abrirInversion" }, ADMIN);
    p.ok({ tipo: "cerrarRonda" }, ADMIN);
    expect(codigoError(p.aplicar({ tipo: "iniciarPitch", equipoId: a }, ADMIN))).toBe("ya_pitcheo");
    expect(p.vistaAdmin().siguienteEquipoId).toBe(b);
    p.ok({ tipo: "iniciarPitch", equipoId: b }, ADMIN);
    expect(p.vistaStage().progresoPitches.numero).toBe(2);
  });

  it("equipo inexistente o fuera de fase -> error", () => {
    const { p, a } = conEquipos();
    expect(codigoError(p.aplicar({ tipo: "iniciarPitch", equipoId: "nope" }, ADMIN))).toBe("equipo_inexistente");
    p.estado.fase = "revelando";
    expect(codigoError(p.aplicar({ tipo: "iniciarPitch", equipoId: a }, ADMIN))).toBe("fase_invalida");
  });
});

describe("bloqueos desde el primer pitch", () => {
  it("salir, cambiarse o crear otro equipo por cuenta propia queda bloqueado", () => {
    const { p, ana, beto, a, codigoA } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    expect(p.vistaAsistente(beto).puedeCambiarEquipo).toBe(false);
    expect(codigoError(p.aplicar({ tipo: "salirEquipo" }, asistente(beto)))).toBe("cambio_bloqueado");
    expect(codigoError(p.aplicar({ tipo: "unirseEquipo", codigo: codigoA }, asistente(beto)))).toBe(
      "cambio_bloqueado",
    );
    expect(codigoError(p.aplicar({ tipo: "crearEquipo", nombre: "Z" }, asistente(ana)))).toBe("cambio_bloqueado");
  });

  it("alguien sin equipo todavía puede unirse durante los pitches", () => {
    const { p, a, codigoA } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    const tarde = p.entrar("Tardón");
    p.ok({ tipo: "unirseEquipo", codigo: codigoA }, asistente(tarde));
    expect(p.vistaAsistente(tarde).esMiPitch).toBe(true);
  });

  it("los miembros del equipo que pitchea ya no pueden editarlo; los demás sí; el admin siempre", () => {
    const { p, ana, beto, a } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    expect(p.vistaAsistente(ana).miEquipo?.editable).toBe(false);
    expect(codigoError(p.aplicar({ tipo: "editarEquipo", nombre: "X" }, asistente(ana)))).toBe("edicion_bloqueada");
    expect(p.aplicar({ tipo: "editarEquipo", nombre: "B2" }, asistente(beto)).ok).toBe(true);
    p.ok({ tipo: "editarEquipo", equipoId: a, nombre: "A corregido", proyecto: "P" }, ADMIN);
    expect(p.vistaStage().pitchActual).toMatchObject({ nombre: "A corregido", proyecto: "P" });
  });
});

describe("cancelarPitch", () => {
  it("devuelve el equipo a pendiente; si era el primero, vuelve al lobby", () => {
    const { p, beto, a } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    p.ok({ tipo: "cancelarPitch" }, ADMIN);
    expect(p.vistaStage().pitchActual).toBeNull();
    expect(p.vistaStage().fase).toBe("lobby");
    expect(p.vistaAsistente(beto).puedeCambiarEquipo).toBe(true);
    expect(p.vistaAdmin().siguienteEquipoId).toBe(a);
    expect(codigoError(p.aplicar({ tipo: "cancelarPitch" }, ADMIN))).toBe("sin_pitch");
  });

  it("si otro equipo ya pitcheó, la fase sigue en pitches", () => {
    const { p, a, b } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    p.ok({ tipo: "abrirInversion" }, ADMIN);
    p.ok({ tipo: "cerrarRonda" }, ADMIN);
    p.ok({ tipo: "iniciarPitch", equipoId: b }, ADMIN);
    p.ok({ tipo: "cancelarPitch" }, ADMIN);
    expect(p.vistaStage().fase).toBe("pitches");
  });
});

describe("mover (admin)", () => {
  it("mueve a una persona en cualquier fase y conserva sus inversiones", () => {
    const { p, ana, beto, a, b } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    p.ok({ tipo: "abrirInversion" }, ADMIN);
    // Inversión ya hecha: debe sobrevivir al movimiento.
    p.ok({ tipo: "invertir", monto: 500 }, asistente(beto));

    p.ok({ tipo: "mover", personaId: beto, equipoId: a }, ADMIN);
    expect(p.vistaAsistente(beto).miEquipo?.id).toBe(a);
    expect(p.vistaAsistente(beto).esMiPitch).toBe(true);
    expect(p.vistaStage().pitchActual?.miembros.map((m) => m.nombre)).toEqual(["Ana", "Beto"]);
    expect(p.vistaAsistente(beto).ronda?.miMonto).toBe(500);
    expect(p.vistaAdmin().ronda?.invirtieron).toBe(1);
    // El equipo B queda vacío pero no desaparece (lo elimina el admin si quiere).
    expect(p.vistaAdmin().equipos.find((e) => e.id === b)?.miembros).toEqual([]);

    p.ok({ tipo: "mover", personaId: ana, equipoId: null }, ADMIN);
    expect(p.vistaAsistente(ana).miEquipo).toBeNull();
  });

  it("valida persona y equipo", () => {
    const { p, ana } = conEquipos();
    expect(codigoError(p.aplicar({ tipo: "mover", personaId: "nope", equipoId: null }, ADMIN))).toBe(
      "persona_inexistente",
    );
    expect(codigoError(p.aplicar({ tipo: "mover", personaId: ana, equipoId: "nope" }, ADMIN))).toBe(
      "equipo_inexistente",
    );
  });
});

describe("eliminarEquipo (admin)", () => {
  it("borra el equipo del orden; sus miembros quedan sin equipo", () => {
    const { p, beto, a, b, c } = conEquipos();
    p.ok({ tipo: "eliminarEquipo", equipoId: b }, ADMIN);
    expect(ordenStage(p)).toEqual(["A", "C"]);
    expect(p.vistaAdmin().equipos.map((e) => [e.id, e.orden])).toEqual([
      [a, 0],
      [c, 1],
    ]);
    expect(p.vistaAsistente(beto).miEquipo).toBeNull();
    expect(codigoError(p.aplicar({ tipo: "eliminarEquipo", equipoId: b }, ADMIN))).toBe("equipo_inexistente");
  });

  it("no se puede eliminar el equipo que está pitcheando o invirtiendo", () => {
    const { p, a } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    expect(codigoError(p.aplicar({ tipo: "eliminarEquipo", equipoId: a }, ADMIN))).toBe("equipo_activo");
    p.ok({ tipo: "abrirInversion" }, ADMIN);
    expect(codigoError(p.aplicar({ tipo: "eliminarEquipo", equipoId: a }, ADMIN))).toBe("equipo_activo");
  });
});

describe("no-spoiler de las proyecciones de pitch", () => {
  it("ninguna vista pública ni evento contiene montos", () => {
    const { p, ana, beto, caro, a, b } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    p.ok({ tipo: "abrirInversion" }, ADMIN);
    p.ok({ tipo: "invertir", monto: 777_777 }, asistente(beto));
    p.ok({ tipo: "cerrarRonda" }, ADMIN);
    p.ok({ tipo: "iniciarPitch", equipoId: b }, ADMIN);
    const publico = JSON.stringify([p.vistaStage(), p.vistaAsistente(ana), p.vistaAsistente(caro), p.eventos]);
    expect(publico).not.toContain("777777");
    expect(JSON.stringify(p.vistaStage())).not.toMatch(/monto/i);
  });
});
