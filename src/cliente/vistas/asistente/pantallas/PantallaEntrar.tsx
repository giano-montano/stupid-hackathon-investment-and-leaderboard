// Pantalla de entrada: solo el nombre. Sin cuentas ni contraseñas.
import { useState, type FormEvent } from "react";
import { motion } from "motion/react";
import type { RespuestaEntrar } from "../../../../protocolo";
import { useConexion } from "../../../conexion/hooks";
import { guardarTokenSesion } from "../../../conexion/sesion";
import { Logo } from "../../../componentes/Logo";

const NOMBRE_MAX = 24;

export function PantallaEntrar({
  sesionCerrada,
  codigoEquipo = null,
}: {
  sesionCerrada: boolean;
  /** Código del QR de un equipo: al entrar, se une solo (ticket 02). */
  codigoEquipo?: string | null;
}) {
  const { enviar, conexion } = useConexion("asistente");
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(ev: FormEvent) {
    ev.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setError(null);
    const r = await enviar({ tipo: "entrar", nombre });
    if (r.ok) {
      guardarTokenSesion((r.respuesta as RespuestaEntrar).token);
      conexion.identificar();
    } else {
      setError(r.mensaje);
      setEnviando(false);
    }
  }

  return (
    <motion.form
      className="asistente__pantalla"
      onSubmit={entrar}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Logo alto={64} />
      <h1 className="asistente__titulo">Stupid Hackathon</h1>
      <p className="asistente__subtitulo">Escribe tu nombre y entra. Nada de contraseñas.</p>
      {sesionCerrada && <p className="asistente__aviso">Tu sesión se cerró. Vuelve a entrar.</p>}
      {codigoEquipo && (
        <p className="asistente__aviso">Al entrar te unirás al equipo {codigoEquipo} 🤝</p>
      )}
      <input
        className="campo"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        placeholder="Tu nombre"
        maxLength={NOMBRE_MAX}
        autoComplete="off"
        autoCapitalize="words"
        enterKeyHint="go"
        autoFocus
      />
      {error && <p className="error-texto">{error}</p>}
      <button className="boton" type="submit" disabled={enviando || nombre.trim().length === 0}>
        {enviando ? "Entrando…" : "Entrar 🚀"}
      </button>
    </motion.form>
  );
}
