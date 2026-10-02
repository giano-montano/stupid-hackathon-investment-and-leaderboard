// Capa de reacciones flotando (ticket 05). La usan /stage (pantalla del pitch) y /overlay (PiP).
// Escucha el evento `reacciones` (ya agregado por el servidor en ventanas de ~300 ms) y hace subir
// emojis desde abajo. Rendimiento: nunca hay más de `max` emojis en pantalla (se descartan los
// más viejos) y cada lote se convierte en pocas partículas (un "×N" si el lote es grande).
//
// Animación con CSS @keyframes (reacciones-flotantes.css), NO con Motion: en el proyector la
// pestaña que abre el PiP queda tapada por el PPT y Chrome deja de correr su requestAnimationFrame.
// Las animaciones CSS corren en el documento del PiP sin depender de esa pestaña. Cada emoji se
// desmonta con un setTimeout igual a su duración (y la animación termina con opacity 0 por si el
// timer llega tarde).
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Emoji, EventoPayload } from "../../protocolo";
import { useEventos } from "../conexion/hooks";
import "./reacciones-flotantes.css";

interface Particula {
  id: number;
  emoji: Emoji;
  /** Posición horizontal (0-100 %). */
  x: number;
  /** Amplitud del zigzag horizontal en px. */
  deriva: number;
  duracionMs: number;
  escala: number;
  /** Lotes grandes: una sola partícula muestra "×N". */
  etiqueta?: string;
  nacio: number;
}

/** Partículas por emoji y lote antes de resumir con "×N". */
const MAX_POR_EMOJI_Y_LOTE = 3;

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
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const pendientes = timers.current;
    return () => {
      for (const t of pendientes) clearTimeout(t);
      pendientes.clear();
    };
  }, []);

  useEventos("stage", (ev: EventoPayload) => {
    if (ev.tipo === "eventoReseteado") {
      setParticulas([]);
      return;
    }
    if (ev.tipo !== "reacciones") return;
    if (equipoId && ev.equipoId !== equipoId) return;
    const ahora = Date.now();
    const nuevas: Particula[] = [];
    for (const [emoji, n] of Object.entries(ev.conteos) as [Emoji, number][]) {
      const cuantas = Math.min(n, MAX_POR_EMOJI_Y_LOTE);
      for (let i = 0; i < cuantas; i++) {
        nuevas.push({
          id: siguienteId++,
          emoji,
          x: 4 + Math.random() * 88,
          deriva: (10 + Math.random() * 20) * (Math.random() < 0.5 ? -1 : 1),
          duracionMs: Math.round(2200 + Math.random() * 1200),
          escala: 0.8 + Math.random() * 0.6,
          etiqueta: i === 0 && n > MAX_POR_EMOJI_Y_LOTE ? `×${n}` : undefined,
          nacio: ahora,
        });
      }
    }
    if (nuevas.length === 0) return;

    for (const p of nuevas) {
      const t = setTimeout(() => {
        timers.current.delete(t);
        setParticulas((prev) => prev.filter((q) => q.id !== p.id));
      }, p.duracionMs);
      timers.current.add(t);
    }
    setParticulas((prev) => {
      // Poda por edad (por si algún timer se atrasó) y tope de simultáneos.
      const vivas = prev.filter((p) => ahora - p.nacio < p.duracionMs);
      return [...vivas, ...nuevas].slice(-max);
    });
  });

  return (
    <div className="reacciones-flotantes" aria-hidden="true" style={{ fontSize: tamano }}>
      {particulas.map((p) => (
        <span
          key={p.id}
          className="reacciones-flotantes__emoji"
          style={
            {
              left: `${p.x}%`,
              "--deriva": `${p.deriva}px`,
              "--escala": p.escala,
              animationDuration: `${p.duracionMs}ms`,
            } as CSSProperties
          }
        >
          {p.emoji}
          {p.etiqueta && <small className="reacciones-flotantes__etiqueta">{p.etiqueta}</small>}
        </span>
      ))}
    </div>
  );
}
