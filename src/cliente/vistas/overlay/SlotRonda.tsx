// Timer de la ronda (ticket 06) en el overlay PiP: rojo en los últimos 10 s.
// Ojo: dentro del PiP los onClick de React no funcionan (el portal vive en otro documento):
// este slot debe ser solo de lectura.
import { Temporizador } from "../../componentes/Temporizador";
import type { VistaStage } from "../stage/tipos";

export function SlotRonda({ vista }: { vista: VistaStage }) {
  if (!vista.ronda) return null;
  return <Temporizador deadline={vista.ronda.deadline} rol="stage" tamano="chico" oscuro />;
}
