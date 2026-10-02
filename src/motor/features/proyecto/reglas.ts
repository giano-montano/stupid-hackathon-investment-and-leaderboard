// Reglas puras de "Nuestro proyecto" (ticket 09). Las usa el motor y también el cliente
// (para validar y mostrar fechas antes de enviar), así que no deben depender de nada más.

export const DESCRIPCION_MAX = 140;
export const LINK_MAX = 500;
/** Días después del evento en que los miembros aún pueden editar links y descripción. */
export const VENTANA_DIAS = 7;
/** Lima (America/Lima) es UTC-5 todo el año: no tiene horario de verano. */
const OFFSET_LIMA_MS = -5 * 60 * 60 * 1000;
const DIA_MS = 24 * 60 * 60 * 1000;

export type CampoLink = "github" | "slides" | "video";
export const CAMPOS_LINK: readonly CampoLink[] = ["github", "slides", "video"];

/** Medianoche (inicio del día) de una fecha YYYY-MM-DD en Lima, en ms absolutos. */
function inicioDiaLima(fecha: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - OFFSET_LIMA_MS;
}

/** Fin del día del evento en Lima (ms). Desde aquí el evento "ya pasó". */
export function finDiaEvento(fechaEvento: string): number {
  return inicioDiaLima(fechaEvento) + DIA_MS;
}

/**
 * Hasta cuándo (exclusivo, ms) los miembros pueden editar: fin del día "fecha del evento + 7" en Lima.
 * Con el evento el 2026-10-02, se puede editar hasta el 2026-10-09 a las 23:59:59 (hora de Lima).
 */
export function finVentanaProyecto(fechaEvento: string): number {
  return finDiaEvento(fechaEvento) + VENTANA_DIAS * DIA_MS;
}

/**
 * Normaliza un link: recorta espacios, agrega `https://` si no trae esquema y exige http(s)
 * con un host que parezca dominio. "" o null = sin link (`link: null`).
 */
export function validarLink(valor: unknown): { ok: true; link: string | null } | { ok: false } {
  if (valor === null) return { ok: true, link: null };
  if (typeof valor !== "string") return { ok: false };
  const limpio = valor.trim();
  if (limpio === "") return { ok: true, link: null };
  if (limpio.length > LINK_MAX || /\s/.test(limpio)) return { ok: false };
  const conEsquema = /^[a-z][a-z0-9+.-]*:\/\//i.test(limpio) ? limpio : `https://${limpio}`;
  let url: URL;
  try {
    url = new URL(conEsquema);
  } catch {
    return { ok: false };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return { ok: false };
  if (!url.hostname.includes(".") && url.hostname !== "localhost") return { ok: false };
  return { ok: true, link: url.href };
}

/** Descripción de una línea: sin saltos ni espacios repetidos. */
export function limpiarDescripcion(texto: string): string {
  return texto.trim().replace(/\s+/g, " ");
}
