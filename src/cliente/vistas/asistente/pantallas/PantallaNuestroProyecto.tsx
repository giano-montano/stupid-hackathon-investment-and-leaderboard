// "Nuestro proyecto" (ticket 09): links de GitHub, slides y video + descripción de una línea.
// Cualquier miembro edita hasta 7 días después del evento. Funciona fuera del flujo del juego.
import { useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { useConexion } from "../../../conexion/hooks";
import { Avatar } from "../../../componentes/Avatar";
import { DESCRIPCION_MAX } from "../../../../motor/features/proyecto/reglas";
import { abrirNuestroProyecto } from "../nuestroProyecto";
import type { VistaAsistente, Yo } from "../tipos";
import "../proyecto.css";

type MiEquipo = NonNullable<VistaAsistente["miEquipo"]>;
type MiProyecto = NonNullable<VistaAsistente["miProyecto"]>;

const LINKS = [
  { campo: "github", etiqueta: "GitHub", icono: "💻", ejemplo: "github.com/usuario/repo" },
  { campo: "slides", etiqueta: "Slides", icono: "📊", ejemplo: "docs.google.com/presentation/…" },
  { campo: "video", etiqueta: "Video o demo", icono: "🎬", ejemplo: "youtu.be/…" },
] as const;

export function fechaLima(ms: number): string {
  return new Date(ms - 1).toLocaleDateString("es-PE", {
    timeZone: "America/Lima",
    day: "numeric",
    month: "long",
  });
}

/** Botón para entrar a "Nuestro proyecto" desde Mi equipo. */
export function AccesoNuestroProyecto() {
  return (
    <button className="boton asistente__acceso-proyecto" type="button" onClick={abrirNuestroProyecto}>
      📎 Nuestro proyecto (links y descripción)
    </button>
  );
}

export function PantallaNuestroProyecto({
  yo,
  equipo,
  proyecto,
  alVolver,
}: {
  yo: Yo;
  equipo: MiEquipo;
  proyecto: MiProyecto;
  alVolver: () => void;
}) {
  const { conexion } = useConexion("asistente");
  const editable = conexion.ahoraServidor() < proyecto.editableHasta;
  const vacio = !proyecto.descripcion && LINKS.every((l) => !proyecto.links[l.campo]);
  const [editando, setEditando] = useState(editable && vacio);
  const [guardado, setGuardado] = useState(false);

  return (
    <div className="asistente__pantalla">
      <div className="asistente__yo">
        <Avatar seed={yo.id} size={36} titulo={yo.nombre} />
        <span>{yo.nombre}</span>
      </div>

      <motion.div className="asistente__tarjeta" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <p className="asistente__etiqueta">Nuestro proyecto</p>
        <h1 className="asistente__titulo">{equipo.proyecto || equipo.nombre}</h1>
        {equipo.proyecto && <p className="asistente__proyecto">por {equipo.nombre}</p>}
      </motion.div>

      {editando && editable ? (
        <FormularioProyecto
          proyecto={proyecto}
          alTerminar={(ok) => {
            setEditando(false);
            setGuardado(ok);
          }}
        />
      ) : (
        <div className="asistente__tarjeta proyecto__datos">
          {proyecto.descripcion ? (
            <p className="proyecto__descripcion">“{proyecto.descripcion}”</p>
          ) : (
            <p className="asistente__subtitulo">Sin descripción todavía.</p>
          )}
          <ul className="proyecto__links">
            {LINKS.map((l) => {
              const url = proyecto.links[l.campo];
              return (
                <li key={l.campo}>
                  <span aria-hidden>{l.icono}</span>
                  {url ? (
                    <a href={url} target="_blank" rel="noreferrer noopener">
                      {l.etiqueta}
                    </a>
                  ) : (
                    <span className="proyecto__falta">{l.etiqueta}: falta</span>
                  )}
                </li>
              );
            })}
          </ul>
          {guardado && <p className="asistente__aviso">¡Guardado! ✅</p>}
          {editable && (
            <button
              className="asistente__enlace"
              type="button"
              onClick={() => {
                setGuardado(false);
                setEditando(true);
              }}
            >
              ✏️ Editar links y descripción
            </button>
          )}
        </div>
      )}

      <p className="asistente__subtitulo">
        {editable
          ? `Cualquier miembro puede editar esto hasta el ${fechaLima(proyecto.editableHasta)}. Queda en el recap del evento.`
          : `La edición cerró el ${fechaLima(proyecto.editableHasta)}. Si falta algo, escríbele al organizador.`}
      </p>

      <button className="boton boton--secundario" type="button" onClick={alVolver}>
        ← Volver a mi equipo
      </button>
    </div>
  );
}

function FormularioProyecto({ proyecto, alTerminar }: { proyecto: MiProyecto; alTerminar: (ok: boolean) => void }) {
  const { enviar } = useConexion("asistente");
  const [links, setLinks] = useState({
    github: proyecto.links.github ?? "",
    slides: proyecto.links.slides ?? "",
    video: proyecto.links.video ?? "",
  });
  const [descripcion, setDescripcion] = useState(proyecto.descripcion);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function guardar(ev: FormEvent) {
    ev.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setError(null);
    const r = await enviar({ tipo: "editarProyecto", links, descripcion });
    setEnviando(false);
    if (r.ok) alTerminar(true);
    else setError(r.mensaje);
  }

  return (
    <form className="asistente__tarjeta asistente__formulario proyecto__formulario" onSubmit={guardar}>
      {LINKS.map((l) => (
        <label key={l.campo} className="proyecto__campo">
          <span>
            {l.icono} {l.etiqueta}
          </span>
          <input
            className="campo"
            type="text"
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="off"
            placeholder={l.ejemplo}
            value={links[l.campo]}
            onChange={(e) => setLinks((v) => ({ ...v, [l.campo]: e.target.value }))}
          />
        </label>
      ))}
      <label className="proyecto__campo">
        <span>
          📝 Descripción en una línea{" "}
          <small className="proyecto__contador">
            {descripcion.length}/{DESCRIPCION_MAX}
          </small>
        </span>
        <input
          className="campo"
          type="text"
          maxLength={DESCRIPCION_MAX}
          placeholder="Una app que hace algo absolutamente innecesario"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          autoComplete="off"
        />
      </label>
      {error && <p className="error-texto">{error}</p>}
      <div className="asistente__fila">
        <button className="boton" type="submit" disabled={enviando}>
          {enviando ? "Guardando…" : "Guardar"}
        </button>
        <button className="boton boton--secundario" type="button" onClick={() => alTerminar(false)}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
