// Pantalla "dentro": avatar y nombre. Los tickets siguientes agregan equipo, pitch, etc.
import { motion } from "motion/react";
import { Avatar } from "../../../componentes/Avatar";
import type { VistaAsistente, Yo } from "../tipos";

export function PantallaDentro({ yo }: { vista: VistaAsistente; yo: Yo }) {
  return (
    <div className="asistente__pantalla">
      <motion.div
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 14 }}
      >
        <Avatar seed={yo.id} size={144} titulo={yo.nombre} />
      </motion.div>
      <h1 className="asistente__titulo">¡Hola, {yo.nombre}!</h1>
      <p className="asistente__subtitulo">Estás dentro. Mira el proyector 👀</p>
    </div>
  );
}
