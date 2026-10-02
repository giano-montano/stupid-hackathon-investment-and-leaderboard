import { describe, expect, it } from "vitest";
import type { RespuestaEquipo } from "../../../protocolo";
import { ADMIN, ANONIMO, asistente, nuevaPartida, type Partida } from "../../pruebas";

function crear(p: Partida, id: string, nombre: string, proyecto?: string): RespuestaEquipo {
  return p.ok({ tipo: "crearEquipo", nombre, proyecto }, asistente(id)).respuesta as RespuestaEquipo;
}

function codigoError(r: ReturnType<Partida["aplicar"]>): string | null {
  return r.ok ? null : r.error.codigo;
}

describe("crearEquipo", () => {
  it("crea el equipo con código de 4 letras sin ambiguas y deja al creador dentro", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    const { codigo } = crear(p, ana, "  Los   Inútiles ", "App que no hace nada");
    expect(codigo).toMatch(/^[A-HJ-NP-Z]{4}$/);
    expect(p.vistaAsistente(ana).miEquipo).toEqual({
      id: expect.any(String),
      codigo,
      nombre: "Los Inútiles",
      proyecto: "App que no hace nada",
      editable: true,
      miembros: [{ id: ana, nombre: "Ana" }],
    });
  });

  it("tras el primer pitch nadie crea equipos, pero quien llega tarde se une a uno existente", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    const beto = p.entrar("Beto");
    const a = crear(p, ana, "A");
    const b = crear(p, beto, "B");
    p.ok({ tipo: "iniciarPitch", equipoId: a.equipoId }, ADMIN);
    const tarde = p.entrar("Tardón");
    expect(codigoError(p.aplicar({ tipo: "crearEquipo", nombre: "Nuevo" }, asistente(tarde)))).toBe("equipos_cerrados");
    p.ok({ tipo: "unirseEquipo", codigo: b.codigo }, asistente(tarde));
    expect(p.vistaAsistente(tarde).miEquipo?.id).toBe(b.equipoId);
  });

  it("el nombre del proyecto es opcional", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    crear(p, ana, "Equipo X");
    expect(p.vistaAsistente(ana).miEquipo?.proyecto).toBe("");
  });

  it("los códigos son únicos y nunca usan O, I ni dígitos", () => {
    const p = nuevaPartida();
    const codigos = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const id = p.entrar(`Persona ${i}`);
      const { codigo } = crear(p, id, `Equipo ${i}`);
      expect(codigo).toMatch(/^[A-Z]{4}$/);
      expect(codigo).not.toMatch(/[OI0-9]/);
      codigos.add(codigo);
    }
    expect(codigos.size).toBe(60);
  });

  it("valida el nombre del equipo y del proyecto", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    for (const nombre of ["", "   ", "x".repeat(33), 5 as unknown as string]) {
      expect(codigoError(p.aplicar({ tipo: "crearEquipo", nombre }, asistente(ana)))).toBe(
        "nombre_equipo_invalido",
      );
    }
    const r = p.aplicar({ tipo: "crearEquipo", nombre: "Ok", proyecto: "p".repeat(49) }, asistente(ana));
    expect(codigoError(r)).toBe("proyecto_invalido");
    expect(p.vistaAsistente(ana).miEquipo).toBeNull();
  });

  it("requiere haber entrado", () => {
    const p = nuevaPartida();
    expect(codigoError(p.aplicar({ tipo: "crearEquipo", nombre: "X" }, ANONIMO))).toBe("sin_sesion");
  });
});

