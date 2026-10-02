// Capa de reacciones flotando (ticket 05). La usan /stage (pantalla del pitch) y /overlay (PiP).
// Escucha el evento `reacciones` (ya agregado por el servidor en ventanas de ~300 ms) y hace subir
// emojis desde abajo. Rendimiento: nunca hay más de `max` emojis en pantalla (se descartan los
// más viejos) y cada lote se convierte en pocas partículas (un "×N" si el lote es grande).
//
// Se anima solo `opacity` y `transform` (Motion los delega a WAAPI): sigue fluido dentro de la
// ventana PiP aunque la pestaña que la abrió quede tapada por el PPT.
import { motion } from "motion/react";
import { useCallback, useState } from "react";
import type { Emoji, EventoPayload } from "../../protocolo";
import { useEventos } from "../conexion/hooks";
import "./reacciones-flotantes.css";

interface Particula {
  id: number;
  emoji: Emoji;
  /** Posición horizontal (0-100 %). */
  x: number;
  /** Deriva horizontal en px durante la subida. */
  deriva: number;
  duracion: number;
  escala: number;
  /** Lotes grandes: una sola partícula muestra "×N". */
  etiqueta?: string;
  nacio: number;
}

/** Partículas por emoji y lote antes de resumir con "×N". */
const MAX_POR_EMOJI_Y_LOTE = 3;
const VIDA_MAX_MS = 5000;

let siguienteId = 1;

export function ReaccionesFlotantes({
  max = 40,
  tamano = "3rem",
  equipoId,
}: {
  /** Tope de emojis simultáneos en pantalla. */
  max?: number;
  /** Tamaño base del emoji (CSS). */
  tamano?: string;
  /** Si se pasa, ignora reacciones de otros equipos. */
  equipoId?: string | null;
}) {
  const [particulas, setParticulas] = useState<Particula[]>([]);

  useEventos("stage", (ev: EventoPayload) => {
    if (ev.tipo === "eventoReseteado") {
      setParticulas([]);
      return;
    }
    if (ev.tipo !== "reacciones") return;
    if (equipoId && ev.equipoId !== equipoId) return;
    const ahora = performance.now();
    const nuevas: Particula[] = [];
    for (const [emoji, n] of Object.entries(ev.conteos) as [Emoji, number][]) {
      const cuantas = Math.min(n, MAX_POR_EMOJI_Y_LOTE);
      for (let i = 0; i < cuantas; i++) {
        nuevas.push({
          id: siguienteId++,
          emoji,
          x: 4 + Math.random() * 88,
          deriva: (Math.random() - 0.5) * 80,
          duracion: 2.2 + Math.random() * 1.2,
          escala: 0.8 + Math.random() * 0.6,
          etiqueta: i === 0 && n > MAX_POR_EMOJI_Y_LOTE ? `×${n}` : undefined,
          nacio: ahora,
        });
      }
    }
    if (nuevas.length === 0) return;
    setParticulas((prev) => {
      // Poda por edad (por si alguna animación no avisó al terminar) y tope de simultáneos.
      const vivas = prev.filter((p) => ahora - p.nacio < VIDA_MAX_MS);
      return [...vivas, ...nuevas].slice(-max);
    });
  });

  const quitar = useCallback((id: number) => {
    setParticulas((prev) => prev.filter((p) => p.id !== id));
  }, []);

  return (
    <div className="reacciones-flotantes" aria-hidden="true" style={{ fontSize: tamano }}>
      {particulas.map((p) => (
        <motion.span
          key={p.id}
          className="reacciones-flotantes__emoji"
          style={{ left: `${p.x}%` }}
          initial={{ opacity: 0, transform: `translate(0px, 0cqh) scale(${p.escala * 0.4})` }}
          animate={{
            opacity: [0, 1, 1, 0],
            transform: [
              `translate(0px, 0cqh) scale(${p.escala * 0.4})`,
              `translate(${p.deriva * 0.3}px, -25cqh) scale(${p.escala * 1.15})`,
              `translate(${p.deriva * 0.7}px, -70cqh) scale(${p.escala})`,
              `translate(${p.deriva}px, -105cqh) scale(${p.escala * 0.9})`,
            ],
          }}
          transition={{ duration: p.duracion, ease: "easeOut", times: [0, 0.15, 0.7, 1] }}
          onAnimationComplete={() => quitar(p.id)}
        >
          {p.emoji}
          {p.etiqueta && <small className="reacciones-flotantes__etiqueta">{p.etiqueta}</small>}
        </motion.span>
      ))}
    </div>
  );
}
