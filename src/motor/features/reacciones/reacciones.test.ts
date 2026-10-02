import { describe, expect, it } from "vitest";
import type { Emoji, RespuestaEquipo, RespuestaReaccionar } from "../../../protocolo";
import { ADMIN, ANONIMO, asistente, nuevaPartida, type Partida } from "../../pruebas";
import { AgregadorReacciones } from "./agregador";

function codigoError(r: ReturnType<Partida["aplicar"]>): string | null {
  return r.ok ? null : r.error.codigo;
}

/** Partida con dos equipos (A de Ana, B de Beto) y Caro sin equipo. */
function conEquipos() {
  const p = nuevaPartida();
  const ana = p.entrar("Ana");
  const beto = p.entrar("Beto");
  const caro = p.entrar("Caro");
  const a = (p.ok({ tipo: "crearEquipo", nombre: "A" }, asistente(ana)).respuesta as RespuestaEquipo).equipoId;
  const b = (p.ok({ tipo: "crearEquipo", nombre: "B" }, asistente(beto)).respuesta as RespuestaEquipo).equipoId;
  return { p, ana, beto, caro, a, b };
}

function reaccionar(p: Partida, id: string, emoji: Emoji = "🔥") {
  return p.aplicar({ tipo: "reaccionar", emoji }, asistente(id));
}

const aceptada = (r: ReturnType<Partida["aplicar"]>) => r.ok && (r.respuesta as RespuestaReaccionar).aceptada;
const eventosReacciones = (p: Partida) => p.eventos.filter((e) => e.payload.tipo === "reacciones");

describe("reaccionar", () => {
  it("sin pitch en curso se rechaza", () => {
    const { p, caro } = conEquipos();
    expect(codigoError(reaccionar(p, caro))).toBe("sin_pitch");
  });

  it("durante el pitch cualquiera reacciona (también el equipo que pitchea y quien no tiene equipo)", () => {
    const { p, ana, beto, caro, a } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    for (const id of [ana, beto, caro]) expect(aceptada(reaccionar(p, id))).toBe(true);
    expect(p.vistaRecap().reaccionesPorEquipo[a]).toEqual([{ emoji: "🔥", conteo: 3 }]);
  });

  it("también se acepta con el equipo en su ronda de inversión", () => {
    const { p, caro, a } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    p.estado.equipos[a].estado = "invirtiendo"; // la transición es del ticket 06
    expect(aceptada(reaccionar(p, caro, "💸"))).toBe(true);
    p.estado.equipos[a].estado = "cerrado";
    expect(codigoError(reaccionar(p, caro))).toBe("sin_pitch");
  });

  it("solo emojis de la lista; exige sesión", () => {
    const { p, caro, a } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    expect(codigoError(reaccionar(p, caro, "🍆" as Emoji))).toBe("emoji_invalido");
    expect(codigoError(p.aplicar({ tipo: "reaccionar", emoji: 3 as unknown as Emoji }, asistente(caro)))).toBe(
      "emoji_invalido",
    );
    expect(codigoError(p.aplicar({ tipo: "reaccionar", emoji: "🔥" }, ANONIMO))).toBe("sin_sesion");
    expect(codigoError(p.aplicar({ tipo: "reaccionar", emoji: "🔥" }, ADMIN))).toBe("sin_sesion");
  });

  it("emite un evento `reacciones` solo para el stage, y es diferible", () => {
    const { p, caro, a } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    const r = reaccionar(p, caro, "💀");
    expect(r.ok && r.diferible).toBe(true);
    const ev = eventosReacciones(p);
    expect(ev).toEqual([{ audiencia: { tipo: "stage" }, payload: { tipo: "reacciones", equipoId: a, conteos: { "💀": 1 } } }]);
  });
});

