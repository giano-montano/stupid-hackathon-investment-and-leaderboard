// Aporte de "personas" a las proyecciones. Nunca expone tokens de sesión.
import type { CtxVista, Estado } from "../../tipos";

export function vistaAsistente(e: Estado, personaId: string | null, _cx: CtxVista) {
  const p = personaId ? e.personas[personaId] : undefined;
  return { yo: p ? { id: p.id, nombre: p.nombre } : null };
}

export function vistaStage(e: Estado, cx: CtxVista) {
  return {
    personas: {
      registradas: Object.keys(e.personas).length,
      conectadas: Object.keys(e.personas).filter((id) => cx.conectados.has(id)).length,
    },
  };
}

export function vistaAdmin(e: Estado, cx: CtxVista) {
  return {
    personas: Object.values(e.personas)
      .sort((a, b) => a.creadoEn - b.creadoEn)
      .map((p) => ({
        id: p.id,
        nombre: p.nombre,
        equipoId: p.equipoId,
        conectado: cx.conectados.has(p.id),
      })),
  };
}

export function vistaRecap(_e: Estado) {
  return {};
}
