// Pitch en curso (ticket 04): tarjeta del equipo que pitchea y, para sus miembros, "Es tu pitch".
// Con la ronda abierta (06) el panel de inversión va arriba y la tarjeta y las reacciones se
// compactan: en un celular de 640 px de alto el slider tiene que verse sin hacer scroll.
import { AnimatePresence, motion } from "motion/react";
import { Avatar } from "../../../componentes/Avatar";
import { BotoneraReacciones } from "../BotoneraReacciones";
import type { VistaAsistente, Yo } from "../tipos";
import { PanelInversion } from "../inversion/PanelInversion";

type PitchActual = NonNullable<VistaAsistente["pitchActual"]>;

export function PantallaPitch({
  vista,
  yo,
  pitch,
  alVerEquipo,
  alUnirme,
}: {
  vista: VistaAsistente;
  yo: Yo;
  pitch: PitchActual;
  /** Volver a la pantalla de mi equipo (código/QR para quien llega tarde). */
  alVerEquipo?: () => void;
  /** Sin equipo: ir a unirse/crear. */
  alUnirme?: () => void;
}) {
  const esMio = vista.esMiPitch;
  const enRonda = Boolean(vista.ronda);

  const sinEquipo = !vista.miEquipo && (
    <div className="asistente__tarjeta">
      <p className="asistente__aviso">⚠️ Necesitas un equipo para poder invertir.</p>
      {alUnirme && (
        <button className="boton" type="button" onClick={alUnirme} style={{ marginTop: "0.75rem" }}>
          Unirme a un equipo 🤝
        </button>
      )}
    </div>
  );

  const tarjeta = (
    <motion.div
      key={pitch.id}
      className={`asistente__tarjeta asistente__tarjeta-pitch${enRonda ? " asistente__tarjeta-pitch--compacta" : ""}`}
      initial={{ opacity: 0, y: 24, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 220, damping: 20 }}
    >
      <p className="asistente__etiqueta">
        {pitch.estado === "invirtiendo" ? "Ronda de inversión 💸" : "Pitcheando ahora 🎤"}
      </p>
      <h1 className="asistente__titulo">{pitch.nombre}</h1>
      <p className="asistente__proyecto">{pitch.proyecto ? `🛠️ ${pitch.proyecto}` : "Proyecto sin nombre"}</p>
      {!enRonda && (
        <ul className="asistente__avatares-pitch">
          {pitch.miembros.map((m) => (
            <li key={m.id}>
              <Avatar seed={m.id} size={44} titulo={m.nombre} />
              <span>{m.nombre}</span>
            </li>
          ))}
        </ul>
      )}
    </motion.div>
  );

  const miPitch = (
    <AnimatePresence mode="wait">
      {esMio && (
        <motion.div
          key="mio"
          className={`asistente__mi-pitch${enRonda ? " asistente__mi-pitch--compacto" : ""}`}
          initial={{ scale: 0.6, opacity: 0, rotate: -4 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 14 }}
        >
          Es tu pitch, suerte 🗣️
        </motion.div>
      )}
    </AnimatePresence>
  );

  const reacciones = (
    <div className={`asistente__slot-reacciones${enRonda ? " asistente__slot-reacciones--compacto" : ""}`}>
      <BotoneraReacciones />
    </div>
  );

  const verEquipo = vista.miEquipo && alVerEquipo && (
    <button className="asistente__enlace" type="button" onClick={alVerEquipo}>
      Ver mi equipo ({vista.miEquipo.nombre})
    </button>
  );

  if (enRonda && vista.ronda) {
    // Ronda abierta: lo urgente (invertir o unirse) primero, el resto debajo y compacto.
    return (
      <div className="asistente__pantalla asistente__pantalla--ronda">
        {tarjeta}
        {sinEquipo}
        {miPitch}
        <div className="asistente__slot-inversion">
          <PanelInversion key={vista.ronda.equipoId} ronda={vista.ronda} />
        </div>
        {reacciones}
        {verEquipo}
      </div>
    );
  }

  return (
    <div className="asistente__pantalla">
      <div className="asistente__yo">
        <Avatar seed={yo.id} size={36} titulo={yo.nombre} />
        <span>{yo.nombre}</span>
      </div>
      {miPitch}
      {tarjeta}
      {reacciones}
      {sinEquipo}
      {verEquipo}
    </div>
  );
}
