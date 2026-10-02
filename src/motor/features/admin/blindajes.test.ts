// Blindajes de comandos de admin hallados en la auditoría previa al evento.
import { describe, expect, it } from "vitest";
import type { RespuestaEquipo } from "../../../protocolo";
import { ADMIN, asistente, nuevaPartida, type Partida } from "../../pruebas";

function codigoError(r: ReturnType<Partida["aplicar"]>): string | null {
  return r.ok ? null : r.error.codigo;
}

/** Dos equipos (A con Ana, B con Beto y Caro), A en ronda abierta. */
function escenario() {
  const p = nuevaPartida();
  const ana = p.entrar("Ana");
  const beto = p.entrar("Beto");
  const caro = p.entrar("Caro");
  const a = p.ok({ tipo: "crearEquipo", nombre: "A" }, asistente(ana)).respuesta as RespuestaEquipo;
  const b = p.ok({ tipo: "crearEquipo", nombre: "B" }, asistente(beto)).respuesta as RespuestaEquipo;
  p.ok({ tipo: "unirseEquipo", codigo: b.codigo }, asistente(caro));
  p.ok({ tipo: "ordenar", equipoIds: [a.equipoId, b.equipoId] }, ADMIN);
  p.ok({ tipo: "iniciarPitch", equipoId: a.equipoId }, ADMIN);
  p.ok({ tipo: "abrirInversion" }, ADMIN);
  return { p, ana, beto, caro, a: a.equipoId, b: b.equipoId };
}

describe("mover durante una ronda abierta", () => {
  it("no se puede mover a alguien hacia el equipo en ronda (invertiría en su propio equipo)", () => {
    const { p, beto, a } = escenario();
    p.ok({ tipo: "invertir", monto: 1_000_000 }, asistente(beto));
    expect(codigoError(p.aplicar({ tipo: "mover", personaId: beto, equipoId: a }, ADMIN))).toBe("equipo_en_ronda");
  });

  it("no se puede sacar a alguien del equipo en ronda (podría invertir en su exequipo)", () => {
    const { p, ana, b } = escenario();
    expect(codigoError(p.aplicar({ tipo: "mover", personaId: ana, equipoId: b }, ADMIN))).toBe("equipo_en_ronda");
  });

  it("al cerrar la ronda se puede mover de nuevo", () => {
    const { p, beto, a } = escenario();
    p.ok({ tipo: "cerrarRonda" }, ADMIN);
    p.ok({ tipo: "mover", personaId: beto, equipoId: a }, ADMIN);
  });
});

describe("durante el revelado el ranking no se puede alterar", () => {
  it("expulsar, fusionar y eliminarEquipo se rechazan en revelando y revelado", () => {
    const { p, beto, caro, a, b } = escenario();
    p.ok({ tipo: "invertir", monto: 500_000 }, asistente(beto));
    p.ok({ tipo: "cerrarRonda" }, ADMIN);
    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    expect(codigoError(p.aplicar({ tipo: "expulsar", personaId: beto }, ADMIN))).toBe("en_revelado");
    expect(codigoError(p.aplicar({ tipo: "fusionar", duplicadoId: caro, originalId: beto }, ADMIN))).toBe("en_revelado");
    expect(codigoError(p.aplicar({ tipo: "eliminarEquipo", equipoId: a }, ADMIN))).toBe("en_revelado");
    expect(codigoError(p.aplicar({ tipo: "eliminarEquipo", equipoId: b }, ADMIN))).toBe("en_revelado");
  });
});

describe("reset con recap publicado", () => {
  it("exige despublicar el recap antes de resetear", () => {
    const { p, beto } = escenario();
    p.ok({ tipo: "invertir", monto: 500_000 }, asistente(beto));
    p.ok({ tipo: "cerrarRonda" }, ADMIN);
    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    while (p.vistaAdmin().fase !== "revelado") p.ok({ tipo: "siguientePaso" }, ADMIN);
    p.ok({ tipo: "publicarRecap", publicar: true }, ADMIN);
    expect(codigoError(p.aplicar({ tipo: "reset" }, ADMIN))).toBe("recap_publicado");
    p.ok({ tipo: "publicarRecap", publicar: false }, ADMIN);
    p.ok({ tipo: "reset" }, ADMIN);
    expect(p.vistaAdmin().fase).toBe("lobby");
  });
});
