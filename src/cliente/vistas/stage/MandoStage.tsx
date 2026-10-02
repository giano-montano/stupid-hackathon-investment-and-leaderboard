// Control del revelado desde /stage (ticket 08). El stage es público, así que los comandos van
// por la conexión de ADMIN: solo aparece si esta laptop tiene sesión de admin (/admin).
// - Fase `pitches` sin pitch activo: botón "🏆 Revelar".
// - Fase `revelando`: espacio, flechas → / ↓ o PageDown (clickers de presentación) = siguiente paso.
import { useEffect, useRef, useState } from "react";
import { useConexion } from "../../conexion/hooks";
import type { VistaStage } from "./tipos";

const TECLAS_AVANZAR = new Set([" ", "Spacebar", "ArrowRight", "ArrowDown", "PageDown", "Enter"]);

export function MandoStage({ vista }: { vista: VistaStage }) {
  const { vista: vistaAdmin, enviar } = useConexion("admin");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const enviandoRef = useRef(false);

  const esAdmin = Boolean(vistaAdmin);
  const revelando = vista.fase === "revelando";
  const puedeRevelar =
    vista.fase === "pitches" && !vista.pitchActual && (vistaAdmin?.equiposParaRevelar ?? 0) > 0;

  async function ejecutar(cmd: Parameters<typeof enviar>[0]) {
    if (enviandoRef.current) return;
    enviandoRef.current = true;
    setEnviando(true);
    setError(null);
    const r = await enviar(cmd);
    enviandoRef.current = false;
    setEnviando(false);
    if (!r.ok) setError(r.mensaje);
  }

  const ejecutarRef = useRef(ejecutar);
  ejecutarRef.current = ejecutar;

  useEffect(() => {
    if (!esAdmin || !revelando) return;
    const alTecla = (ev: KeyboardEvent) => {
      if (!TECLAS_AVANZAR.has(ev.key) || ev.repeat) return;
      ev.preventDefault();
      void ejecutarRef.current({ tipo: "siguientePaso" });
    };
    window.addEventListener("keydown", alTecla);
    return () => window.removeEventListener("keydown", alTecla);
  }, [esAdmin, revelando]);

  if (!esAdmin) return null;

  async function revelar() {
    const pendientes = vista.siguientePitch ? " Ojo: aún hay equipos sin pitchear y quedarán fuera del ranking." : "";
    if (!confirm(`¿Empezar el revelado?${pendientes}`)) return;
    await ejecutar({ tipo: "iniciarRevelado" });
  }

  if (puedeRevelar) {
    return (
      <div className="mando mando--destacado">
        {error && <span className="mando__error">{error}</span>}
        <button className="mando__boton" onClick={(e) => { e.currentTarget.blur(); void revelar(); }} disabled={enviando}>
          🏆 Revelar
        </button>
      </div>
    );
  }

  if (revelando) {
    return (
      <div className="mando">
        {error && <span className="mando__error">{error}</span>}
        <span className="mando__ayuda">Espacio / → para avanzar</span>
        <button
          className="mando__boton"
          onClick={(e) => {
            e.currentTarget.blur();
            void ejecutar({ tipo: "siguientePaso" });
          }}
          disabled={enviando}
        >
          ▶
        </button>
      </div>
    );
  }

  return null;
}
