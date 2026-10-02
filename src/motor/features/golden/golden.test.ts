import { describe, expect, it } from "vitest";
import type { RespuestaEquipo } from "../../../protocolo";
import { ADMIN, asistente, nuevaPartida, type Partida } from "../../pruebas";

function codigoError(r: ReturnType<Partida["aplicar"]>): string | null {
  return r.ok ? null : r.error.codigo;
}

/** Equipos A (Ana), B (Beto), C (Caro); orden A, B, C. */
function escenario() {
  const p = nuevaPartida();
  const ana = p.entrar("Ana");
  const beto = p.entrar("Beto");
  const caro = p.entrar("Caro");
  const solo = p.entrar("Solo");
  const crear = (id: string, nombre: string) =>
    (p.ok({ tipo: "crearEquipo", nombre }, asistente(id)).respuesta as RespuestaEquipo).equipoId;
  const a = crear(ana, "A");
  const b = crear(beto, "B");
  const c = crear(caro, "C");
  return { p, ana, beto, caro, solo, a, b, c };
}

const abrir = (p: Partida, eq: string) => {
  p.ok({ tipo: "iniciarPitch", equipoId: eq }, ADMIN);
  p.ok({ tipo: "abrirInversion" }, ADMIN);
};
const cerrar = (p: Partida) => p.ok({ tipo: "cerrarRonda" }, ADMIN);
const golden = (activar: boolean) => ({ tipo: "golden", activar }) as const;

/** Total revelado de cada equipo al terminar el revelado (montos solo visibles ahí). */
function totales(p: Partida): Record<string, number> {
  p.ok({ tipo: "iniciarRevelado" }, ADMIN);
  while (p.vistaStage().fase !== "revelado") p.ok({ tipo: "siguientePaso" }, ADMIN);
  return Object.fromEntries(p.vistaStage().revelado!.revelados.map((x) => [x.nombre, x.total]));
}

