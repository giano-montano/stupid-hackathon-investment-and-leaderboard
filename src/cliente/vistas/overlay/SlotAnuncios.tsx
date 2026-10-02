// Anuncios del Golden Ticket (ticket 07) en el overlay PiP, encima de la franja.
// Solo lectura: dentro del PiP los onClick de React no funcionan.
import { AnunciosGolden } from "../../componentes/AnunciosGolden";
import type { VistaStage } from "../stage/tipos";

export function SlotAnuncios(_props: { vista: VistaStage }) {
  return <AnunciosGolden tamano="chico" />;
}
