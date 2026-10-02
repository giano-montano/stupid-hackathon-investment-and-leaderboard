import { describe, expect, it } from "vitest";
import type { RespuestaEquipo } from "../../../protocolo";
import { ADMIN, asistente, nuevaPartida, type Partida } from "../../pruebas";

function codigoError(r: ReturnType<Partida["aplicar"]>): string | null {
  return r.ok ? null : r.error.codigo;
}

/** A (Ana) y B (Beto) pitchean; Caro (equipo C, sin pitch) invierte. Revelado terminado. */
function partidaRevelada() {
  const p = nuevaPartida();
  const ana = p.entrar("Ana");
  const beto = p.entrar("Beto");
  const caro = p.entrar("Caro");
  const crear = (id: string, nombre: string, proyecto?: string) =>
    (p.ok({ tipo: "crearEquipo", nombre, proyecto }, asistente(id)).respuesta as RespuestaEquipo).equipoId;
  const a = crear(ana, "A", "Uber para palomas");
  const b = crear(beto, "B");
  crear(caro, "C");
  p.ok(
    { tipo: "editarProyecto", links: { github: "https://github.com/x/y", slides: null, video: null }, descripcion: "Una app inútil" },
    asistente(ana),
  );
  p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
  for (let i = 0; i < 3; i++) p.ok({ tipo: "reaccionar", emoji: "💀" }, asistente(caro));
  p.avanzar(2_000);
  p.ok({ tipo: "reaccionar", emoji: "🔥" }, asistente(caro));
  p.ok({ tipo: "abrirInversion" }, ADMIN);
  p.ok({ tipo: "invertir", monto: 123_457 }, asistente(caro));
  p.ok({ tipo: "invertir", monto: 765_431 }, asistente(beto));
  p.ok({ tipo: "cerrarRonda" }, ADMIN);
  p.ok({ tipo: "iniciarPitch", equipoId: b }, ADMIN);
  p.ok({ tipo: "abrirInversion" }, ADMIN);
  p.ok({ tipo: "invertir", monto: 271_828 }, asistente(caro));
  p.ok({ tipo: "cerrarRonda" }, ADMIN);
  return { p, ana, beto, caro, a, b };
}

function revelarTodo(p: Partida) {
  p.ok({ tipo: "iniciarRevelado" }, ADMIN);
  while (p.vistaStage().fase !== "revelado") p.ok({ tipo: "siguientePaso" }, ADMIN);
}

describe("publicarRecap", () => {
  it("exige admin y solo se acepta en la fase revelado; se puede despublicar", () => {
    const { p, ana } = partidaRevelada();
    expect(codigoError(p.aplicar({ tipo: "publicarRecap", publicar: true }, asistente(ana)))).toBe("no_admin");
    expect(codigoError(p.aplicar({ tipo: "publicarRecap", publicar: true }, ADMIN))).toBe("fase_invalida");
    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    expect(codigoError(p.aplicar({ tipo: "publicarRecap", publicar: true }, ADMIN))).toBe("fase_invalida");
    while (p.vistaStage().fase !== "revelado") p.ok({ tipo: "siguientePaso" }, ADMIN);
    p.ok({ tipo: "publicarRecap", publicar: true }, ADMIN);
    expect(p.vistaRecap().publicado).toBe(true);
    expect(p.vistaAdmin().recapPublicado).toBe(true);
    expect(p.vistaAsistente(ana).recapPublicado).toBe(true);
    p.ok({ tipo: "publicarRecap", publicar: false }, ADMIN);
    expect(p.vistaRecap()).toMatchObject({ publicado: false, recap: null });
  });

  it("reset exige despublicar antes; luego no queda recap", () => {
    const { p } = partidaRevelada();
    revelarTodo(p);
    p.ok({ tipo: "publicarRecap", publicar: true }, ADMIN);
    expect(p.aplicar({ tipo: "reset" }, ADMIN).ok).toBe(false);
    p.ok({ tipo: "publicarRecap", publicar: false }, ADMIN);
    p.ok({ tipo: "reset" }, ADMIN);
    expect(p.vistaRecap()).toMatchObject({ publicado: false, recap: null });
  });
});

describe("vistaRecap", () => {
  it("sin publicar no trae nada del recap", () => {
    const { p } = partidaRevelada();
    revelarTodo(p);
    const r = p.vistaRecap();
    expect(r.recap).toBeNull();
    expect(JSON.stringify(r.recap)).not.toContain("Uber");
  });

  it("publicado: ranking con totales, integrantes, links, descripción y reacción top; sin montos individuales", () => {
    const { p, a, b, ana } = partidaRevelada();
    revelarTodo(p);
    p.ok({ tipo: "publicarRecap", publicar: true }, ADMIN);
    const { recap } = p.vistaRecap();
    expect(recap!.equipos.map((x) => [x.equipoId, x.posicion, x.total, x.inversores])).toEqual([
      [a, 1, 123_457 + 765_431, 2],
      [b, 2, 271_828, 1],
    ]);
    const tarjetaA = recap!.equipos[0];
    expect(tarjetaA).toMatchObject({
      nombre: "A",
      proyecto: "Uber para palomas",
      descripcion: "Una app inútil",
      links: { github: "https://github.com/x/y", slides: null, video: null },
      reaccionTop: { emoji: "💀", conteo: 3 },
    });
    expect(tarjetaA.miembros.map((m) => m.id)).toEqual([ana]);
    expect(recap!.equipos[1].reaccionTop).toBeNull();
    // Equipo C no pitcheó: no aparece.
    expect(recap!.equipos.some((x) => x.nombre === "C")).toBe(false);

    const json = JSON.stringify(p.vistaRecap());
    for (const m of [123_457, 765_431]) expect(json).not.toContain(String(m));
  });
});
