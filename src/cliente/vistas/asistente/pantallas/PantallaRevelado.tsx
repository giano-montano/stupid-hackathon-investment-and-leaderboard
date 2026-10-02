// Revelado en el celular (ticket 08): posición de mi equipo cuando se revela y, al terminar,
// mis stats (total efectivo invertido y "mejor inversión"). Todo viene ya filtrado del servidor.
import { motion } from "motion/react";
import type { VistaAsistente, Yo } from "../tipos";
import { formatoMonto } from "../inversion/PanelInversion";

type Revelado = NonNullable<VistaAsistente["revelado"]>;

const MEDALLA: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

export function PantallaRevelado({
  revelado: r,
  yo,
  tengoEquipo,
  recapPublicado,
  alAbrirProyecto,
}: {
  revelado: Revelado;
  yo: Yo;
  tengoEquipo: boolean;
  recapPublicado: boolean;
  /** Abre "Nuestro proyecto" (links del recap). */
  alAbrirProyecto?: () => void;
}) {
  return (
    <main className="asistente__pantalla">
      <p className="asistente__etiqueta">🏆 Revelado</p>

      {r.miPuesto ? (
        <motion.div
          key={r.miPuesto.posicion}
          className="asistente__tarjeta asistente-rev__puesto"
          initial={{ opacity: 0, scale: 0.6, rotate: -6 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 220, damping: 12 }}
        >
          <span className="asistente-rev__medalla">{MEDALLA[r.miPuesto.posicion] ?? "🏅"}</span>
          <h1 className="asistente__titulo">Tu equipo quedó #{r.miPuesto.posicion}</h1>
          <p className="asistente__subtitulo">
            {formatoMonto(r.miPuesto.total)} recibidos · de {r.totalEquipos} equipos
          </p>
        </motion.div>
      ) : (
        <div className="asistente__tarjeta">
          <h1 className="asistente__titulo">{r.terminado ? "¡Se acabó!" : "🥁 Mira la pantalla…"}</h1>
          <p className="asistente__subtitulo">
            {r.terminado
              ? tengoEquipo
                ? "Tu equipo no entró al ranking."
                : `Gracias por venir, ${yo.nombre} 💚`
              : tengoEquipo
                ? "Tu equipo aún no aparece. ¿Será el podio? 👀"
                : "Revelando el ranking, de último a primero."}
          </p>
        </div>
      )}

      {r.ganador && !(r.miPuesto?.posicion === 1) && (
        <p className="asistente__aviso">
          🥇 Ganó <strong>{r.ganador.nombre}</strong>
          {r.ganador.proyecto && ` con “${r.ganador.proyecto}”`}
        </p>
      )}

      {r.stats && (
        <motion.div
          className="asistente__tarjeta asistente-rev__stats"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <p className="asistente__etiqueta">Tus stats</p>
          <p>
            Invertiste <strong>{formatoMonto(r.stats.totalInvertido)}</strong> en total 💸
          </p>
          <p>
            {r.stats.mejorInversion ? (
              <>
                Tu mejor inversión fue en <strong>{r.stats.mejorInversion.nombre}</strong> (#
                {r.stats.mejorInversion.posicion}) {r.stats.mejorInversion.posicion === 1 ? "🧠" : "📈"}
              </>
            ) : (
              "No invertiste en nadie… ¿ahorrando? 🐷"
            )}
          </p>
        </motion.div>
      )}

      {recapPublicado && (
        <a className="boton" href="/recap">
          📸 Ver el recap
        </a>
      )}
      {r.terminado && alAbrirProyecto && (
        <button className="asistente__enlace" type="button" onClick={alAbrirProyecto}>
          Agregar links de nuestro proyecto (GitHub, slides, video)
        </button>
      )}
    </main>
  );
}
