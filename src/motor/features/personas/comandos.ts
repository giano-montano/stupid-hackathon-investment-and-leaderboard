// Handlers de la feature "personas" (ticket 01).
import type { ComandoPersonas, RespuestaEntrar } from "../../../protocolo";
import type { HandlersDe } from "../../tipos";
import { rechazar } from "../../util";
import { claveNombre } from "./estado";

export const NOMBRE_MAX = 24;

export const comandos: HandlersDe<ComandoPersonas> = {
  entrar(e, cmd, actor, { ahora, entorno }) {
    if (actor.tipo === "asistente" && e.personas[actor.id]) {
      return rechazar("ya_dentro", "Ya entraste.");
    }
    if (typeof cmd.nombre !== "string") return rechazar("nombre_invalido", "Escribe tu nombre.");
    const nombre = cmd.nombre.trim().replace(/\s+/g, " ");
    if (nombre.length < 1 || nombre.length > NOMBRE_MAX) {
      return rechazar("nombre_invalido", `Tu nombre debe tener entre 1 y ${NOMBRE_MAX} caracteres.`);
    }
    const clave = claveNombre(nombre);
    if (Object.values(e.personas).some((p) => claveNombre(p.nombre) === clave)) {
      return rechazar(
        "nombre_duplicado",
        "Ese nombre ya está en uso: agrega la inicial de tu apellido.",
      );
    }

    const id = entorno.azar.id();
    const token = entorno.azar.token();
    e.personas[id] = { id, nombre, creadoEn: ahora, equipoId: null, goldenEquipoId: null };
    e.sesiones[token] = id;

    const respuesta: RespuestaEntrar = { token, personaId: id };
    return {
      respuesta,
      eventos: [
        { audiencia: { tipo: "stage" }, payload: { tipo: "personaEntro", personaId: id, nombre } },
        { audiencia: { tipo: "admin" }, payload: { tipo: "personaEntro", personaId: id, nombre } },
      ],
    };
  },
};
