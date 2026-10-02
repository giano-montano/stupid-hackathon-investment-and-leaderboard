// Recap público (/recap). Usa HTTP GET /api/recap, sin WebSocket. Ticket 10.
import { Logo } from "../../componentes/Logo";

export default function VistaRecap() {
  return (
    <div className="centrado">
      <div>
        <Logo alto={72} />
        <h1 style={{ color: "var(--indigo)" }}>Pronto</h1>
      </div>
    </div>
  );
}
