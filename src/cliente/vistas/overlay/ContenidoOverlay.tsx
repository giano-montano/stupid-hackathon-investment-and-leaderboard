// Contenido del overlay (ticket 05): franja con el equipo actual + reacciones flotando + huecos
// para el timer/ronda (06) y los anuncios (07). Se renderiza dentro de la ventana PiP (portal) o,
// sin soporte de PiP, en la misma pestaña. Solo lectura: en el PiP los onClick no funcionan.
// Sin Motion aquí: la pestaña que abre el PiP queda tapada por el PPT y Chrome detiene su
// requestAnimationFrame; todo lo animado del overlay usa CSS @keyframes (overlay.css).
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
        {/* La key remonta el bloque al cambiar de equipo y dispara la entrada CSS. */}
        <div key={`${actual?.id ?? "sin"}:${etiqueta}:${titulo}`} className="overlay__equipo">
          <span className="overlay__etiqueta">{etiqueta}</span>
          <strong className="overlay__nombre">{titulo}</strong>
          {subtitulo && <span className="overlay__proyecto">🛠️ {subtitulo}</span>}
        </div>
        <div className="overlay__slot-ronda" data-slot="ronda">
          {vista && <SlotRonda vista={vista} />}
        </div>
      </div>
    </div>
  );
}
