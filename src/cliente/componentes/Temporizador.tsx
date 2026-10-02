// Timer de la ronda de inversión (ticket 06), reutilizable en celular, stage, admin y overlay.
// El servidor manda el `deadline` absoluto y su hora (`ahora` en cada sobre); aquí se dibuja la
// cuenta regresiva con `conexion.ahoraServidor()`, que corrige el desfase del reloj del dispositivo.
// La autoridad del cierre es el servidor (alarma del DO): este timer solo es visual.
// Estilos en línea a propósito: así funciona igual dentro de la ventana Document PiP del overlay.
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import type { Rol } from "../../protocolo";
import { obtenerConexion } from "../conexion/conexion";

/** Últimos segundos en rojo. */
export const SEGUNDOS_URGENTES = 10;

/** Milisegundos que faltan para `deadline` según el reloj del servidor (≥ 0). Se refresca solo. */
export function useRestanteMs(deadline: number | null | undefined, rol: Rol): number {
  const calcular = () =>
    deadline == null ? 0 : Math.max(0, deadline - obtenerConexion(rol).ahoraServidor());
  const [restante, setRestante] = useState(calcular);
  useEffect(() => {
    setRestante(calcular());
    if (deadline == null) return;
    const id = setInterval(() => setRestante(calcular()), 200);
    return () => clearInterval(id);
  }, [deadline, rol]);
  return restante;
}

const TAMANOS = {
  chico: { fontSize: "1.6rem", padding: "0.25rem 0.8rem" },
  mediano: { fontSize: "3rem", padding: "0.4rem 1.2rem" },
  // Escala con el lado menor: en un proyector de 1366×768 no debe empujar nada fuera de pantalla.
  grande: { fontSize: "clamp(3rem, min(8vw, 12vh), 7rem)", padding: "0.3rem 1.6rem" },
} as const;

export function Temporizador({
  deadline,
  rol,
  tamano = "mediano",
  oscuro = false,
}: {
  /** Deadline absoluto (ms, reloj del servidor) que viene en la vista. */
  deadline: number;
  /** Rol de la conexión cuyo reloj corregido se usa ("stage" también para el overlay). */
  rol: Rol;
  tamano?: keyof typeof TAMANOS;
  /** Fondo oscuro (stage/overlay). */
  oscuro?: boolean;
}) {
  const restanteMs = useRestanteMs(deadline, rol);
  const seg = Math.ceil(restanteMs / 1000);
  const urgente = seg <= SEGUNDOS_URGENTES;
  const texto = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, "0")}`;
  const colorNormal = oscuro ? "#75e46f" : "#41bc3a";

  return (
    <motion.div
      role="timer"
      aria-live={urgente ? "assertive" : "off"}
      aria-label={`Quedan ${seg} segundos`}
      // Late cada segundo en la zona roja.
      key={urgente ? `u${seg}` : "normal"}
      initial={urgente && seg > 0 ? { scale: 1.18 } : false}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 15 }}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.4em",
        borderRadius: 999,
        fontWeight: 900,
        fontVariantNumeric: "tabular-nums",
        lineHeight: 1,
        letterSpacing: "-0.02em",
        color: urgente ? "#fff" : colorNormal,
        background: urgente ? "#e5484d" : oscuro ? "rgb(26 22 56 / 0.85)" : "rgb(103 196 98 / 0.12)",
        border: `3px solid ${urgente ? "#e5484d" : colorNormal}`,
        boxShadow: urgente ? "0 0 32px rgb(229 72 77 / 0.6)" : "none",
        transition: "background 0.2s, color 0.2s, border-color 0.2s",
        ...TAMANOS[tamano],
      }}
    >
      <span aria-hidden style={{ fontSize: "0.6em" }}>
        {seg === 0 ? "🔒" : "⏱️"}
      </span>
      {texto}
    </motion.div>
  );
}
