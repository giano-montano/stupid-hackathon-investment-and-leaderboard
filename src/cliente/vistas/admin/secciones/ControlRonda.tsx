// Control de la ronda de inversión (ticket 06), dentro de la sección Pitch:
// abrir la ronda del equipo que pitcheó, +15 s, cerrar antes y el contador "X/Y invirtieron".
import { useState } from "react";
import { EXTENSION_SEG } from "../../../../protocolo/inversion";
import { Temporizador, useRestanteMs } from "../../../componentes/Temporizador";
import { useConexion } from "../../../conexion/hooks";
import type { VistaAdmin } from "../tipos";

export function ControlRonda({ vista }: { vista: VistaAdmin }) {
  const { enviar } = useConexion("admin");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const ronda = vista.ronda;
  const restanteMs = useRestanteMs(ronda?.deadline, "admin");
  const pitcheando = vista.equipos.find((e) => e.id === vista.pitchActualId && e.estado === "pitcheando");

  async function ejecutar(cmd: Parameters<typeof enviar>[0]) {
    setEnviando(true);
    setError(null);
    const r = await enviar(cmd);
    setEnviando(false);
    if (!r.ok) setError(r.mensaje);
  }

  if (!ronda && !pitcheando) return null;

  return (
    <div className="admin__ronda">
      {ronda ? (
        <>
          <div className="admin__fila admin__ronda-estado">
            <Temporizador deadline={ronda.deadline} rol="admin" tamano="chico" />
            <span className="admin__ronda-contador" title="Asistentes con monto > 0 / conectados con equipo que pueden invertir">
              <strong>
                {ronda.invirtieron}/{ronda.elegibles}
              </strong>{" "}
              invirtieron
            </span>
          </div>
          <div className="admin__fila">
            <button
              className="admin__mini"
              onClick={() => ejecutar({ tipo: "extender" })}
              disabled={enviando || restanteMs <= 0}
            >
              +{EXTENSION_SEG} s
            </button>
            <button
              className="admin__mini admin__mini--peligro"
              onClick={() => ejecutar({ tipo: "cerrarRonda" })}
              disabled={enviando}
            >
              {restanteMs <= 0 ? "Cerrar ya" : "Cerrar ronda"}
            </button>
          </div>
        </>
      ) : (
        <button
          className="boton boton--secundario admin__boton-grande"
          onClick={() => ejecutar({ tipo: "abrirInversion" })}
          disabled={enviando}
        >
          💸 Abrir inversión ({vista.config.duracionRondaSeg} s)
        </button>
      )}
      {error && <p className="error-texto">{error}</p>}
    </div>
  );
}

/** Resumen sin montos de la última ronda cerrada (entre pitches). */
export function ResumenUltimaRonda({ vista }: { vista: VistaAdmin }) {
  const t = vista.ultimaRonda;
  if (!t) return null;
  return (
    <p className="admin__suave">
      🔒 Última ronda: <strong>{t.nombre}</strong> · {t.inversores} {t.inversores === 1 ? "inversor" : "inversores"}
      {t.goldenTickets > 0 && ` · ${t.goldenTickets} Golden`}
    </p>
  );
}