describe("límite de ritmo (~5 por segundo por asistente)", () => {
  it("el exceso se descarta en silencio y se recupera al pasar el segundo", () => {
    const { p, caro, beto, a } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    const resultados = Array.from({ length: 8 }, () => reaccionar(p, caro));
    expect(resultados.every((r) => r.ok)).toBe(true); // sin errores visibles
    expect(resultados.map(aceptada)).toEqual([true, true, true, true, true, false, false, false]);
    expect(eventosReacciones(p)).toHaveLength(5);
    expect(p.vistaRecap().reaccionesPorEquipo[a]).toEqual([{ emoji: "🔥", conteo: 5 }]);

    // El límite es por persona: Beto no está afectado.
    expect(aceptada(reaccionar(p, beto))).toBe(true);

    p.avanzar(999);
    expect(aceptada(reaccionar(p, caro))).toBe(false);
    p.avanzar(1);
    expect(aceptada(reaccionar(p, caro))).toBe(true);
  });

  it("ventana deslizante: ritmo sostenido de 5/s pasa entero", () => {
    const { p, caro, a } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    for (let i = 0; i < 20; i++) {
      expect(aceptada(reaccionar(p, caro))).toBe(true);
      p.avanzar(200);
    }
  });
});

describe("conteos persistidos por equipo y emoji (recap)", () => {
  it("se acumulan por equipo y se ordenan de mayor a menor", () => {
    const { p, ana, beto, caro, a, b } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    reaccionar(p, beto, "😂");
    reaccionar(p, caro, "💀");
    reaccionar(p, caro, "💀");
    p.estado.equipos[a].estado = "cerrado";
    p.ok({ tipo: "iniciarPitch", equipoId: b }, ADMIN);
    reaccionar(p, ana, "🚀");

    const recap = p.vistaRecap().reaccionesPorEquipo;
    expect(recap[a]).toEqual([
      { emoji: "💀", conteo: 2 },
      { emoji: "😂", conteo: 1 },
    ]);
    expect(recap[b]).toEqual([{ emoji: "🚀", conteo: 1 }]);
    const ev = eventosReacciones(p).map((e) => e.payload);
    expect(ev.at(-1)).toEqual({ tipo: "reacciones", equipoId: b, conteos: { "🚀": 1 } });
  });

  it("el reset borra los conteos", () => {
    const { p, caro, a } = conEquipos();
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    reaccionar(p, caro);
    p.ok({ tipo: "reset" }, ADMIN);
    expect(p.vistaRecap().reaccionesPorEquipo).toEqual({});
  });

  it("ningún evento ni vista pública contiene montos", () => {
    const { p, ana, beto, caro, a } = conEquipos();
    p.estado.inversiones[`${beto}:${a}`] = { personaId: beto, equipoId: a, monto: 777_777, golden: false };
    p.ok({ tipo: "iniciarPitch", equipoId: a }, ADMIN);
    reaccionar(p, caro, "💸");
    const publico = JSON.stringify([p.vistaStage(), p.vistaAsistente(ana), p.vistaRecap(), p.eventos]);
    expect(publico).not.toContain("777777");
    expect(publico).not.toMatch(/monto/i);
  });
});

describe("AgregadorReacciones (ventanas de ~300 ms del DO)", () => {
  it("suma conteos por equipo y emoji y se vacía", () => {
    const ag = new AgregadorReacciones();
    expect(ag.vacio).toBe(true);
    ag.agregar({ tipo: "reacciones", equipoId: "a", conteos: { "🔥": 1 } });
    ag.agregar({ tipo: "reacciones", equipoId: "a", conteos: { "🔥": 1, "💀": 2 } });
    ag.agregar({ tipo: "reacciones", equipoId: "b", conteos: { "👏": 1 } });
    expect(ag.vacio).toBe(false);
    expect(ag.vaciar()).toEqual([
      { tipo: "reacciones", equipoId: "a", conteos: { "🔥": 2, "💀": 2 } },
      { tipo: "reacciones", equipoId: "b", conteos: { "👏": 1 } },
    ]);
    expect(ag.vacio).toBe(true);
    expect(ag.vaciar()).toEqual([]);
  });
});
