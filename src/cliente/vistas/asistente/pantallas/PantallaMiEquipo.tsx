// Mi equipo: código grande + QR para que se unan, miembros con avatar, editar y salir.
import { useEffect, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { useConexion } from "../../../conexion/hooks";
import { Avatar } from "../../../componentes/Avatar";
import { QR } from "../../../componentes/QR";
import { urlUnirse } from "../codigoPendiente";
import type { VistaAsistente, Yo } from "../tipos";
import { AccesoNuestroProyecto } from "./PantallaNuestroProyecto";

const NOMBRE_EQUIPO_MAX = 32;
const PROYECTO_MAX = 48;

type MiEquipo = NonNullable<VistaAsistente["miEquipo"]>;

export function PantallaMiEquipo({
  vista,
  yo,
  equipo,
  codigoPendiente,
  descartarCodigo,
}: {
  vista: VistaAsistente;
  yo: Yo;
  equipo: MiEquipo;
  codigoPendiente: string | null;
  descartarCodigo: () => void;
}) {
  const { enviar } = useConexion("asistente");
  const [editando, setEditando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [mostrarQR, setMostrarQR] = useState(true);

  // QR de otro equipo escaneado estando ya en uno: si es el mismo o no se puede cambiar, se descarta.
  const ofrecerCambio = codigoPendiente !== null && codigoPendiente !== equipo.codigo && vista.puedeCambiarEquipo;
  useEffect(() => {
    if (codigoPendiente && !ofrecerCambio) descartarCodigo();
  }, [codigoPendiente, ofrecerCambio, descartarCodigo]);

  async function ejecutar(cmd: Parameters<typeof enviar>[0]) {
    if (enviando) return false;
    setEnviando(true);
    setError(null);
    const r = await enviar(cmd);
    setEnviando(false);
    if (!r.ok) setError(r.mensaje);
    return r.ok;
  }

  async function salir() {
    if (!confirm(`¿Salir de "${equipo.nombre}"?`)) return;
    await ejecutar({ tipo: "salirEquipo" });
  }

  async function cambiar() {
    if (!codigoPendiente) return;
    const c = codigoPendiente;
    descartarCodigo();
    await ejecutar({ tipo: "unirseEquipo", codigo: c });
  }

  return (
    <div className="asistente__pantalla">
      <div className="asistente__yo">
        <Avatar seed={yo.id} size={36} titulo={yo.nombre} />
        <span>{yo.nombre}</span>
      </div>

      {ofrecerCambio && (
        <div className="asistente__tarjeta asistente__cambio">
          <p>
            Escaneaste el QR del equipo <strong>{codigoPendiente}</strong>. ¿Te cambias?
          </p>
          <div className="asistente__fila">
            <button className="boton" type="button" onClick={cambiar} disabled={enviando}>
              Cambiarme
            </button>
            <button className="boton boton--secundario" type="button" onClick={descartarCodigo}>
              Quedarme
            </button>
          </div>
        </div>
      )}

      {editando && equipo.editable ? (
        <FormularioEditar
          equipo={equipo}
          alGuardar={async (cambios) => {
            if (await ejecutar({ tipo: "editarEquipo", ...cambios })) setEditando(false);
          }}
          alCancelar={() => {
            setEditando(false);
            setError(null);
          }}
          enviando={enviando}
        />
      ) : (
        <motion.div
          className="asistente__tarjeta"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <p className="asistente__etiqueta">Tu equipo</p>
          <h1 className="asistente__titulo">{equipo.nombre}</h1>
          <p className="asistente__proyecto">
            {equipo.proyecto ? `🛠️ ${equipo.proyecto}` : "Proyecto sin nombre (todavía)"}
          </p>
          {equipo.editable && (
            <button className="asistente__enlace" type="button" onClick={() => setEditando(true)}>
              ✏️ Editar nombre o proyecto
            </button>
          )}
        </motion.div>
      )}

      <AccesoNuestroProyecto />

      <div className="asistente__tarjeta">
        <p className="asistente__etiqueta">Código para unirse</p>
        <p className="asistente__codigo" aria-label={`Código ${equipo.codigo.split("").join(" ")}`}>
          {equipo.codigo}
        </p>
        {mostrarQR && (
          <div className="asistente__qr">
            <QR valor={urlUnirse(equipo.codigo)} tamano={200} />
          </div>
        )}
        <button className="asistente__enlace" type="button" onClick={() => setMostrarQR((v) => !v)}>
          {mostrarQR ? "Ocultar QR" : "Mostrar QR"}
        </button>
      </div>

      <div className="asistente__tarjeta">
        <p className="asistente__etiqueta">
          {equipo.miembros.length === 1 ? "1 miembro" : `${equipo.miembros.length} miembros`}
        </p>
        <ul className="asistente__miembros">
          {equipo.miembros.map((m) => (
            <motion.li key={m.id} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
              <Avatar seed={m.id} size={40} titulo={m.nombre} />
              <span>
                {m.nombre}
                {m.id === yo.id ? " (tú)" : ""}
              </span>
            </motion.li>
          ))}
        </ul>
      </div>

      {error && <p className="error-texto">{error}</p>}

      {vista.puedeCambiarEquipo ? (
        <button className="asistente__enlace asistente__enlace--discreto" type="button" onClick={salir} disabled={enviando}>
          Salir del equipo
        </button>
      ) : (
        <p className="asistente__subtitulo">
          Los equipos ya están cerrados. Si hay un error, habla con el organizador.
        </p>
      )}
    </div>
  );
}

function FormularioEditar({
  equipo,
  alGuardar,
  alCancelar,
  enviando,
}: {
  equipo: MiEquipo;
  alGuardar: (cambios: { nombre: string; proyecto: string }) => void;
  alCancelar: () => void;
  enviando: boolean;
}) {
  const [nombre, setNombre] = useState(equipo.nombre);
  const [proyecto, setProyecto] = useState(equipo.proyecto);

  function enviarFormulario(ev: FormEvent) {
    ev.preventDefault();
    alGuardar({ nombre, proyecto });
  }

  return (
    <form className="asistente__tarjeta asistente__formulario" onSubmit={enviarFormulario}>
      <p className="asistente__etiqueta">Editar equipo</p>
      <input
        className="campo"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        placeholder="Nombre del equipo"
        maxLength={NOMBRE_EQUIPO_MAX}
        aria-label="Nombre del equipo"
        autoComplete="off"
      />
      <input
        className="campo"
        value={proyecto}
        onChange={(e) => setProyecto(e.target.value)}
        placeholder="Nombre del proyecto (opcional)"
        maxLength={PROYECTO_MAX}
        aria-label="Nombre del proyecto"
        autoComplete="off"
      />
      <div className="asistente__fila">
        <button className="boton" type="submit" disabled={enviando || nombre.trim().length === 0}>
          {enviando ? "Guardando…" : "Guardar"}
        </button>
        <button className="boton boton--secundario" type="button" onClick={alCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
