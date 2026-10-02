// Resolución de identidad: (rol, token) del socket -> actor del motor. Puro.
// El DO guarda { rol, token } en el attachment del WebSocket y resuelve en CADA mensaje,
// así expulsar/fusionar/reset (que cambian `sesiones`/`adminTokens`) se reflejan al instante.
import type { Rol } from "../protocolo";
import type { Actor, Estado } from "./tipos";

export function resolverActor(e: Estado, rol: Rol | null, token: string | null): Actor {
  if (!token) return { tipo: "anonimo" };
  if (rol === "asistente") {
    const id = e.sesiones[token];
    return id && e.personas[id] ? { tipo: "asistente", id } : { tipo: "anonimo" };
  }
  if (rol === "admin") {
    return e.adminTokens.includes(token) ? { tipo: "admin" } : { tipo: "anonimo" };
  }
  return { tipo: "anonimo" };
}
