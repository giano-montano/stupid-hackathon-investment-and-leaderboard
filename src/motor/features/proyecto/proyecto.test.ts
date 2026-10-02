import { describe, expect, it } from "vitest";
import type { RespuestaEquipo } from "../../../protocolo";
import { ADMIN, ANONIMO, asistente, nuevaPartida, type Partida } from "../../pruebas";
import { finVentanaProyecto } from "./reglas";

const HORA = 60 * 60 * 1000;
const DIA = 24 * HORA;

function crear(p: Partida, id: string, nombre: string): RespuestaEquipo {
  return p.ok({ tipo: "crearEquipo", nombre }, asistente(id)).respuesta as RespuestaEquipo;
}

function codigoError(r: ReturnType<Partida["aplicar"]>): string | null {
  return r.ok ? null : r.error.codigo;
}

/** Ana en el equipo "A" (con Beto) y Caro sin equipo. */
function escenario() {
  const p = nuevaPartida();
  const ana = p.entrar("Ana");
  const beto = p.entrar("Beto");
  const caro = p.entrar("Caro");
  const a = crear(p, ana, "A");
  p.ok({ tipo: "unirseEquipo", codigo: a.codigo }, asistente(beto));
  return { p, ana, beto, caro, a };
}

describe("editarProyecto", () => {
  it("al crear el equipo el proyecto está vacío; cualquier miembro agrega links y descripción", () => {
    const { p, ana, beto } = escenario();
    expect(p.vistaAsistente(ana).miProyecto).toMatchObject({
      links: { github: null, slides: null, video: null },
      descripcion: "",
    });
    p.ok(
      {
        tipo: "editarProyecto",
        links: { github: "https://github.com/dsc/tostadora", slides: "docs.google.com/presentation/d/x" },
        descripcion: "  Una tostadora\n que   te juzga ",
      },
      asistente(beto),
    );
    expect(p.vistaAsistente(ana).miProyecto).toMatchObject({
      links: {
        github: "https://github.com/dsc/tostadora",
        slides: "https://docs.google.com/presentation/d/x",
        video: null,
      },
      descripcion: "Una tostadora que te juzga",
    });
  });

  it("los campos omitidos no cambian y '' o null borran el link", () => {
    const { p, ana } = escenario();
    p.ok({ tipo: "editarProyecto", links: { github: "https://github.com/a/b", video: "https://youtu.be/x" } }, asistente(ana));
    p.ok({ tipo: "editarProyecto", descripcion: "Hola" }, asistente(ana));
    expect(p.vistaAsistente(ana).miProyecto?.links.github).toBe("https://github.com/a/b");
    p.ok({ tipo: "editarProyecto", links: { github: "", video: null } }, asistente(ana));
    expect(p.vistaAsistente(ana).miProyecto).toMatchObject({
      links: { github: null, slides: null, video: null },
      descripcion: "Hola",
    });
  });

  it("valida que los links sean URLs http(s) y no guarda nada si algo falla", () => {
    const { p, ana } = escenario();
    for (const malo of [
      "javascript:alert(1)",
      "ftp://archivos.com/x",
      "data:text/html,hola",
      "no es un link",
      "localhostsinpunto",
      `https://x.com/${"a".repeat(600)}`,
      42 as unknown as string,
    ]) {
      const r = p.aplicar(
        { tipo: "editarProyecto", links: { github: "https://github.com/ok/ok", video: malo }, descripcion: "x" },
        asistente(ana),
      );
      expect(codigoError(r)).toBe("link_invalido");
      if (!r.ok) expect(r.error.mensaje).toMatch(/video/);
    }
    expect(p.vistaAsistente(ana).miProyecto).toMatchObject({ links: { github: null }, descripcion: "" });
    expect(
      codigoError(p.aplicar({ tipo: "editarProyecto", links: "x" as unknown as object }, asistente(ana))),
    ).toBe("link_invalido");
  });

  it("la descripción es de una línea y hasta 140 caracteres", () => {
    const { p, ana } = escenario();
    p.ok({ tipo: "editarProyecto", descripcion: "d".repeat(140) }, asistente(ana));
    const r = p.aplicar({ tipo: "editarProyecto", descripcion: "d".repeat(141) }, asistente(ana));
    expect(codigoError(r)).toBe("descripcion_invalida");
    expect(
      codigoError(p.aplicar({ tipo: "editarProyecto", descripcion: 5 as unknown as string }, asistente(ana))),
    ).toBe("descripcion_invalida");
    expect(p.vistaAsistente(ana).miProyecto?.descripcion).toBe("d".repeat(140));
  });

  it("exige sesión, equipo y algún cambio", () => {
    const { p, ana, caro } = escenario();
    expect(codigoError(p.aplicar({ tipo: "editarProyecto", descripcion: "x" }, ANONIMO))).toBe("sin_sesion");
    expect(codigoError(p.aplicar({ tipo: "editarProyecto", descripcion: "x" }, asistente(caro)))).toBe(
      "sin_equipo",
    );
    expect(p.vistaAsistente(caro).miProyecto).toBeNull();
    expect(codigoError(p.aplicar({ tipo: "editarProyecto" }, asistente(ana)))).toBe("sin_cambios");
  });

  it("los miembros editan hasta 7 días después del evento (hora de Lima); luego, error", () => {
    const { p, ana } = escenario();
    const fin = finVentanaProyecto(p.estado.config.fechaEvento);
    // Evento: 2026-10-02 en Lima → se puede editar hasta el 2026-10-09 23:59:59 (Lima) = 2026-10-10 05:00 UTC.
    expect(fin).toBe(Date.UTC(2026, 9, 10, 5, 0, 0));
    expect(p.vistaAsistente(ana).miProyecto?.editableHasta).toBe(fin);

    p.avanzar(5 * DIA);
    p.ok({ tipo: "editarProyecto", links: { video: "https://youtu.be/grabacion" } }, asistente(ana));
    p.avanzar(fin - 1 - p.ahora);
    p.ok({ tipo: "editarProyecto", descripcion: "Último minuto" }, asistente(ana));
    p.avanzar(1);
    const r = p.aplicar({ tipo: "editarProyecto", descripcion: "Muy tarde" }, asistente(ana));
    expect(codigoError(r)).toBe("ventana_cerrada");
    expect(p.vistaAsistente(ana).miProyecto?.descripcion).toBe("Último minuto");
  });

  it("la ventana sigue a la fecha del evento de la configuración", () => {
    const { p, ana } = escenario();
    p.estado.config.fechaEvento = "2026-09-01";
    expect(codigoError(p.aplicar({ tipo: "editarProyecto", descripcion: "x" }, asistente(ana)))).toBe(
      "ventana_cerrada",
    );
  });

  it("es independiente de editarEquipo: sigue abierta aunque el pitch ya empezó", () => {
    const { p, ana, a } = escenario();
    p.estado.fase = "revelado"; // forzado: los tickets 04-08 hacen las transiciones reales
    p.estado.equipos[a.equipoId].estado = "cerrado";
    expect(codigoError(p.aplicar({ tipo: "editarEquipo", nombre: "Z" }, asistente(ana)))).toBe("edicion_bloqueada");
    p.ok({ tipo: "editarProyecto", descripcion: "Igual se puede" }, asistente(ana));
    expect(p.vistaAsistente(ana).miEquipo?.nombre).toBe("A");
    expect(p.vistaAsistente(ana).miProyecto?.descripcion).toBe("Igual se puede");
  });

  it("el admin edita el proyecto de cualquier equipo, incluso fuera de la ventana", () => {
    const { p, ana, a } = escenario();
    p.avanzar(30 * DIA);
    p.ok(
      { tipo: "editarProyecto", equipoId: a.equipoId, links: { slides: "https://slides.com/x" }, descripcion: "Fix" },
      ADMIN,
    );
    expect(p.vistaAsistente(ana).miProyecto).toMatchObject({
      links: { slides: "https://slides.com/x" },
      descripcion: "Fix",
    });
    expect(p.vistaAdmin().proyectos[a.equipoId]).toEqual({
      links: { github: null, slides: "https://slides.com/x", video: null },
      descripcion: "Fix",
    });
    expect(codigoError(p.aplicar({ tipo: "editarProyecto", descripcion: "x" }, ADMIN))).toBe(
      "equipo_inexistente",
    );
    expect(
      codigoError(p.aplicar({ tipo: "editarProyecto", equipoId: "nope", descripcion: "x" }, ADMIN)),
    ).toBe("equipo_inexistente");
  });

  it("un asistente no puede editar otro equipo pasando equipoId", () => {
    const { p, ana, caro, a } = escenario();
    crear(p, caro, "C");
    p.ok({ tipo: "editarProyecto", equipoId: a.equipoId, descripcion: "mío" }, asistente(caro));
    expect(p.vistaAsistente(ana).miProyecto?.descripcion).toBe("");
    expect(p.vistaAsistente(caro).miProyecto?.descripcion).toBe("mío");
  });

  it("el stage no recibe nada del proyecto", () => {
    const { p, ana } = escenario();
    p.ok({ tipo: "editarProyecto", links: { github: "https://github.com/secreto/x" } }, asistente(ana));
    expect(JSON.stringify(p.vistaStage())).not.toContain("secreto");
  });
});