describe("unirseEquipo", () => {
  it("se une por código (sin distinguir mayúsculas ni espacios) y todos ven a los miembros", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    const beto = p.entrar("Beto");
    const { codigo, equipoId } = crear(p, ana, "Los Inútiles");
    const r = p.ok({ tipo: "unirseEquipo", codigo: ` ${codigo.toLowerCase()} ` }, asistente(beto));
    expect(r.respuesta).toEqual({ equipoId, codigo });
    const miembros = [
      { id: ana, nombre: "Ana" },
      { id: beto, nombre: "Beto" },
    ];
    expect(p.vistaAsistente(ana).miEquipo?.miembros).toEqual(miembros);
    expect(p.vistaAsistente(beto).miEquipo?.codigo).toBe(codigo);
  });

  it("un código inválido o inexistente devuelve un error claro", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    for (const codigo of ["", "AB", "ABCDE", "AB1D", 42 as unknown as string]) {
      const r = p.aplicar({ tipo: "unirseEquipo", codigo }, asistente(ana));
      expect(codigoError(r)).toBe("codigo_invalido");
      if (!r.ok) expect(r.error.mensaje.length).toBeGreaterThan(0);
    }
    const r = p.aplicar({ tipo: "unirseEquipo", codigo: "ZZZZ" }, asistente(ana));
    expect(codigoError(r)).toBe("codigo_invalido");
    if (!r.ok) expect(r.error.mensaje).toMatch(/ZZZZ/);
  });

  it("unirse al mismo equipo otra vez no hace nada (idempotente)", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    const { codigo } = crear(p, ana, "Equipo");
    expect(p.aplicar({ tipo: "unirseEquipo", codigo }, asistente(ana)).ok).toBe(true);
    expect(p.vistaAsistente(ana).miEquipo?.miembros).toHaveLength(1);
  });

  it("unirse se permite en cualquier fase si no tienes equipo", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    const { codigo } = crear(p, ana, "Equipo");
    p.estado.fase = "pitches"; // forzado: el ticket 04 hará la transición real
    const tarde = p.entrar("Tardón");
    p.ok({ tipo: "unirseEquipo", codigo }, asistente(tarde));
    expect(p.vistaAsistente(tarde).miEquipo?.codigo).toBe(codigo);
  });
});

describe("salir o cambiarse de equipo", () => {
  it("en lobby se puede salir; el equipo vacío desaparece", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    const beto = p.entrar("Beto");
    const { codigo } = crear(p, ana, "Equipo");
    p.ok({ tipo: "unirseEquipo", codigo }, asistente(beto));

    p.ok({ tipo: "salirEquipo" }, asistente(beto));
    expect(p.vistaAsistente(beto).miEquipo).toBeNull();
    expect(p.vistaStage().equipos[0].miembros).toEqual([{ id: ana, nombre: "Ana" }]);

    p.ok({ tipo: "salirEquipo" }, asistente(ana));
    expect(p.vistaStage().equipos).toEqual([]);
    expect(codigoError(p.aplicar({ tipo: "unirseEquipo", codigo }, asistente(beto)))).toBe("codigo_invalido");
  });

  it("salir sin equipo es un error", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    expect(codigoError(p.aplicar({ tipo: "salirEquipo" }, asistente(ana)))).toBe("sin_equipo");
  });

  it("en lobby se puede cambiar a otro equipo (uniéndose o creando uno nuevo)", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    const beto = p.entrar("Beto");
    const a = crear(p, ana, "A");
    const b = crear(p, beto, "B");
    p.ok({ tipo: "unirseEquipo", codigo: b.codigo }, asistente(ana));
    expect(p.vistaAsistente(ana).miEquipo?.id).toBe(b.equipoId);
    // El equipo A quedó vacío y se eliminó.
    expect(p.vistaStage().equipos.map((e) => e.id)).toEqual([b.equipoId]);
    expect(a.equipoId).not.toBe(b.equipoId);

    const c = crear(p, ana, "C");
    expect(p.vistaAsistente(ana).miEquipo?.id).toBe(c.equipoId);
    expect(p.vistaAsistente(beto).miEquipo?.miembros).toEqual([{ id: beto, nombre: "Beto" }]);
  });

  it("después del primer pitch, salir o cambiarse por cuenta propia es un error", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    const beto = p.entrar("Beto");
    crear(p, ana, "A");
    const b = crear(p, beto, "B");
    p.estado.fase = "pitches"; // forzado: el ticket 04 hará la transición real
    expect(p.vistaAsistente(ana).puedeCambiarEquipo).toBe(false);

    for (const cmd of [
      { tipo: "salirEquipo" } as const,
      { tipo: "unirseEquipo", codigo: b.codigo } as const,
      { tipo: "crearEquipo", nombre: "Nuevo" } as const,
    ]) {
      const r = p.aplicar(cmd, asistente(ana));
      expect(codigoError(r)).toBe("cambio_bloqueado");
    }
    expect(p.vistaAsistente(ana).miEquipo?.nombre).toBe("A");
  });

  it("en lobby puedeCambiarEquipo es true", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    expect(p.vistaAsistente(ana).puedeCambiarEquipo).toBe(true);
  });
});

