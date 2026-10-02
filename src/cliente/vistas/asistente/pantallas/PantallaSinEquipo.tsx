// Sin equipo: recordatorio + unirse con código (o QR) + crear equipo (solo en el lobby).
import { useEffect, useRef, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { useConexion } from "../../../conexion/hooks";
import { Avatar } from "../../../componentes/Avatar";
import type { Yo } from "../tipos";

const NOMBRE_EQUIPO_MAX = 32;
const PROYECTO_MAX = 48;

export function PantallaSinEquipo({
  yo,
  codigoPendiente,
  descartarCodigo,
  puedeCrear,
}: {
  yo: Yo;
  codigoPendiente: string | null;
  descartarCodigo: () => void;
  /** Tras el primer pitch ya no se crean equipos: solo unirse a uno existente. */
  puedeCrear: boolean;
}) {
  const { enviar } = useConexion("asistente");
  const [modo, setModo] = useState<"unirse" | "crear">("unirse");
  const [codigo, setCodigo] = useState(codigoPendiente ?? "");
  const [nombre, setNombre] = useState("");
  const [proyecto, setProyecto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function unirse(c: string) {
    setEnviando(true);
    setError(null);
    const r = await enviar({ tipo: "unirseEquipo", codigo: c });
    if (!r.ok) {
      setError(r.mensaje);
      setEnviando(false);
    }
    // Si fue ok, la vista nueva (con miEquipo) cambia de pantalla sola.
  }

  // Llegó por el QR de un compañero: se une solo.
  const autoIntentado = useRef(false);
  useEffect(() => {
    if (!codigoPendiente || autoIntentado.current) return;
    autoIntentado.current = true;
    descartarCodigo();
    void unirse(codigoPendiente);
  }, [codigoPendiente]);

  async function alUnirse(ev: FormEvent) {
    ev.preventDefault();
    if (!enviando) await unirse(codigo);
  }

  async function alCrear(ev: FormEvent) {
    ev.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setError(null);
    const r = await enviar({ tipo: "crearEquipo", nombre, proyecto });
    if (!r.ok) {
      setError(r.mensaje);
      setEnviando(false);
    }
  }

  return (
    <div className="asistente__pantalla">
      <motion.div
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 14 }}
      >
        <Avatar seed={yo.id} size={96} titulo={yo.nombre} />
      </motion.div>
      <h1 className="asistente__titulo">¡Hola, {yo.nombre}!</h1>
      <p className="asistente__aviso">⚠️ Necesitas un equipo para poder invertir.</p>

      {puedeCrear && (
      <div className="asistente__pestanas" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={modo === "unirse"}
          className={modo === "unirse" ? "activa" : ""}
          onClick={() => {
            setModo("unirse");
            setError(null);
          }}
        >
          Unirme
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={modo === "crear"}
          className={modo === "crear" ? "activa" : ""}
          onClick={() => {
            setModo("crear");
            setError(null);
          }}
        >
          Crear equipo
        </button>
      </div>
      )}

      {modo === "unirse" || !puedeCrear ? (
        <form className="asistente__formulario" onSubmit={alUnirse}>
          <p className="asistente__subtitulo">
            {puedeCrear
              ? "Pide el código de 4 letras a tu equipo o escanea su QR."
              : "Ya empezaron los pitches: pide el código de 4 letras a un equipo o escanea su QR."}
          </p>
          <input
            className="campo asistente__campo-codigo"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4))}
            placeholder="ABCD"
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            aria-label="Código del equipo"
          />
          {error && <p className="error-texto">{error}</p>}
          <button className="boton" type="submit" disabled={enviando || codigo.length !== 4}>
            {enviando ? "Uniéndome…" : "Unirme 🤝"}
          </button>
        </form>
      ) : (
        <form className="asistente__formulario" onSubmit={alCrear}>
          <input
            className="campo"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Nombre del equipo"
            maxLength={NOMBRE_EQUIPO_MAX}
            autoComplete="off"
            aria-label="Nombre del equipo"
            autoFocus
          />
          <input
            className="campo"
            value={proyecto}
            onChange={(e) => setProyecto(e.target.value)}
            placeholder="Nombre del proyecto (opcional)"
            maxLength={PROYECTO_MAX}
            autoComplete="off"
            aria-label="Nombre del proyecto (opcional)"
          />
          {error && <p className="error-texto">{error}</p>}
          <button className="boton" type="submit" disabled={enviando || nombre.trim().length === 0}>
            {enviando ? "Creando…" : "Crear equipo 🚀"}
          </button>
        </form>
      )}
    </div>
  );
}
