import { describe, expect, it } from "vitest";
import type { RespuestaEquipo } from "../../../protocolo";
import { ADMIN, asistente, nuevaPartida, type Partida } from "../../pruebas";
import { estadoPaso, totalPasos } from "./reglas";

function codigoError(r: ReturnType<Partida["aplicar"]>): string | null {
  return r.ok ? null : r.error.codigo;
}

/**
 * `n` equipos de un miembro (E0..En-1) más `inversores` asistentes en un equipo "Público"
 * que nunca pitchea (queda fuera del ranking).
 */
function escenario(n: number, inversores = 3) {
  const p = nuevaPartida();
  const equipos: string[] = [];
  const miembros: string[] = [];
  for (let i = 0; i < n; i++) {
    const id = p.entrar(`M${i}`);
    miembros.push(id);
    const r = p.ok({ tipo: "crearEquipo", nombre: `E${i}` }, asistente(id)).respuesta as RespuestaEquipo;
    equipos.push(r.equipoId);
  }
  const pub: string[] = [];
  const dueno = p.entrar("Dueno");
  const rp = p.ok({ tipo: "crearEquipo", nombre: "Publico" }, asistente(dueno)).respuesta as RespuestaEquipo;
  pub.push(dueno);
  for (let i = 1; i < inversores; i++) {
    const id = p.entrar(`P${i}`);
    p.ok({ tipo: "unirseEquipo", codigo: rp.codigo }, asistente(id));
    pub.push(id);
  }
  p.ok({ tipo: "ordenar", equipoIds: [...equipos, rp.equipoId] }, ADMIN);
  return { p, equipos, miembros, pub, publico: rp.equipoId };
}

/** Pitch + ronda del equipo `eq`; `montos[i]` lo invierte `pub[i]` (undefined = no toca nada). */
function ronda(p: Partida, eq: string, pub: string[], montos: (number | undefined)[]) {
  p.ok({ tipo: "iniciarPitch", equipoId: eq }, ADMIN);
  p.ok({ tipo: "abrirInversion" }, ADMIN);
  montos.forEach((m, i) => {
    if (m !== undefined) p.ok({ tipo: "invertir", monto: m }, asistente(pub[i]));
  });
  p.ok({ tipo: "cerrarRonda" }, ADMIN);
}

const avanzar = (p: Partida, veces = 1) => {
  for (let i = 0; i < veces; i++) p.ok({ tipo: "siguientePaso" }, ADMIN);
};

describe("fases del revelado", () => {
  it("iniciarRevelado y siguientePaso exigen admin", () => {
    const { p, equipos, pub } = escenario(2);
    ronda(p, equipos[0], pub, [1]);
    expect(codigoError(p.aplicar({ tipo: "iniciarRevelado" }, asistente(pub[0])))).toBe("no_admin");
    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    expect(codigoError(p.aplicar({ tipo: "siguientePaso" }, asistente(pub[0])))).toBe("no_admin");
  });

  it("pitches -> revelando(paso) -> revelado; siguientePaso al final no hace nada", () => {
    const { p, equipos, pub } = escenario(2);
    ronda(p, equipos[0], pub, [10]);
    ronda(p, equipos[1], pub, [20]);
    expect(p.vistaStage().fase).toBe("pitches");
    expect(codigoError(p.aplicar({ tipo: "siguientePaso" }, ADMIN))).toBe("sin_revelado");

    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    expect(p.vistaStage().fase).toBe("revelando");
    expect(p.vistaStage().revelado).toMatchObject({ paso: 0, totalPasos: 2, revelados: [] });
    expect(codigoError(p.aplicar({ tipo: "iniciarRevelado" }, ADMIN))).toBe("ya_revelando");

    avanzar(p);
    expect(p.vistaStage().fase).toBe("revelando");
    avanzar(p);
    expect(p.vistaStage().fase).toBe("revelado");
    const antes = JSON.stringify(p.vistaStage());
    const r = p.ok({ tipo: "siguientePaso" }, ADMIN);
    expect(r.eventos).toEqual([]);
    expect(JSON.stringify(p.vistaStage())).toBe(antes);
  });

  it("no se puede iniciar con una ronda abierta, un pitch en curso o sin rondas cerradas", () => {
    const { p, equipos, pub } = escenario(2);
    expect(codigoError(p.aplicar({ tipo: "iniciarRevelado" }, ADMIN))).toBe("sin_rondas");
    p.ok({ tipo: "iniciarPitch", equipoId: equipos[0] }, ADMIN);
    expect(codigoError(p.aplicar({ tipo: "iniciarRevelado" }, ADMIN))).toBe("pitch_en_curso");
    p.ok({ tipo: "abrirInversion" }, ADMIN);
    expect(codigoError(p.aplicar({ tipo: "iniciarRevelado" }, ADMIN))).toBe("ronda_abierta");
    p.ok({ tipo: "invertir", monto: 5 }, asistente(pub[0]));
    p.ok({ tipo: "cerrarRonda" }, ADMIN);
    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    // Ya no se puede iniciar otro pitch.
    expect(codigoError(p.aplicar({ tipo: "iniciarPitch", equipoId: equipos[1] }, ADMIN))).toBe("fase_invalida");
  });

  it("emite pasoRevelado al stage, sin montos", () => {
    const { p, equipos, pub } = escenario(1);
    ronda(p, equipos[0], pub, [777_777]);
    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    avanzar(p);
    const ev = p.eventos.filter((e) => e.payload.tipo === "pasoRevelado");
    expect(ev.map((e) => e.audiencia.tipo)).toEqual(["stage", "stage"]);
    expect(ev.map((e) => e.payload)).toEqual([
      { tipo: "pasoRevelado", paso: 0, totalPasos: 1, enPodio: true },
      { tipo: "pasoRevelado", paso: 1, totalPasos: 1, enPodio: true },
    ]);
  });
});

