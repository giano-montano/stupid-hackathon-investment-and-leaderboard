// Contenido del overlay (ticket 05): franja con el equipo actual + reacciones flotando + huecos
// para el timer/ronda (06) y los anuncios (07). Se renderiza dentro de la ventana PiP (portal) o,
// sin soporte de PiP, en la misma pestaña. Solo lectura: en el PiP los onClick no funcionan.
import { AnimatePresence, motion } from "motion/react";
import { ReaccionesFlotantes } from "../../componentes/ReaccionesFlotantes";
import type { VistaStage } from "../stage/tipos";
import { SlotAnuncios } from "./SlotAnuncios";
import { SlotRonda } from "./SlotRonda";

const LOGO = `${location.origin}/logo-dsc-fondo-negro.png`;

export function ContenidoOverlay({ vista }: { vista: VistaStage | undefined }) {
  const actual = vista?.pitchActual ?? null;
  const siguiente = vista?.siguientePitch ?? null;

  let etiqueta: string;
  let titulo: string;
  let subtitulo = "";
  if (!vista) {
    etiqueta = "Stupid Hackathon";
    titulo = "Conectando…";
  } else if (actual) {
    etiqueta = actual.estado === "invirtiendo" ? "Ronda de inversión 💸" : "Pitcheando ahora 🎤";
    titulo = actual.nombre;
    subtitulo = actual.proyecto;
  } else if (siguiente && vista.fase !== "lobby") {
    etiqueta = "Sigue…";
    titulo = siguiente.nombre;
    subtitulo = siguiente.proyecto;
  } else {
    etiqueta = "Stupid Hackathon";
    titulo = "DSC PUCP";
  }

  return (
    <div className="overlay">
      <ReaccionesFlotantes max={24} tamano="2.2rem" />
      {vista && <SlotAnuncios vista={vista} />}
      <div className="overlay__franja">
        <img className="overlay__logo" src={LOGO} alt="DSC PUCP" />
        <AnimatePresence mode="wait">
          <motion.div
            key={actual?.id ?? `sin-${titulo}`}
            className="overlay__equipo"
            initial={{ opacity: 0, transform: "translateY(12px)" }}
            animate={{ opacity: 1, transform: "translateY(0px)" }}
            exit={{ opacity: 0, transform: "translateY(-12px)" }}
            transition={{ duration: 0.25 }}
          >
            <span className="overlay__etiqueta">{etiqueta}</span>
            <strong className="overlay__nombre">{titulo}</strong>
            {subtitulo && <span className="overlay__proyecto">🛠️ {subtitulo}</span>}
          </motion.div>
        </AnimatePresence>
        <div className="overlay__slot-ronda" data-slot="ronda">
          {vista && <SlotRonda vista={vista} />}
        </div>
      </div>
    </div>
  );
}
