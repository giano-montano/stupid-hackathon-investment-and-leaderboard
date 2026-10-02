// Teaser de cierre de ronda en el celular (ticket 06): sin montos ajenos, solo conteos
// y el monto propio que el servidor registró.
import { motion } from "motion/react";
import type { VistaAsistente } from "../tipos";
import { formatoMonto } from "./PanelInversion";
import "./inversion.css";

type Teaser = NonNullable<VistaAsistente["ultimaRonda"]>;

export function textoTeaser(t: { inversores: number; goldenTickets: number }): string {
  const inv = `${t.inversores} ${t.inversores === 1 ? "inversor" : "inversores"}`;
  const golden =
    t.goldenTickets > 0 ? `, ${t.goldenTickets} ${t.goldenTickets === 1 ? "Golden Ticket" : "Golden Tickets"}` : "";
  return `${inv}${golden} 🔥`;
}

export function TeaserRonda({
  teaser,
  esMiEquipo,
  alCerrar,
}: {
  teaser: Teaser;
  esMiEquipo: boolean;
  alCerrar?: () => void;
}) {
  return (
    <motion.div
      className="asistente__tarjeta asistente-inv__teaser"
      initial={{ opacity: 0, scale: 0.9, y: -12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 18 }}
    >
      <p className="asistente__etiqueta">🔒 Ronda cerrada · {teaser.nombre}</p>
      <p className="asistente-inv__teaser-texto">{textoTeaser(teaser)}</p>
      <p className="asistente__aviso">
        {esMiEquipo
          ? "Era tu equipo: el resultado se sabe en el revelado 👀"
          : teaser.miMonto && teaser.miMonto > 0
            ? `Tu inversión: ${formatoMonto(teaser.miMonto)}`
            : "No invertiste en esta ronda (cuenta como $0)."}
      </p>
      {alCerrar && (
        <button className="asistente__enlace" type="button" onClick={alCerrar}>
          Ok 👌
        </button>
      )}
    </motion.div>
  );
}
