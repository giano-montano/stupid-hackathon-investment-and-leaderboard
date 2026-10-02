// Reset del evento completo con doble confirmación (aviso + escribir RESET).
import { useState } from "react";
import { useConexion } from "../../../conexion/hooks";

const PALABRA = "RESET";

export function SeccionReset() {
  const { enviar } = useConexion("admin");
  const [paso, setPaso] = useState<0 | 1 | 2>(0);
  const [texto, setTexto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  function cancelar() {
    setPaso(0);
    setTexto("");
  }

  async function resetear() {
    setError(null);
    const r = await enviar({ tipo: "reset" });
    if (!r.ok) return setError(r.mensaje);
    cancelar();
    setAviso("Evento reseteado. Todos vuelven a entrar desde cero.");
  }

  return (
    <section className="admin__seccion admin__seccion--peligro">
      <h2>Zona de peligro</h2>
      {paso === 0 && (
        <>
          <p className="admin__suave">
            Borra personas, sesiones, equipos, rondas, inversiones, reacciones y el recap. Conserva la duración de
            ronda.
          </p>
          <button
            className="boton admin__boton-peligro"
            onClick={() => {
              setAviso(null);
              setPaso(1);
            }}
          >
            Resetear evento…
          </button>
        </>
      )}
      {paso === 1 && (
        <>
          <p>
            <strong>¿Seguro?</strong> Todos los asistentes quedarán fuera y se pierde todo el juego. No se puede
            deshacer.
          </p>
          <div className="admin__fila">
            <button className="boton admin__boton-peligro" onClick={() => setPaso(2)}>
              Sí, continuar
            </button>
            <button className="admin__mini" onClick={cancelar}>
              Cancelar
            </button>
          </div>
        </>
      )}
      {paso === 2 && (
        <>
          <p>
            Escribe <strong>{PALABRA}</strong> para confirmar.
          </p>
          <div className="admin__fila">
            <input
              className="campo admin__numero"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder={PALABRA}
              autoFocus
            />
            <button className="boton admin__boton-peligro" disabled={texto !== PALABRA} onClick={resetear}>
              Borrar todo
            </button>
            <button className="admin__mini" onClick={cancelar}>
              Cancelar
            </button>
          </div>
        </>
      )}
      {error && <p className="error-texto">{error}</p>}
      {aviso && <p className="admin__ok">{aviso}</p>}
    </section>
  );
}