describe("ranking", () => {
  it("suma cruda del monto efectivo, de mayor a menor", () => {
    const { p, equipos, pub } = escenario(3);
    ronda(p, equipos[0], pub, [100, 100, 100]); // 300
    ronda(p, equipos[1], pub, [1000]); // 1000
    ronda(p, equipos[2], pub, [500, 0, 0]); // 500
    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    avanzar(p, 3);
    const r = p.vistaStage().revelado!.revelados;
    expect(r.map((x) => [x.nombre, x.posicion, x.total, x.inversores])).toEqual([
      ["E0", 3, 300, 3],
      ["E2", 2, 500, 1],
      ["E1", 1, 1000, 1],
    ]);
  });

  it("desempate por número de inversores con monto > 0; si persiste, posición compartida", () => {
    const { p, equipos, pub } = escenario(4);
    ronda(p, equipos[0], pub, [600]); // 600, 1 inversor
    ronda(p, equipos[1], pub, [300, 300]); // 600, 2 inversores -> gana el desempate
    ronda(p, equipos[2], pub, [100, 0]); // 100, 1
    ronda(p, equipos[3], pub, [0, 100]); // 100, 1 -> empata con E2
    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    avanzar(p, totalPasos(4));
    const r = p.vistaStage().revelado!.revelados;
    const pos = Object.fromEntries(r.map((x) => [x.nombre, x.posicion]));
    expect(pos).toEqual({ E1: 1, E0: 2, E2: 3, E3: 3 });
    expect(r.at(-1)!.nombre).toBe("E1");
  });

  it("los equipos sin ronda cerrada quedan fuera", () => {
    const { p, equipos, pub } = escenario(3);
    ronda(p, equipos[0], pub, [1]);
    ronda(p, equipos[1], pub, [2]);
    // E2 nunca pitcheó; "Publico" tampoco.
    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    expect(p.vistaStage().revelado!.totalEquipos).toBe(2);
    expect(p.vistaAdmin().equiposParaRevelar).toBe(2);
    avanzar(p, 2);
    expect(p.vistaStage().revelado!.revelados.map((x) => x.nombre)).toEqual(["E0", "E1"]);
  });

  it("expulsar a un inversor recalcula los totales", () => {
    const { p, equipos, pub } = escenario(2);
    ronda(p, equipos[0], pub, [500]);
    ronda(p, equipos[1], pub, [undefined, 300]);
    p.ok({ tipo: "expulsar", personaId: pub[0] }, ADMIN);
    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    avanzar(p, 2);
    expect(p.vistaStage().revelado!.revelados.map((x) => [x.nombre, x.total])).toEqual([
      ["E0", 0],
      ["E1", 300],
    ]);
  });
});

describe("orden de los pasos", () => {
  it("helpers: con más de 3 equipos hay una pausa antes del podio", () => {
    expect(totalPasos(6)).toBe(7);
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((k) => estadoPaso(6, k))).toEqual([
      { revelados: 0, enPodio: false },
      { revelados: 1, enPodio: false },
      { revelados: 2, enPodio: false },
      { revelados: 3, enPodio: false },
      { revelados: 3, enPodio: true },
      { revelados: 4, enPodio: true },
      { revelados: 5, enPodio: true },
      { revelados: 6, enPodio: true },
    ]);
    expect(totalPasos(3)).toBe(3);
    expect(estadoPaso(3, 0)).toEqual({ revelados: 0, enPodio: true });
  });

  it("6 equipos: 6.º, 5.º, 4.º de uno en uno, pausa, luego 3.º, 2.º, 1.º", () => {
    const { p, equipos, pub } = escenario(6, 1);
    equipos.forEach((eq, i) => ronda(p, eq, pub, [(i + 1) * 10])); // E5 gana, E0 último
    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    const vistos: string[][] = [];
    const podio: boolean[] = [];
    for (let k = 0; k <= 7; k++) {
      if (k > 0) avanzar(p);
      const r = p.vistaStage().revelado!;
      vistos.push(r.revelados.map((x) => x.nombre));
      podio.push(r.enPodio);
    }
    expect(vistos).toEqual([
      [],
      ["E0"],
      ["E0", "E1"],
      ["E0", "E1", "E2"],
      ["E0", "E1", "E2"],
      ["E0", "E1", "E2", "E3"],
      ["E0", "E1", "E2", "E3", "E4"],
      ["E0", "E1", "E2", "E3", "E4", "E5"],
    ]);
    expect(podio).toEqual([false, false, false, false, true, true, true, true]);
    expect(p.vistaStage().fase).toBe("revelado");
  });

  it("con menos de 4 equipos se va directo al podio", () => {
    const { p, equipos, pub } = escenario(2, 1);
    ronda(p, equipos[0], pub, [5]);
    ronda(p, equipos[1], pub, [9]);
    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    expect(p.vistaStage().revelado).toMatchObject({ enPodio: true, totalPasos: 2 });
    avanzar(p);
    expect(p.vistaStage().revelado!.revelados.map((x) => x.posicion)).toEqual([2]);
    avanzar(p);
    expect(p.vistaStage().revelado!.revelados.map((x) => x.posicion)).toEqual([2, 1]);
    expect(p.vistaStage().fase).toBe("revelado");
  });
});

