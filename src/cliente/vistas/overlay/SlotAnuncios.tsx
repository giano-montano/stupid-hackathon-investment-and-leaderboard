// HUECO para el ticket 07 (Golden Ticket) en el overlay PiP.
// Aquí van los anuncios efímeros ("¡Ana usó su Golden Ticket! 🎟️"): escúchalos con
// `useEventos("stage", ...)` y muéstralos unos segundos encima de la franja (position: absolute).
// Solo lectura: dentro del PiP los onClick de React no funcionan.
import type { VistaStage } from "../stage/tipos";

export function SlotAnuncios(_props: { vista: VistaStage }) {
  return null;
}
