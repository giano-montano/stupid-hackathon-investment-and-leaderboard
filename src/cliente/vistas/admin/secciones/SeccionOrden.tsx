// Equipos y orden de pitches (ticket 04): arrastrar o ↑/↓, aleatorio, iniciar pitch,
// editar nombre/proyecto, eliminar equipo y mover personas entre equipos.
import { useState, type FormEvent } from "react";
import { Avatar } from "../../../componentes/Avatar";
import { useConexion } from "../../../conexion/hooks";
import type { VistaAdmin } from "../tipos";

const SIN = "__sin_equipo__";

type EquipoAdmin = VistaAdmin["equipos"][number];

const ESTADOS: Record<EquipoAdmin["estado"], string> = {
  pendiente: "Pendiente",
  pitcheando: "Pitcheando",
  invirtiendo: "Invirtiendo",
  cerrado: "Cerrado",
};

export function SeccionOrden({ vista }: { vista: VistaAdmin }) {
  const { enviar } = useConexion("admin");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);
  const [abierto, setAbierto] = useState<string | null>(null);
  const [editando, setEditando] = useState<string | null>(null);

  const equipos = vista.equipos;
  const sinEquipo = vista.personas.filter((p) => !p.equipoId);
  const hayActivo = vista.pitchActualId !== null;
  const revelando = vista.fase === "revelando" || vista.fase === "revelado";

  async function ejecutar(cmd: Parameters<typeof enviar>[0]) {
    setEnviando(true);
    setError(null);
    const r = await enviar(cmd);
    setEnviando(false);
    if (!r.ok) setError(r.mensaje);
    return r.ok;
  }

  function reordenar(ids: string[]) {
    void ejecutar({ tipo: "ordenar", equipoIds: ids });
  }

  function mover(desde: number, hasta: number) {
    if (hasta < 0 || hasta >= equipos.length || desde === hasta) return;
    const ids = equipos.map((e) => e.id);
    const [x] = ids.splice(desde, 1);
    ids.splice(hasta, 0, x);
    reordenar(ids);
  }

  function soltarSobre(destinoId: string) {
    const origen = arrastrando;
    setArrastrando(null);
    setSobre(null);
    if (!origen || origen === destinoId) return;
    mover(
      equipos.findIndex((e) => e.id === origen),
      equipos.findIndex((e) => e.id === destinoId),
    );
  }

  async function aleatorio() {
    if (!confirm("¿Barajar el orden de los equipos que aún no pitchearon?")) return;
    await ejecutar({ tipo: "ordenAleatorio" });
  }

  async function iniciar(eq: EquipoAdmin) {
    const aviso =
      vista.fase === "lobby" ? " Desde ahora nadie podrá cambiarse de equipo por su cuenta." : "";
    if (!confirm(`¿Iniciar el pitch de "${eq.nombre}"?${aviso}`)) return;
    await ejecutar({ tipo: "iniciarPitch", equipoId: eq.id });
  }

  async function eliminar(eq: EquipoAdmin) {
    const extra = eq.miembros.length ? ` Sus ${eq.miembros.length} miembros quedarán sin equipo.` : "";
    if (!confirm(`¿Eliminar el equipo "${eq.nombre}"?${extra}`)) return;
    await ejecutar({ tipo: "eliminarEquipo", equipoId: eq.id });
  }

  async function moverPersona(personaId: string, equipoId: string) {
    await ejecutar({ tipo: "mover", personaId, equipoId: equipoId === SIN ? null : equipoId });
  }

  function selectorEquipo(personaId: string, actual: string | null) {
    return (
      <select
        className="admin__select"
        value=""
        disabled={enviando}
        onChange={(e) => e.target.value && moverPersona(personaId, e.target.value)}
        aria-label="Mover a otro equipo"
      >
        <option value="" disabled hidden>
          Mover a…
        </option>
        {equipos
          .filter((eq) => eq.id !== actual)
          .map((eq) => (
            <option key={eq.id} value={eq.id}>
              {eq.nombre}
            </option>
          ))}
        {actual && <option value={SIN}>(sin equipo)</option>}
      </select>
    );
  }

  return (
    <section className="admin__seccion">
      <div className="admin__seccion-cabecera">
        <h2>
          Equipos y orden <span className="admin__suave">· {equipos.length}</span>
        </h2>
        <button className="admin__mini" onClick={aleatorio} disabled={enviando || equipos.length < 2}>
          🎲 Aleatorio
        </button>
      </div>
      <p className="admin__suave admin__ayuda">Arrastra los equipos (o usa ↑/↓) para definir el orden de pitches.</p>
      {error && <p className="error-texto">{error}</p>}
      {equipos.length === 0 && <p className="admin__suave">Todavía no hay equipos.</p>}

      <ol className="admin__equipos">
        {equipos.map((eq, i) => {
          const esSiguiente = eq.id === vista.siguienteEquipoId;
          const clases = [
            "admin__equipo",
            `admin__equipo--${eq.estado}`,
            arrastrando === eq.id ? "admin__equipo--arrastrando" : "",
            sobre === eq.id && arrastrando !== eq.id ? "admin__equipo--sobre" : "",
          ].join(" ");
          return (
            <li
              key={eq.id}
              className={clases}
              draggable={editando !== eq.id}
              onDragStart={(e) => {
                setArrastrando(eq.id);
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", eq.id);
              }}
              onDragEnd={() => {
                setArrastrando(null);
                setSobre(null);
              }}
              onDragOver={(e) => {
                if (!arrastrando) return;
                e.preventDefault();
                if (sobre !== eq.id) setSobre(eq.id);
              }}
              onDrop={(e) => {
                e.preventDefault();
                soltarSobre(eq.id);
              }}
            >
              <div className="admin__equipo-fila">
                <span className="admin__asa" title="Arrastrar">⠿</span>
                <span className="admin__equipo-num">{i + 1}</span>
                <div className="admin__equipo-info">
                  <span className="admin__equipo-nombre">
                    {eq.nombre} <span className="admin__codigo">{eq.codigo}</span>
                  </span>
                  <span className="admin__suave admin__equipo-proyecto">
                    {eq.proyecto || "sin proyecto"} · {eq.miembros.length}{" "}
                    {eq.miembros.length === 1 ? "miembro" : "miembros"}
                  </span>
                </div>
                <span className={`admin__estado admin__estado--${eq.estado}`}>{ESTADOS[eq.estado]}</span>
                <span className="admin__acciones">
                  <button className="admin__mini" onClick={() => mover(i, i - 1)} disabled={enviando || i === 0} title="Subir">
                    ↑
                  </button>
                  <button
                    className="admin__mini"
                    onClick={() => mover(i, i + 1)}
                    disabled={enviando || i === equipos.length - 1}
                    title="Bajar"
                  >
                    ↓
                  </button>
                  {eq.estado === "pendiente" && !hayActivo && !revelando && (
                    <button
                      className={`admin__mini ${esSiguiente ? "admin__mini--principal" : ""}`}
                      onClick={() => iniciar(eq)}
                      disabled={enviando}
                    >
                      ▶ Iniciar pitch
                    </button>
                  )}
                  <button className="admin__mini" onClick={() => setAbierto(abierto === eq.id ? null : eq.id)}>
                    {abierto === eq.id ? "Cerrar" : "Gestionar"}
                  </button>
                </span>
              </div>

              {abierto === eq.id && (
                <div className="admin__equipo-detalle">
                  {editando === eq.id ? (
                    <FormEditar
                      equipo={eq}
                      enviando={enviando}
                      alGuardar={async (nombre, proyecto) => {
                        if (await ejecutar({ tipo: "editarEquipo", equipoId: eq.id, nombre, proyecto })) setEditando(null);
                      }}
                      alCancelar={() => setEditando(null)}
                    />
                  ) : (
                    <div className="admin__fila">
                      <button className="admin__mini" onClick={() => setEditando(eq.id)}>
                        ✏️ Editar nombre/proyecto
                      </button>
                      <button
                        className="admin__mini admin__mini--peligro"
                        onClick={() => eliminar(eq)}
                        disabled={enviando || eq.estado === "pitcheando" || eq.estado === "invirtiendo"}
                      >
                        Eliminar equipo
                      </button>
                    </div>
                  )}
                  {eq.miembros.length === 0 && <p className="admin__suave">Sin miembros.</p>}
                  <ul className="admin__personas">
                    {eq.miembros.map((m) => (
                      <li key={m.id} className="admin__persona">
                        <Avatar seed={m.id} size={28} titulo={m.nombre} />
                        <span className="admin__persona-nombre">{m.nombre}</span>
                        {selectorEquipo(m.id, eq.id)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {sinEquipo.length > 0 && (
        <div className="admin__sin-equipo">
          <h3>Sin equipo · {sinEquipo.length}</h3>
          <ul className="admin__personas">
            {sinEquipo.map((p) => (
              <li key={p.id} className="admin__persona">
                <Avatar seed={p.id} size={28} titulo={p.nombre} />
                <span className="admin__persona-nombre">{p.nombre}</span>
                {equipos.length > 0 && selectorEquipo(p.id, null)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function FormEditar({
  equipo,
  enviando,
  alGuardar,
  alCancelar,
}: {
  equipo: EquipoAdmin;
  enviando: boolean;
  alGuardar: (nombre: string, proyecto: string) => void;
  alCancelar: () => void;
}) {
  const [nombre, setNombre] = useState(equipo.nombre);
  const [proyecto, setProyecto] = useState(equipo.proyecto);

  function guardar(ev: FormEvent) {
    ev.preventDefault();
    alGuardar(nombre, proyecto);
  }

  return (
    <form className="admin__fila" onSubmit={guardar}>
      <input
        className="campo admin__campo"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        placeholder="Nombre del equipo"
        maxLength={32}
        aria-label="Nombre del equipo"
      />
      <input
        className="campo admin__campo"
        value={proyecto}
        onChange={(e) => setProyecto(e.target.value)}
        placeholder="Nombre del proyecto"
        maxLength={48}
        aria-label="Nombre del proyecto"
      />
      <button className="admin__mini admin__mini--principal" type="submit" disabled={enviando || !nombre.trim()}>
        Guardar
      </button>
      <button className="admin__mini" type="button" onClick={alCancelar}>
        Cancelar
      </button>
    </form>
  );
}