describe("no-spoiler durante el revelado parcial", () => {
  it("las vistas públicas solo traen los montos de los equipos ya revelados", () => {
    const { p, equipos, miembros, pub } = escenario(5, 2);
    const montos = [111_111, 222_223, 333_337, 444_449, 555_557];
    equipos.forEach((eq, i) => ronda(p, eq, pub, [montos[i]]));

    const publico = () =>
      JSON.stringify([
        p.vistaStage(),
        ...miembros.map((id) => p.vistaAsistente(id)),
        p.vistaAsistente(pub[1]),
        p.vistaAsistente(null),
        p.eventos.filter((e) => e.audiencia.tipo !== "admin"),
      ]);

    for (const m of montos) expect(publico()).not.toContain(String(m));
    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    for (const m of montos) expect(publico()).not.toContain(String(m));

    // Paso a paso: solo los revelados (del último hacia arriba; E0 es el último lugar).
    for (let k = 1; k <= totalPasos(5); k++) {
      avanzar(p);
      const { revelados } = estadoPaso(5, k);
      const json = publico();
      montos.forEach((m, i) => {
        if (i < revelados) expect(json).toContain(String(m));
        else expect(json).not.toContain(String(m));
      });
    }
  });
});

describe("celular: posición de mi equipo y stats", () => {
  it("'Tu equipo quedó #N' solo cuando se revela su equipo", () => {
    const { p, equipos, miembros, pub } = escenario(2, 1);
    ronda(p, equipos[0], pub, [5]);
    ronda(p, equipos[1], pub, [9]);
    expect(p.vistaAsistente(miembros[0]).revelado).toBeNull();
    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    expect(p.vistaAsistente(miembros[0]).revelado).toMatchObject({ miPuesto: null, ganador: null, stats: null });
    avanzar(p);
    expect(p.vistaAsistente(miembros[0]).revelado!.miPuesto).toEqual({ posicion: 2, total: 5 });
    expect(p.vistaAsistente(miembros[1]).revelado!.miPuesto).toBeNull();
    avanzar(p);
    expect(p.vistaAsistente(miembros[1]).revelado).toMatchObject({
      miPuesto: { posicion: 1, total: 9 },
      ganador: { nombre: "E1" },
      terminado: true,
    });
    // El equipo "Publico" no entró al ranking.
    expect(p.vistaAsistente(pub[0]).revelado!.miPuesto).toBeNull();
  });

  it("stats: total efectivo invertido y mejor inversión (mejor posición entre las > 0); solo al terminar", () => {
    const { p, equipos, pub } = escenario(3, 2);
    const [ana, beto] = pub;
    ronda(p, equipos[0], pub, [1000, 0]); // E0: 1000 -> 2.º
    ronda(p, equipos[1], pub, [0, 50]); // E1: 50 -> 3.º
    ronda(p, equipos[2], pub, [undefined, 2000]); // E2: 2000 -> 1.º
    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    avanzar(p, 2);
    expect(p.vistaAsistente(ana).revelado!.stats).toBeNull();
    avanzar(p);
    expect(p.vistaAsistente(ana).revelado!.stats).toEqual({
      totalInvertido: 1000,
      mejorInversion: { equipoId: equipos[0], nombre: "E0", posicion: 2 },
    });
    expect(p.vistaAsistente(beto).revelado!.stats).toEqual({
      totalInvertido: 2050,
      mejorInversion: { equipoId: equipos[2], nombre: "E2", posicion: 1 },
    });
    expect(JSON.stringify(p.vistaStage())).not.toContain("2050");
  });

  it("sin inversiones > 0, la mejor inversión es null", () => {
    const { p, equipos, pub } = escenario(1, 1);
    ronda(p, equipos[0], pub, [0]);
    p.ok({ tipo: "iniciarRevelado" }, ADMIN);
    avanzar(p);
    expect(p.vistaAsistente(pub[0]).revelado!.stats).toEqual({ totalInvertido: 0, mejorInversion: null });
  });
});