describe("editarEquipo", () => {
  it("cualquier miembro edita el nombre del equipo y del proyecto", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    const beto = p.entrar("Beto");
    const { codigo } = crear(p, ana, "Viejo");
    p.ok({ tipo: "unirseEquipo", codigo }, asistente(beto));
    p.ok({ tipo: "editarEquipo", nombre: " Nuevo ", proyecto: "Tostadora con IA" }, asistente(beto));
    expect(p.vistaAsistente(ana).miEquipo).toMatchObject({ nombre: "Nuevo", proyecto: "Tostadora con IA" });
    p.ok({ tipo: "editarEquipo", proyecto: "" }, asistente(ana));
    expect(p.vistaAsistente(ana).miEquipo).toMatchObject({ nombre: "Nuevo", proyecto: "" });
  });

  it("valida campos y exige equipo", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    expect(codigoError(p.aplicar({ tipo: "editarEquipo", nombre: "X" }, asistente(ana)))).toBe("sin_equipo");
    crear(p, ana, "Equipo");
    expect(codigoError(p.aplicar({ tipo: "editarEquipo", nombre: "  " }, asistente(ana)))).toBe(
      "nombre_equipo_invalido",
    );
    expect(codigoError(p.aplicar({ tipo: "editarEquipo" }, asistente(ana)))).toBe("sin_cambios");
    expect(codigoError(p.aplicar({ tipo: "editarEquipo", nombre: "X" }, ANONIMO))).toBe("sin_sesion");
  });

  it("se bloquea para los miembros cuando empieza su pitch, pero no para otros equipos", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    const beto = p.entrar("Beto");
    const a = crear(p, ana, "A");
    crear(p, beto, "B");
    p.estado.fase = "pitches"; // forzado: el ticket 04 hará la transición real
    p.estado.equipos[a.equipoId].estado = "pitcheando";

    expect(p.vistaAsistente(ana).miEquipo?.editable).toBe(false);
    expect(codigoError(p.aplicar({ tipo: "editarEquipo", nombre: "Z" }, asistente(ana)))).toBe(
      "edicion_bloqueada",
    );
    // El equipo B aún no pitchea: sus miembros sí editan.
    expect(p.aplicar({ tipo: "editarEquipo", nombre: "B2" }, asistente(beto)).ok).toBe(true);
  });

  it("el admin puede editar cualquier equipo siempre", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    const a = crear(p, ana, "A");
    p.estado.equipos[a.equipoId].estado = "cerrado";
    p.ok({ tipo: "editarEquipo", equipoId: a.equipoId, proyecto: "Arreglado" }, ADMIN);
    expect(p.vistaAsistente(ana).miEquipo?.proyecto).toBe("Arreglado");
    expect(codigoError(p.aplicar({ tipo: "editarEquipo", equipoId: "nope", nombre: "X" }, ADMIN))).toBe(
      "equipo_inexistente",
    );
  });
});

describe("proyecciones de equipos", () => {
  it("el stage lista equipos con miembros pero sin códigos", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    const beto = p.entrar("Beto");
    const { codigo, equipoId } = crear(p, ana, "Los Inútiles", "Nada");
    expect(p.vistaStage().equipos).toEqual([
      { id: equipoId, nombre: "Los Inútiles", proyecto: "Nada", miembros: [{ id: ana, nombre: "Ana" }] },
    ]);
    expect(JSON.stringify(p.vistaStage())).not.toContain(codigo);
    // Quien no tiene equipo no ve códigos ajenos.
    expect(p.vistaAsistente(beto).miEquipo).toBeNull();
    expect(JSON.stringify(p.vistaAsistente(beto))).not.toContain(codigo);
  });

  it("el admin ve equipos con código, estado y miembros", () => {
    const p = nuevaPartida();
    const ana = p.entrar("Ana");
    const { codigo, equipoId } = crear(p, ana, "A");
    expect(p.vistaAdmin().equipos).toEqual([
      {
        id: equipoId,
        codigo,
        nombre: "A",
        proyecto: "",
        estado: "pendiente",
        orden: 0,
        miembros: [{ id: ana, nombre: "Ana" }],
      },
    ]);
    expect(p.vistaAdmin().personas[0].equipoId).toBe(equipoId);
  });
});
