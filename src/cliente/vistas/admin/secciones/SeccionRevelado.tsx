// Revelado (ticket 08): botón "Revelar" y avance paso a paso (respaldo del teclado del /stage).
import { useState } from "react";
import { useConexion } from "../../../conexion/hooks";
import type { VistaAdmin } from "../tipos";

const formatoMonto = (n: number) => `$${n.toLocaleString("en-US")}`;

export function SeccionRevelado({ vista }: { vista: VistaAdmin }) {
  const { enviar } = useConexion("admin");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const r = vista.revelado;
  const pendientes = vista.equipos.filter((e) => e.estado === "pendiente").length;
  const hayActivo = Boolean(vista.pitchActualId);

  async function ejecutar(cmd: Parameters<typeof enviar>[0]) {
    setEnviando(true);
    setError(null);
    const res = await enviar(cmd);
    setEnviando(false);
    if (!res.ok) setError(res.mensaje);
  }

  async function revelar() {
    const aviso = pendientes > 0 ? `\n\nOjo: ${pendientes} equipo(s) aún no pitchean y quedarán fuera del ranking.` : "";
    if (!confirm(`¿Empezar el revelado? Ya no se podrán hacer más pitches.${aviso}`)) return;
    await ejecutar({ tipo: "iniciarRevelado" });
  }

  return (
    <section className="admin__seccion">
      <div className="admin__seccion-cabecera">
        <h2>Revelado 🏆</h2>
        {r && (
          <span className="admin__suave">
            {vista.fase === "revelado" ? "Terminado" : `Paso ${r.paso} de ${r.totalPasos}`}
          </span>
        )}
      </div>

      {!r ? (
        <>
          <p className="admin__suave">
            {vista.equiposParaRevelar} {vista.equiposParaRevelar === 1 ? "equipo" : "equipos"} con ronda cerrada
            {pendientes > 0 && ` · ${pendientes} sin pitchear`}. Proyecta /stage desde <strong>este mismo navegador</strong>{" "}
            (con tu sesión de admin): ahí el MC avanza con espacio o flechas
            {pendientes > 0 ? " (con equipos pendientes, el «Revelar» solo está aquí)" : " y aparece «Revelar»"}. En
            otro navegador /stage solo muestra, no controla.
          </p>
          <button
            className="boton admin__boton-grande"
            onClick={revelar}
            disabled={enviando || hayActivo || vista.equiposParaRevelar === 0}
          >
            🏆 Revelar
          </button>
          {hayActivo && <p className="admin__suave">Termina el pitch/ronda en curso primero.</p>}
        </>
      ) : (
        <>
          {vista.fase === "revelando" && (
            <button
              className="boton admin__boton-grande"
              onClick={() => ejecutar({ tipo: "siguientePaso" })}
              disabled={enviando}
            >
              ▶ Siguiente paso
            </button>
          )}
          {vista.fase === "revelado" && (
            <div className="admin__fila">
              <span>
                Recap: <strong>{vista.recapPublicado ? "publicado ✅" : "sin publicar"}</strong>
              </span>
              <button
                className={`admin__mini${vista.recapPublicado ? " admin__mini--peligro" : ""}`}
                onClick={() => ejecutar({ tipo: "publicarRecap", publicar: !vista.recapPublicado })}
                disabled={enviando}
              >
                {vista.recapPublicado ? "Despublicar" : "Publicar recap"}
              </button>
              {vista.recapPublicado && (
                <a href="/recap" target="_blank" rel="noreferrer">
                  Ver ↗
                </a>
              )}
            </div>
          )}
          {r.revelados.length > 0 && (
            <ol className="admin__lista-revelado">
              {[...r.revelados].reverse().map((p) => (
                <li key={p.equipoId}>
                  <strong>#{p.posicion}</strong> {p.nombre} · {formatoMonto(p.total)} · {p.inversores} inv.
                </li>
              ))}
            </ol>
          )}
        </>
      )}
      {error && <p className="error-texto">{error}</p>}
    </section>
  );
}
