// Lista en vivo de asistentes con avatar y estado de conexión; expulsar y fusionar duplicados.
import { useState } from "react";
import { Avatar } from "../../../componentes/Avatar";
import { useConexion } from "../../../conexion/hooks";
import type { PersonaAdmin, VistaAdmin } from "../tipos";

export function SeccionAsistentes({ vista }: { vista: VistaAdmin }) {
  const { enviar } = useConexion("admin");
  const [error, setError] = useState<string | null>(null);
  const [fusionando, setFusionando] = useState<string | null>(null);
  const [soloConectados, setSoloConectados] = useState(false);

  const personas = vista.personas;
  const conectados = personas.filter((p) => p.conectado).length;
  const visibles = soloConectados ? personas.filter((p) => p.conectado) : personas;

  async function expulsar(p: PersonaAdmin) {
    if (!confirm(`¿Expulsar a ${p.nombre}? Se borran su cuenta y sus inversiones (su equipo se queda).`)) return;
    setError(null);
    const r = await enviar({ tipo: "expulsar", personaId: p.id });
    if (!r.ok) setError(r.mensaje);
  }

  async function fusionar(duplicado: PersonaAdmin, originalId: string) {
    const original = personas.find((p) => p.id === originalId);
    if (!original) return;
    if (
      !confirm(
        `¿Fusionar "${duplicado.nombre}" dentro de "${original.nombre}"? ` +
          `"${duplicado.nombre}" desaparece y sus inversiones se borran.`,
      )
    ) {
      return;
    }
    setError(null);
    const r = await enviar({ tipo: "fusionar", duplicadoId: duplicado.id, originalId });
    if (r.ok) setFusionando(null);
    else setError(r.mensaje);
  }

  return (
    <section className="admin__seccion">
      <div className="admin__seccion-cabecera">
        <h2>
          Asistentes <span className="admin__suave">· {conectados} conectados / {personas.length} registrados</span>
        </h2>
        <label className="admin__check">
          <input type="checkbox" checked={soloConectados} onChange={(e) => setSoloConectados(e.target.checked)} />
          Solo conectados
        </label>
      </div>
      {error && <p className="error-texto">{error}</p>}
      {visibles.length === 0 && <p className="admin__suave">Nadie todavía. Proyecta el QR del /stage.</p>}
      <ul className="admin__personas">
        {visibles.map((p) => (
          <li key={p.id} className="admin__persona">
            <div className="admin__persona-avatar">
              <Avatar seed={p.id} size={40} titulo={p.nombre} />
              <span
                className={`admin__punto ${p.conectado ? "admin__punto--on" : ""}`}
                title={p.conectado ? "Conectado" : "Desconectado"}
              />
            </div>
            <span className="admin__persona-nombre">{p.nombre}</span>
            {fusionando === p.id ? (
              <span className="admin__fusion">
                es duplicado de
                <select
                  className="admin__select"
                  defaultValue=""
                  onChange={(e) => e.target.value && fusionar(p, e.target.value)}
                >
                  <option value="" disabled>
                    elige la original…
                  </option>
                  {personas
                    .filter((o) => o.id !== p.id)
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.nombre}
                      </option>
                    ))}
                </select>
                <button className="admin__mini" onClick={() => setFusionando(null)}>
                  Cancelar
                </button>
              </span>
            ) : (
              <span className="admin__acciones">
                <button
                  className="admin__mini"
                  onClick={() => setFusionando(p.id)}
                  disabled={personas.length < 2}
                >
                  Fusionar…
                </button>
                <button className="admin__mini admin__mini--peligro" onClick={() => expulsar(p)}>
                  Expulsar
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
