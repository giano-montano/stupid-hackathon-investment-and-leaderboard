// Ronda de inversión en el proyector (ticket 06): timer grande (rojo en los últimos 10 s) con el
// número de inversores, y el teaser de cierre sin montos.
import { motion } from "motion/react";
import { Temporizador } from "../../../componentes/Temporizador";
import type { VistaStage } from "../tipos";
import "../ronda.css";

type Ronda = NonNullable<VistaStage["ronda"]>;
type Teaser = NonNullable<VistaStage["ultimaRonda"]>;

const inversores = (n: number) => `${n} ${n === 1 ? "inversor" : "inversores"}`;

export function RondaEnCurso({ ronda }: { ronda: Ronda }) {
  return (
    <motion.div
      className="stage-ronda"
      initial={{ opacity: 0, y: 30, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 220, damping: 18 }}
    >
      <Temporizador deadline={ronda.deadline} rol="stage" tamano="grande" oscuro />
      <p className="stage-ronda__texto">
        💸 ¡Inviertan desde su celular! · <strong>{inversores(ronda.inversores)}</strong>
      </p>
    </motion.div>
  );
}

export function TeaserCierre({ teaser }: { teaser: Teaser }) {
  return (
    <motion.div
      key={teaser.equipoId}
      className="stage-ronda__teaser"
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 240, damping: 14 }}
    >
      <p className="stage-ronda__teaser-etiqueta">🔒 Ronda cerrada · {teaser.nombre}</p>
      <p className="stage-ronda__teaser-texto">
        {inversores(teaser.inversores)}
        {teaser.goldenTickets > 0 &&
          `, ${teaser.goldenTickets} ${teaser.goldenTickets === 1 ? "Golden Ticket" : "Golden Tickets"}`}{" "}
        🔥
      </p>
    </motion.div>
  );
}
