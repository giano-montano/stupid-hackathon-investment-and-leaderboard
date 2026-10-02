// Stage durante la fase `pitches` (ticket 04): pitch actual en grande, o el próximo equipo
// entre pitches. Huecos previstos: reacciones flotando (05) y timer/ronda/teaser (06).
import { AnimatePresence, motion } from "motion/react";
import { Avatar } from "../../../componentes/Avatar";
import { Logo } from "../../../componentes/Logo";
import { ReaccionesFlotantes } from "../../../componentes/ReaccionesFlotantes";
import type { VistaStage } from "../tipos";
import { RondaEnCurso, TeaserCierre } from "./RondaStage";

export function PantallaPitch({ vista }: { vista: VistaStage }) {
  const actual = vista.pitchActual;
  const { numero, total } = vista.progresoPitches;
  const enRonda = Boolean(actual && vista.ronda && vista.ronda.equipoId === actual.id);

  return (
    <div className="stage__pitch">
      <header className="stage__pitch-cabecera">
        <Logo oscuro alto={48} />
        <span className="stage__pitch-progreso">
          Pitch {Math.min(numero, total)} de {total}
        </span>
      </header>

      <AnimatePresence mode="wait">
        {actual ? (
          <motion.main
            key={actual.id}
            className={`stage__pitch-cuerpo${enRonda ? " stage__pitch-cuerpo--ronda" : ""}`}
            initial={{ opacity: 0, scale: 0.85, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
          >
            <p className="stage__pitch-etiqueta">
              {actual.estado === "invirtiendo" ? "Ronda de inversión 💸" : "Pitcheando ahora 🎤"}
            </p>
            <h1 className="stage__pitch-nombre">{actual.nombre}</h1>
            {actual.proyecto && <p className="stage__pitch-proyecto">🛠️ {actual.proyecto}</p>}
            <ul className="stage__pitch-miembros">
              {actual.miembros.map((m, i) => (
                <motion.li
                  key={m.id}
                  initial={{ opacity: 0, y: 20, scale: 0.6 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: 0.25 + i * 0.08, type: "spring", stiffness: 260, damping: 16 }}
                >
                  <Avatar seed={m.id} size={enRonda ? 56 : 88} titulo={m.nombre} />
                  <span>{m.nombre}</span>
                </motion.li>
              ))}
            </ul>

            {/* Hueco ticket 06: timer de la ronda (rojo en los últimos 10 s) y teaser de cierre. */}
            <div className="stage__slot-inversion" data-slot="inversion">
              {vista.ronda && vista.ronda.equipoId === actual.id && <RondaEnCurso ronda={vista.ronda} />}
            </div>
          </motion.main>
        ) : (
          <motion.main
            key="entre-pitches"
            className="stage__pitch-cuerpo"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {vista.ultimaRonda && <TeaserCierre teaser={vista.ultimaRonda} />}
            {vista.siguientePitch ? (
              <>
                <p className="stage__pitch-etiqueta">Prepárense… sigue</p>
                <h1 className="stage__pitch-nombre">{vista.siguientePitch.nombre}</h1>
                {vista.siguientePitch.proyecto && (
                  <p className="stage__pitch-proyecto">🛠️ {vista.siguientePitch.proyecto}</p>
                )}
              </>
            ) : (
              <>
                <p className="stage__pitch-etiqueta">Se acabaron los pitches</p>
                <h1 className="stage__pitch-nombre">¿Quién ganó? 👀</h1>
              </>
            )}
          </motion.main>
        )}
      </AnimatePresence>

      {/* Ticket 05: capa de reacciones flotando sobre todo el pitch (position: absolute). */}
      <div className="stage__slot-reacciones" data-slot="reacciones">
        <ReaccionesFlotantes max={60} tamano="4.5rem" />
      </div>
    </div>
  );
}
