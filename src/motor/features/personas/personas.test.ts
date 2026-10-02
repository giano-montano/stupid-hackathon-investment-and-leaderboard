import { describe, expect, it } from "vitest";
import type { RespuestaEntrar } from "../../../protocolo";
import { resolverActor } from "../../identidad";
import { ANONIMO, asistente, nuevaPartida } from "../../pruebas";

describe("entrar", () => {
  it("crea a la persona, entrega token y la vista del asistente muestra su nombre", () => {
    const p = nuevaPartida();
    const r = p.ok({ tipo: "entrar", nombre: "  Ana   María " }, ANONIMO);
    const { token, personaId } = r.respuesta as RespuestaEntrar;
    expect(token).toBeTruthy();
    expect(p.vistaAsistente(personaId).yo).toEqual({ id: personaId, nombre: "Ana María" });
  });

  it("el mismo token vuelve a resolver a la misma persona (recargar = misma persona)", () => {
    const p = nuevaPartida();
    const r = p.ok({ tipo: "entrar", nombre: "Ana" }, ANONIMO);
    const { token, personaId } = r.respuesta as RespuestaEntrar;
    expect(resolverActor(p.estado, "asistente", token)).toEqual(asistente(personaId));
    expect(resolverActor(p.estado, "asistente", "token-falso")).toEqual(ANONIMO);
    expect(resolverActor(p.estado, "asistente", null)).toEqual(ANONIMO);
  });

  it("rechaza nombres duplicados sin distinguir mayúsculas ni espacios", () => {
    const p = nuevaPartida();
    p.entrar("Sebas");
    for (const nombre of ["sebas", " SEBAS ", "Sebas"]) {
      const r = p.aplicar({ tipo: "entrar", nombre }, ANONIMO);
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.error.codigo).toBe("nombre_duplicado");
        expect(r.error.mensaje).toMatch(/inicial de tu apellido/);
      }
    }
    expect(p.aplicar({ tipo: "entrar", nombre: "Sebas M" }, ANONIMO).ok).toBe(true);
  });

  it("valida longitud de 1 a 24 caracteres (tras recortar)", () => {
    const p = nuevaPartida();
    for (const nombre of ["", "    ", "x".repeat(25)]) {
      const r = p.aplicar({ tipo: "entrar", nombre }, ANONIMO);
      expect(r.ok ? null : r.error.codigo).toBe("nombre_invalido");
    }
    expect(p.aplicar({ tipo: "entrar", nombre: "x".repeat(24) }, ANONIMO).ok).toBe(true);
    expect(p.aplicar({ tipo: "entrar", nombre: "y" }, ANONIMO).ok).toBe(true);
  });

  it("rechaza nombres que no son string", () => {
    const p = nuevaPartida();
    const r = p.aplicar({ tipo: "entrar", nombre: 42 as unknown as string }, ANONIMO);
    expect(r.ok).toBe(false);
  });

  it("un asistente con sesión no puede volver a entrar", () => {
    const p = nuevaPartida();
    const id = p.entrar("Ana");
    const r = p.aplicar({ tipo: "entrar", nombre: "Otra" }, asistente(id));
    expect(r.ok ? null : r.error.codigo).toBe("ya_dentro");
  });

  it("un rechazo no modifica el estado", () => {
    const p = nuevaPartida();
    p.entrar("Ana");
    const antes = p.vistaAdmin();
    p.aplicar({ tipo: "entrar", nombre: "ana" }, ANONIMO);
    expect(p.vistaAdmin()).toEqual(antes);
  });

  it("emite personaEntro solo al stage y al admin", () => {
    const p = nuevaPartida();
    const id = p.entrar("Ana");
    expect(p.eventos).toEqual([
      { audiencia: { tipo: "stage" }, payload: { tipo: "personaEntro", personaId: id, nombre: "Ana" } },
      { audiencia: { tipo: "admin" }, payload: { tipo: "personaEntro", personaId: id, nombre: "Ana" } },
    ]);
  });
});

describe("proyecciones de personas", () => {
  it("el stage cuenta registradas y conectadas", () => {
    const p = nuevaPartida();
    const a = p.entrar("Ana");
    p.entrar("Beto");
    p.conectados.delete(a);
    expect(p.vistaStage().personas).toEqual({ registradas: 2, conectadas: 1 });
  });

  it("el admin ve a todos con su estado de conexión", () => {
    const p = nuevaPartida();
    const a = p.entrar("Ana");
    const b = p.entrar("Beto");
    p.conectados.delete(b);
    expect(p.vistaAdmin().personas).toEqual([
      { id: a, nombre: "Ana", equipoId: null, conectado: true },
      { id: b, nombre: "Beto", equipoId: null, conectado: false },
    ]);
  });

  it("un anónimo ve yo = null y ninguna vista expone tokens de sesión", () => {
    const p = nuevaPartida();
    const r = p.ok({ tipo: "entrar", nombre: "Ana" }, ANONIMO);
    const { token } = r.respuesta as RespuestaEntrar;
    expect(p.vistaAsistente(null).yo).toBeNull();
    const todo = JSON.stringify([
      p.vistaAsistente(null),
      p.vistaStage(),
      p.vistaAdmin(),
      p.vistaRecap(),
      p.eventos,
    ]);
    expect(todo).not.toContain(token);
  });
});

describe("aplicar", () => {
  it("rechaza comandos desconocidos", () => {
    const p = nuevaPartida();
    const r = p.aplicar({ tipo: "hackear" } as never, ANONIMO);
    expect(r.ok ? null : r.error.codigo).toBe("comando_desconocido");
  });
});
