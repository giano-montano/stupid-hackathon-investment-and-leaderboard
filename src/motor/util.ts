// Helpers compartidos por los handlers de todas las features.
import type { Actor, ErrorMotor, Estado } from "./tipos";
import type { Persona } from "./features/personas/estado";

export function rechazar(codigo: string, mensaje: string): { rechazo: ErrorMotor } {
  return { rechazo: { codigo, mensaje } };
}

export function esRechazo(x: unknown): x is { rechazo: ErrorMotor } {
  return typeof x === "object" && x !== null && "rechazo" in x;
}

/** Devuelve la persona del actor o un rechazo si no es un asistente con sesión válida. */
export function exigirAsistente(estado: Estado, actor: Actor): Persona | { rechazo: ErrorMotor } {
  if (actor.tipo !== "asistente") return rechazar("sin_sesion", "Primero entra con tu nombre.");
  const persona = estado.personas[actor.id];
  if (!persona) return rechazar("sin_sesion", "Tu sesión ya no existe. Vuelve a entrar.");
  return persona;
}

export function exigirAdmin(actor: Actor): { rechazo: ErrorMotor } | null {
  if (actor.tipo !== "admin") return rechazar("no_admin", "Solo el organizador puede hacer esto.");
  return null;
}
