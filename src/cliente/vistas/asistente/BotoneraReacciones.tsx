// Botonera de reacciones del celular (ticket 05). Se monta en la tarjeta del pitch (también para
// el equipo que pitchea). Feedback táctil: vibración corta si existe + emoji que sube del botón.
// El servidor descarta en silencio lo que pase de ~5/s; aquí se aplica el mismo límite para no
// gastar red en toques que se descartarían.
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useRef, useState } from "react";
import type { Emoji } from "../../../protocolo";
import { EMOJIS } from "../../../motor/features/reacciones/estado";
import { useConexion } from "../../conexion/hooks";
import "./reacciones.css";

const MAX_POR_SEGUNDO = 5;
const MAX_ESTALLIDOS = 12;

interface Estallido {
  id: number;
  emoji: Emoji;
  x: number;
}

let siguienteId = 1;

export function BotoneraReacciones() {
  const { enviar, estadoSocket } = useConexion("asistente");
  const recientes = useRef<number[]>([]);
  const [estallidos, setEstallidos] = useState<Estallido[]>([]);

  const reaccionar = useCallback(
    (emoji: Emoji, indice: number) => {
      const ahora = performance.now();
      recientes.current = recientes.current.filter((t) => ahora - t < 1000);
      if (recientes.current.length >= MAX_POR_SEGUNDO) {
        navigator.vibrate?.([8, 30, 8]);
        return;
      }
      recientes.current.push(ahora);
      navigator.vibrate?.(15);
      // Columna del botón (grid de 4) -> posición horizontal del estallido.
      const x = ((indice % 4) + 0.5) * 25 + (Math.random() - 0.5) * 10;
      setEstallidos((prev) => [...prev, { id: siguienteId++, emoji, x }].slice(-MAX_ESTALLIDOS));
      void enviar({ tipo: "reaccionar", emoji });
    },
    [enviar],
  );

  const quitar = useCallback((id: number) => setEstallidos((prev) => prev.filter((e) => e.id !== id)), []);

  return (
    <div className="reacciones">
      <p className="reacciones__titulo">Reacciona 👇</p>
      <div className="reacciones__estallidos" aria-hidden="true">
        <AnimatePresence>
          {estallidos.map((e) => (
            <motion.span
              key={e.id}
              className="reacciones__estallido"
              style={{ left: `${e.x}%` }}
              initial={{ opacity: 1, y: 0, scale: 0.6 }}
              animate={{ opacity: 0, y: -90, scale: 1.4 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              onAnimationComplete={() => quitar(e.id)}
            >
              {e.emoji}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
      <div className="reacciones__grilla">
        {EMOJIS.map((emoji, i) => (
          <motion.button
            key={emoji}
            type="button"
            className="reacciones__boton"
            whileTap={{ scale: 0.82 }}
            transition={{ type: "spring", stiffness: 500, damping: 18 }}
            onClick={() => reaccionar(emoji, i)}
            disabled={estadoSocket !== "abierto"}
            aria-label={`Reaccionar ${emoji}`}
          >
            {emoji}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
