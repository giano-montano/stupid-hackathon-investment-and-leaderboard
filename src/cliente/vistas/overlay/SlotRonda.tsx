// HUECO para el ticket 06 (Ronda de inversión) en el overlay PiP.
// Aquí va el timer de la ronda (rojo en los últimos 10 s) y cuántos invirtieron, cuando
// `vista.pitchActual?.estado === "invirtiendo"`. Mientras devuelva null, la franja no reserva espacio.
// Ojo: dentro del PiP los onClick de React no funcionan (el portal vive en otro documento):
// este slot debe ser solo de lectura.
import type { VistaStage } from "../stage/tipos";

export function SlotRonda(_props: { vista: VistaStage }) {
  return null;
}
