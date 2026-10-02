// Control del pitch (ticket 04): equipo pitcheando ahora y botón "Iniciar pitch" del siguiente.
// Ronda de inversión (06): abrir, +15 s, cerrar y "X/Y invirtieron" viven en ControlRonda.tsx.
import { useState } from "react";
import { Avatar } from "../../../componentes/Avatar";
import { useConexion } from "../../../conexion/hooks";
import type { VistaAdmin } from "../tipos";
import { ControlRonda, ResumenUltimaRonda } from "./ControlRonda";

export function SeccionPitch({ vista }: { vista: VistaAdmin }) {
  const { enviar } = useConexion("admin");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const actual = vista.equipos.find((e) => e.id === vista.pitchActualId) ?? null;
  const siguiente = vista.equipos.find((e) => e.id === vista.siguienteEquipoId) ?? null;
  const total = vista.equipos.length;
  const hechos = vista.equipos.filter((e) => e.estado === "cerrado").length;
  /** Tras iniciar el revelado ya no se puede pitchear (el motor lo rechaza): no ofrecer el botón. */
  const revelando = vista.fase === "revelando" || vista.fase === "revelado";

  async function ejecutar(cmd: Parameters<typeof enviar>[0]) {
    setEnviando(true);
    setError(null);
    const r = await enviar(cmd);
    setEnviando(false);
    if (!r.ok) setError(r.mensaje);
  }

  async function iniciar() {
    if (!siguiente) return;
    if (
      vista.fase === "lobby" &&
      !confirm(`¿Iniciar el primer pitch con "${siguiente.nombre}"? Desde ahora nadie podrá cambiarse de equipo.`)
    ) {
      return;
    }
    await ejecutar({ tipo: "iniciarPitch", equipoId: siguiente.id });
  }

  async function cancelar() {
    if (!actual) return;
    if (!confirm(`¿Cancelar el pitch de "${actual.nombre}"? Vuelve a quedar pendiente.`)) return;
    await ejecutar({ tipo: "cancelarPitch" });
  }

  return (
    <section className="admin__seccion admin__seccion--pitch">
      <div className="admin__seccion-cabecera">
        <h2>Pitch</h2>
        <span className="admin__suave">
          {hechos}/{total} pitchearon
        </span>
      </div>

      {actual ? (
        <div className="admin__pitch-actual">
          <p className="admin__etiqueta">{actual.estado === "invirtiendo" ? "Ronda abierta" : "Pitcheando ahora 🗣️"}</p>
          <p className="admin__pitch-nombre">{actual.nombre}</p>
          {actual.proyecto && <p className="admin__suave">{actual.proyecto}</p>}
          <div className="admin__avatares">
            {actual.miembros.map((m) => (
              <Avatar key={m.id} seed={m.id} size={28} titulo={m.nombre} />
            ))}
          </div>
          <ControlRonda vista={vista} />
          <div className="admin__fila">
            {actual.estado === "pitcheando" && (
              <button className="admin__mini" onClick={cancelar} disabled={enviando}>
                Cancelar pitch
              </button>
            )}
          </div>
        </div>
      ) : siguiente && !revelando ? (
        <div className="admin__pitch-actual">
          <ResumenUltimaRonda vista={vista} />
          <p className="admin__etiqueta">Siguiente</p>
          <p className="admin__pitch-nombre">{siguiente.nombre}</p>
          {siguiente.proyecto && <p className="admin__suave">{siguiente.proyecto}</p>}
          <button className="boton admin__boton-grande" onClick={iniciar} disabled={enviando}>
            ▶ Iniciar pitch
          </button>
        </div>
      ) : (
        <>
          {revelando && <ResumenUltimaRonda vista={vista} />}
          <p className="admin__suave">
            {revelando
              ? "Los pitches terminaron: ya empezó el revelado. 🏆"
              : total === 0
                ? "Aún no hay equipos."
                : "Todos los equipos ya pitchearon. 🎉"}
          </p>
        </>
      )}
      {error && <p className="error-texto">{error}</p>}
    </section>
  );
}
