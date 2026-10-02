// "Nuestro proyecto" de cada equipo (ticket 09): el organizador edita links y descripción siempre,
// también después de la ventana de 7 días de los miembros.
import { useState, type FormEvent } from "react";
import { useConexion } from "../../../conexion/hooks";
import { DESCRIPCION_MAX } from "../../../../motor/features/proyecto/reglas";
import type { VistaAdmin } from "../tipos";
import "./proyectos.css";

type Proyecto = VistaAdmin["proyectos"][string];
const CAMPOS = [
  { campo: "github", etiqueta: "GitHub" },
  { campo: "slides", etiqueta: "Slides" },
  { campo: "video", etiqueta: "Video" },
] as const;

function fecha(ms: number): string {
  return new Date(ms - 1).toLocaleString("es-PE", { timeZone: "America/Lima", dateStyle: "medium", timeStyle: "short" });
}

export function SeccionProyectos({ vista }: { vista: VistaAdmin }) {
  const [editando, setEditando] = useState<string | null>(null);
  const vacio: Proyecto = { links: { github: null, slides: null, video: null }, descripcion: "" };

  return (
    <section className="admin__seccion">
      <h2>
        Proyectos{" "}
        <span className="admin__suave">
          · los miembros editan hasta el {fecha(vista.proyectoVentana.editableHasta)} (Lima)
        </span>
      </h2>
      {vista.equipos.length === 0 && <p className="admin__suave">Aún no hay equipos.</p>}
      <ul className="admin__personas">
        {vista.equipos.map((eq) => {
          const p = vista.proyectos[eq.id] ?? vacio;
          return (
            <li key={eq.id} className="admin__proyecto">
              <div className="admin__persona">
                <span className="admin__persona-nombre">
                  {eq.nombre}
                  {eq.proyecto && <span className="admin__suave"> · {eq.proyecto}</span>}
                </span>
                <span className="admin__acciones">
                  {CAMPOS.map((c) =>
                    p.links[c.campo] ? (
                      <a key={c.campo} href={p.links[c.campo]!} target="_blank" rel="noreferrer noopener">
                        {c.etiqueta}
                      </a>
                    ) : (
                      <span key={c.campo} title="Falta">
                        <s>{c.etiqueta}</s>
                      </span>
                    ),
                  )}
                  <button
                    className="admin__mini"
                    type="button"
                    onClick={() => setEditando(editando === eq.id ? null : eq.id)}
                  >
                    {editando === eq.id ? "Cerrar" : "Editar"}
                  </button>
                </span>
              </div>
              {p.descripcion && editando !== eq.id && <p className="admin__suave admin__proyecto-desc">“{p.descripcion}”</p>}
              {editando === eq.id && (
                <FormularioProyecto key={eq.id} equipoId={eq.id} proyecto={p} alGuardar={() => setEditando(null)} />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function FormularioProyecto({
  equipoId,
  proyecto,
  alGuardar,
}: {
  equipoId: string;
  proyecto: Proyecto;
  alGuardar: () => void;
}) {
  const { enviar } = useConexion("admin");
  const [links, setLinks] = useState({
    github: proyecto.links.github ?? "",
    slides: proyecto.links.slides ?? "",
    video: proyecto.links.video ?? "",
  });
  const [descripcion, setDescripcion] = useState(proyecto.descripcion);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar(ev: FormEvent) {
    ev.preventDefault();
    setGuardando(true);
    setError(null);
    const r = await enviar({ tipo: "editarProyecto", equipoId, links, descripcion });
    setGuardando(false);
    if (r.ok) alGuardar();
    else setError(r.mensaje);
  }

  return (
    <form className="admin__proyecto-form" onSubmit={guardar}>
      {CAMPOS.map((c) => (
        <input
          key={c.campo}
          className="campo"
          placeholder={`Link de ${c.etiqueta}`}
          aria-label={`Link de ${c.etiqueta}`}
          value={links[c.campo]}
          onChange={(e) => setLinks((v) => ({ ...v, [c.campo]: e.target.value }))}
        />
      ))}
      <input
        className="campo"
        placeholder={`Descripción en una línea (máx. ${DESCRIPCION_MAX})`}
        aria-label="Descripción"
        maxLength={DESCRIPCION_MAX}
        value={descripcion}
        onChange={(e) => setDescripcion(e.target.value)}
      />
      {error && <p className="error-texto">{error}</p>}
      <div className="admin__fila">
        <button className="boton boton--secundario" type="submit" disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar proyecto"}
        </button>
      </div>
    </form>
  );
}
