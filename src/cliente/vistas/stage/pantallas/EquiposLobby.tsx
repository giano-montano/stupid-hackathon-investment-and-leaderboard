// Equipos en vivo para el lobby del stage: nombre, proyecto y miembros con avatar (ticket 02).
import { AnimatePresence, motion } from "motion/react";
import { Avatar } from "../../../componentes/Avatar";
import type { VistaStage } from "../tipos";

export function EquiposLobby({ equipos }: { equipos: VistaStage["equipos"] }) {
  return (
    <section className="stage__equipos">
      <h2 className="stage__equipos-titulo">
        {equipos.length === 0
          ? "Aún no hay equipos: ¡armen el suyo desde el celular! 🤝"
          : `${equipos.length} ${equipos.length === 1 ? "equipo" : "equipos"}`}
      </h2>
      <motion.ul className="stage__equipos-lista" layout>
        <AnimatePresence>
          {equipos.map((eq) => (
            <motion.li
              key={eq.id}
              className="stage__equipo"
              layout
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
            >
              <div className="stage__equipo-cabecera">
                <span className="stage__equipo-nombre">{eq.nombre}</span>
                <span className="stage__equipo-cuenta">{eq.miembros.length}</span>
              </div>
              {eq.proyecto && <p className="stage__equipo-proyecto">{eq.proyecto}</p>}
              <ul className="stage__equipo-miembros">
                <AnimatePresence>
                  {eq.miembros.map((m) => (
                    <motion.li
                      key={m.id}
                      layout
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0 }}
                    >
                      <Avatar seed={m.id} size={30} titulo={m.nombre} />
                      <span>{m.nombre}</span>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
    </section>
  );
}
