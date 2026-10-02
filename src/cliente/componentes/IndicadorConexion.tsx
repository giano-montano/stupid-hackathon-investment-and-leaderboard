// Aviso flotante de "Reconectando…" cuando el WebSocket se cae.
import type { EstadoSocket } from "../conexion/conexion";

export function IndicadorConexion({ estado }: { estado: EstadoSocket }) {
  if (estado === "abierto") return null;
  return (
    <div
      role="status"
      style={{
        position: "fixed",
        top: 12,
        left: "50%",
        transform: "translateX(-50%)",
        background: "var(--indigo)",
        color: "var(--texto-claro)",
        padding: "6px 14px",
        borderRadius: 999,
        fontSize: 14,
        fontWeight: 600,
        zIndex: 1000,
        boxShadow: "var(--sombra)",
      }}
    >
      {estado === "conectando" ? "Conectando…" : "Reconectando…"}
    </div>
  );
}