describe("Golden Ticket", () => {
  it("duplica el monto efectivo en el total del equipo", () => {
    const { p, ana, beto, caro, a, b, c } = escenario();
    abrir(p, a);
    p.ok({ tipo: "invertir", monto: 300 }, asistente(beto));
    p.ok(golden(true), asistente(beto));
    p.ok({ tipo: "invertir", monto: 100 }, asistente(caro));
    cerrar(p);
    abrir(p, b);
    p.ok({ tipo: "invertir", monto: 500 }, asistente(ana));
    cerrar(p);
    abrir(p, c);
    cerrar(p);
    expect(totales(p)).toEqual({ C: 0, B: 500, A: 700 });
  });

  it("se puede activar antes de invertir y el monto posterior también se duplica", () => {
    const { p, beto, a, b, c } = escenario();
    abrir(p, a);
    p.ok(golden(true), asistente(beto));
    p.ok({ tipo: "invertir", monto: 40 }, asistente(beto));
    p.ok({ tipo: "invertir", monto: 50 }, asistente(beto)); // cuenta la última, con golden
    cerrar(p);
    for (const eq of [b, c]) {
      abrir(p, eq);
      cerrar(p);
    }
    expect(totales(p).A).toBe(100);
  });

  it("se puede quitar antes del cierre (no duplica ni se consume)", () => {
    const { p, beto, a, b } = escenario();
    abrir(p, a);
    p.ok({ tipo: "invertir", monto: 300 }, asistente(beto));
    p.ok(golden(true), asistente(beto));
    expect(p.vistaAsistente(beto).golden).toEqual({ estado: "activo", equipoNombre: null });
    p.ok(golden(false), asistente(beto));
    expect(p.vistaAsistente(beto).golden).toEqual({ estado: "disponible", equipoNombre: null });
    cerrar(p);
    expect(p.vistaAsistente(beto).golden?.estado).toBe("disponible");
    expect(p.vistaStage().ultimaRonda?.goldenTickets).toBe(0);
    // Sigue disponible para otra ronda.
    abrir(p, b);
    expect(codigoError(p.aplicar(golden(true), asistente(beto)))).toBe("propio_equipo");
  });

  it("se consume al cerrar; un segundo uso en otra ronda -> error", () => {
    const { p, caro, a, b } = escenario();
    abrir(p, a);
    p.ok({ tipo: "invertir", monto: 10 }, asistente(caro));
    p.ok(golden(true), asistente(caro));
    cerrar(p);
    expect(p.vistaAsistente(caro).golden).toEqual({ estado: "usado", equipoNombre: "A" });
    abrir(p, b);
    const r = p.aplicar(golden(true), asistente(caro));
    expect(codigoError(r)).toBe("golden_usado");
    expect(r.ok ? "" : r.error.mensaje).toContain('"A"');
    expect(p.vistaAsistente(caro).golden?.estado).toBe("usado");
  });

  it("activo con monto 0 al cierre: no se consume ni cuenta en el teaser", () => {
    const { p, caro, a } = escenario();
    abrir(p, a);
    p.ok(golden(true), asistente(caro));
    cerrar(p);
    expect(p.vistaAsistente(caro).golden?.estado).toBe("disponible");
    expect(p.vistaStage().ultimaRonda).toMatchObject({ inversores: 0, goldenTickets: 0 });
  });

  it("el teaser de cierre cuenta los Golden Tickets usados", () => {
    const { p, beto, caro, a } = escenario();
    abrir(p, a);
    for (const id of [beto, caro]) {
      p.ok({ tipo: "invertir", monto: 1 }, asistente(id));
      p.ok(golden(true), asistente(id));
    }
    cerrar(p);
    expect(p.vistaStage().ultimaRonda).toMatchObject({ inversores: 2, goldenTickets: 2 });
    const ev = p.eventos.find((e) => e.payload.tipo === "rondaCerrada" && e.audiencia.tipo === "asistentes");
    expect(ev?.payload).toMatchObject({ goldenTickets: 2 });
  });

  it("errores: sin ronda, sin equipo, en su propio equipo, después del deadline, sin sesión", () => {
    const { p, ana, beto, solo, a } = escenario();
    expect(codigoError(p.aplicar(golden(true), asistente(beto)))).toBe("sin_ronda");
    abrir(p, a);
    expect(codigoError(p.aplicar(golden(true), asistente(solo)))).toBe("sin_equipo");
    expect(codigoError(p.aplicar(golden(true), asistente(ana)))).toBe("propio_equipo");
    expect(codigoError(p.aplicar(golden(true), ADMIN))).toBe("sin_sesion");
    expect(codigoError(p.aplicar({ tipo: "golden", activar: "si" as unknown as boolean }, asistente(beto)))).toBe(
      "golden_invalido",
    );
    p.avanzar(30_001);
    expect(codigoError(p.aplicar(golden(true), asistente(beto)))).toBe("ronda_vencida");
  });

  it("anuncia al stage al activar (una vez por ronda aunque lo alterne), sin montos", () => {
    const { p, beto, a } = escenario();
    abrir(p, a);
    p.ok({ tipo: "invertir", monto: 987_654 }, asistente(beto));
    p.ok(golden(true), asistente(beto));
    p.ok(golden(false), asistente(beto));
    p.ok(golden(true), asistente(beto));
    const ev = p.eventos.filter((e) => e.payload.tipo === "goldenUsado");
    expect(ev.map((e) => e.audiencia.tipo).sort()).toEqual(["admin", "stage"]);
    expect(ev[0].payload).toEqual({ tipo: "goldenUsado", personaId: beto, nombre: "Beto", equipoId: a, equipoNombre: "A" });
    expect(JSON.stringify(ev)).not.toContain("987654");
    expect(JSON.stringify(p.vistaStage())).not.toContain("987654");
  });

  it("expulsar a quien tenía el Golden activo elimina su inversión duplicada", () => {
    const { p, beto, caro, a, b, c } = escenario();
    abrir(p, a);
    p.ok({ tipo: "invertir", monto: 100 }, asistente(beto));
    p.ok(golden(true), asistente(beto));
    p.ok({ tipo: "invertir", monto: 1 }, asistente(caro));
    cerrar(p);
    p.ok({ tipo: "expulsar", personaId: beto }, ADMIN);
    expect(p.vistaStage().ultimaRonda).toMatchObject({ inversores: 1, goldenTickets: 0 });
    for (const eq of [b, c]) {
      abrir(p, eq);
      cerrar(p);
    }
    expect(totales(p).A).toBe(1);
  });
});
