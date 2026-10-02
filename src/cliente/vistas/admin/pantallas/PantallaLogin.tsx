// Login del organizador: PIN -> token de admin guardado en la laptop.
import { useState, type FormEvent } from "react";
import type { RespuestaLogin } from "../../../../protocolo";
import { useConexion } from "../../../conexion/hooks";
import { guardarTokenAdmin } from "../../../conexion/sesion";
import { Logo } from "../../../componentes/Logo";

export function PantallaLogin() {
  const { enviar, conexion } = useConexion("admin");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(ev: FormEvent) {
    ev.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setError(null);
    const r = await enviar({ tipo: "login", pin });
    setEnviando(false);
    if (!r.ok) return setError(r.mensaje);
    const resp = r.respuesta as RespuestaLogin;
    if (!resp.ok) {
      setPin("");
      return setError(resp.mensaje);
    }
    guardarTokenAdmin(resp.token);
    conexion.identificar();
  }

  return (
    <form className="admin__login" onSubmit={entrar}>
      <Logo alto={56} />
      <h1 className="admin__titulo">Admin · Stupid Hackathon</h1>
      <p className="admin__suave">Ingresa el PIN del organizador.</p>
      <input
        className="campo admin__pin"
        type="password"
        inputMode="numeric"
        autoComplete="current-password"
        value={pin}
        onChange={(e) => setPin(e.target.value)}
        placeholder="PIN"
        maxLength={64}
        autoFocus
      />
      {error && <p className="error-texto">{error}</p>}
      <button className="boton" type="submit" disabled={enviando || pin.length === 0}>
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
