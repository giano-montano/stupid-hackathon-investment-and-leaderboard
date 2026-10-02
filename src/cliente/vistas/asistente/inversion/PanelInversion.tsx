// Ronda de inversión en el celular (ticket 06): timer, slider grande, atajos y el monto que el
// servidor registró. Se monta en el hueco de PantallaPitch cuando `vista.ronda` no es null.
// Monta este componente con `key={ronda.equipoId}` para que el borrador se reinicie en cada ronda.
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { MONTO_MAX } from "../../../../protocolo/inversion";
import { Temporizador, useRestanteMs } from "../../../componentes/Temporizador";
import { useConexion } from "../../../conexion/hooks";
import type { VistaAsistente } from "../tipos";
import "./inversion.css";

type Ronda = NonNullable<VistaAsistente["ronda"]>;

const PASO = 10_000;
const ESPERA_ENVIO_MS = 300;
const ATAJOS = [
  { etiqueta: "0", monto: 0 },
  { etiqueta: "25%", monto: MONTO_MAX * 0.25 },
  { etiqueta: "50%", monto: MONTO_MAX * 0.5 },
  { etiqueta: "100%", monto: MONTO_MAX },
] as const;

export const formatoMonto = (n: number) => `$${n.toLocaleString("en-US")}`;

export function PanelInversion({ ronda }: { ronda: Ronda }) {
  const restanteMs = useRestanteMs(ronda.deadline, "asistente");
  const cerrada = restanteMs <= 0;

  return (
    <div className="asistente-inv">
      <div className="asistente-inv__timer">
        <Temporizador deadline={ronda.deadline} rol="asistente" tamano="mediano" />
      </div>
      {ronda.motivo === "propio_equipo" ? (
        <div className="asistente__tarjeta asistente-inv__bloqueo">
          <p className="asistente-inv__bloqueo-titulo">No puedes invertir en tu propio equipo 🙅</p>
          <p className="asistente__aviso">El público está decidiendo. ¡Crucen los dedos! 🤞</p>
        </div>
      ) : ronda.motivo === "sin_equipo" ? null /* PantallaPitch ya muestra "Necesitas un equipo". */ : (
        <Inversor ronda={ronda} cerrada={cerrada} />
      )}
    </div>
  );
}

function Inversor({ ronda, cerrada }: { ronda: Ronda; cerrada: boolean }) {
  const { enviar } = useConexion("asistente");
  const confirmado = ronda.miMonto;
  const [borrador, setBorrador] = useState<number>(confirmado ?? 0);
  const [pendiente, setPendiente] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [allIn, setAllIn] = useState(0);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ultimoEnviado = useRef<number | null>(confirmado);

  useEffect(() => () => {
    if (temporizador.current) clearTimeout(temporizador.current);
  }, []);

  async function mandar(monto: number) {
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = null;
    if (cerrada) return;
    ultimoEnviado.current = monto;
    setPendiente(true);
    setError(null);
    const r = await enviar({ tipo: "invertir", monto });
    // Si mientras tanto se envió otro monto, su respuesta manda.
    if (ultimoEnviado.current !== monto) return;
    setPendiente(false);
    if (!r.ok) setError(r.mensaje);
  }

  function cambiar(monto: number, inmediato: boolean) {
    setBorrador(monto);
    if (inmediato) {
      void mandar(monto);
      return;
    }
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => void mandar(monto), ESPERA_ENVIO_MS);
  }

  const sincronizado = confirmado !== null && confirmado === borrador && !pendiente;
  const pct = (borrador / MONTO_MAX) * 100;

  let estado: ReactNode;
  if (error) estado = <span className="error-texto">{error}</span>;
  else if (sincronizado) estado = <>✅ Registrado: <strong>{formatoMonto(confirmado)}</strong></>;
  else if (pendiente || temporizador.current) estado = <>⏳ Enviando…</>;
  else if (confirmado === null) estado = <>Si no inviertes, cuenta como $0.</>;
  else estado = <>Registrado: <strong>{formatoMonto(confirmado)}</strong></>;

  return (
    <div className="asistente__tarjeta asistente-inv__panel">
      <p className="asistente__etiqueta">Tu cheque: {formatoMonto(MONTO_MAX)}</p>
      <motion.p
        key={allIn}
        className="asistente-inv__monto"
        initial={allIn ? { scale: 1.3, rotate: -3 } : false}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 12 }}
      >
        {formatoMonto(borrador)}
      </motion.p>

      <input
        className="asistente-inv__slider"
        type="range"
        min={0}
        max={MONTO_MAX}
        step={PASO}
        value={borrador}
        disabled={cerrada}
        aria-label="Monto a invertir"
        style={{ "--pct": `${pct}%` } as CSSProperties}
        onChange={(e) => cambiar(Number(e.target.value), false)}
        onPointerUp={(e) => cambiar(Number((e.target as HTMLInputElement).value), true)}
      />

      <div className="asistente-inv__atajos">
        {ATAJOS.map((a) => (
          <button
            key={a.etiqueta}
            type="button"
            className={`asistente-inv__atajo${borrador === a.monto ? " asistente-inv__atajo--activo" : ""}`}
            disabled={cerrada}
            onClick={() => cambiar(a.monto, true)}
          >
            {a.etiqueta}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="boton asistente-inv__all-in"
        disabled={cerrada}
        onClick={() => {
          setAllIn((n) => n + 1);
          cambiar(MONTO_MAX, true);
        }}
      >
        ALL IN 🚀
      </button>

      <ToggleGolden cerrada={cerrada} monto={borrador} />

      <AnimatePresence mode="wait">
        <motion.p
          key={cerrada ? "cerrada" : sincronizado ? `ok${confirmado}` : "estado"}
          className={`asistente-inv__estado${sincronizado ? " asistente-inv__estado--ok" : ""}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          aria-live="polite"
        >
          {cerrada ? (
            <>🔒 Tiempo. Cuenta lo último registrado{confirmado !== null ? `: ${formatoMonto(confirmado)}` : " ($0)"}.</>
          ) : (
            estado
          )}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

/** Golden Ticket (07): "disponible / activo en esta ronda / usado en [equipo]". */
function ToggleGolden({ cerrada, monto }: { cerrada: boolean; monto: number }) {
  const { vista, enviar } = useConexion("asistente");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const golden = vista?.golden;
  if (!golden) return null;

  async function alternar(activar: boolean) {
    setEnviando(true);
    setError(null);
    const r = await enviar({ tipo: "golden", activar });
    setEnviando(false);
    if (!r.ok) setError(r.mensaje);
  }

  if (golden.estado === "usado") {
    return (
      <p className="asistente-inv__golden asistente-inv__golden--usado">
        🎟️ Golden Ticket usado{golden.equipoNombre ? ` en ${golden.equipoNombre}` : ""}
      </p>
    );
  }

  const activo = golden.estado === "activo";
  return (
    <div className={`asistente-inv__golden${activo ? " asistente-inv__golden--activo" : ""}`}>
      <button
        type="button"
        className="asistente-inv__golden-boton"
        disabled={cerrada || enviando}
        aria-pressed={activo}
        onClick={() => alternar(!activo)}
      >
        {activo ? "🎟️ GOLDEN ACTIVO · x2" : "🎟️ Usar mi Golden Ticket (x2)"}
      </button>
      <span className="asistente-inv__golden-ayuda">
        {activo
          ? `Cuenta como ${formatoMonto(monto * 2)}. Toca para quitarlo.`
          : "Solo tienes uno en toda la noche. Duplica tu inversión en esta ronda."}
      </span>
      {error && <span className="error-texto">{error}</span>}
    </div>
  );
}
