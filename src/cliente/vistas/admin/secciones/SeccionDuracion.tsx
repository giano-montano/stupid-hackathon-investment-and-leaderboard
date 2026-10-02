// Duración por defecto de la ronda de inversión (10 a 180 s).
import { useState, type FormEvent } from "react";
import { useConexion } from "../../../conexion/hooks";
import type { VistaAdmin } from "../tipos";

const MIN = 10;
const MAX = 180;

export function SeccionDuracion({ vista }: { vista: VistaAdmin }) {
  const { enviar } = useConexion("admin");
  const actual = vista.config.duracionRondaSeg;
  const [valor, setValor] = useState(String(actual));
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar(ev: FormEvent) {
    ev.preventDefault();
    setGuardando(true);
    setError(null);
    const r = await enviar({ tipo: "fijarDuracion", seg: Number(valor) });
    setGuardando(false);
    if (!r.ok) setError(r.mensaje);
  }

  return (
    <section className="admin__seccion">
      <h2>Duración de la ronda</h2>
      <p className="admin__suave">
        Actual: <strong>{actual} s</strong>. Aplica a las rondas que se abran desde ahora.
      </p>
      <form className="admin__fila" onSubmit={guardar}>
        <input
          className="campo admin__numero"
          type="number"
          min={MIN}
          max={MAX}
          step={1}
          value={valor}
          onChange={(e) => setValor(e.target.value)}
        />
        <span>s</span>
        <button className="boton boton--secundario" type="submit" disabled={guardando || Number(valor) === actual}>
          Guardar
        </button>
      </form>
      <div className="admin__fila">
        {[20, 30, 45, 60].map((s) => (
          <button key={s} className="admin__mini" type="button" onClick={() => setValor(String(s))}>
            {s} s
          </button>
        ))}
      </div>
      {error && <p className="error-texto">{error}</p>}
    </section>
  );
}
