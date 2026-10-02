// Revelado estilo Kahoot en el proyector (ticket 08). El MC avanza con espacio/flechas (MandoStage).
// - Del último al 4.º: lista con barras que crecen y contadores que suben.
// - Pausa dramática: podio vacío.
// - Podio 3 → 2 → 1; el 1.º con confetti, el proyecto en grande y los avatares.
// Los datos vienen del servidor: solo trae montos de los equipos ya revelados.
import confetti from "canvas-confetti";
import { animate, AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "../../../componentes/Avatar";
import { Logo } from "../../../componentes/Logo";
import type { VistaStage } from "../tipos";
import "../revelado.css";

type Revelado = NonNullable<VistaStage["revelado"]>;
type Puesto = Revelado["revelados"][number];

export const formatoMonto = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
export const MEDALLA: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

/** Contador que sube de 0 (o del valor previo) hasta `valor`. */
function Contador({ valor, duracion = 1.6 }: { valor: number; duracion?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const previo = useRef(0);
  useEffect(() => {
    const desde = previo.current;
    previo.current = valor;
    const ctrl = animate(desde, valor, {
      duration: duracion,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = formatoMonto(v);
      },
    });
    return () => ctrl.stop();
  }, [valor, duracion]);
  return <span ref={ref}>{formatoMonto(previo.current)}</span>;
}

function Fila({ p, max }: { p: Puesto; max: number }) {
  const ancho = max > 0 ? Math.max(4, (p.total / max) * 100) : 4;
  return (
    <motion.li
      layout
      className="revelado__fila"
      initial={{ opacity: 0, x: -80, scale: 0.9 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 180, damping: 20 }}
    >
      <span className="revelado__pos">#{p.posicion}</span>
      <div className="revelado__info">
        <div className="revelado__nombres">
          <strong>{p.nombre}</strong>
          {p.proyecto && <span>🛠️ {p.proyecto}</span>}
        </div>
        <div className="revelado__barra-fondo">
          <motion.div
            className="revelado__barra"
            initial={{ width: "0%" }}
            animate={{ width: `${ancho}%` }}
            transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>
      <span className="revelado__monto">
        <Contador valor={p.total} />
        <small>
          {p.inversores} {p.inversores === 1 ? "inversor" : "inversores"}
        </small>
      </span>
    </motion.li>
  );
}

function Lista({ r }: { r: Revelado }) {
  // Mejor posición arriba: cada nuevo revelado entra por encima.
  const filas = [...r.revelados].reverse();
  const max = Math.max(0, ...r.revelados.map((p) => p.total));
  const faltan = r.totalEquipos - r.revelados.length;
  return (
    <div className="revelado__lista-envoltorio">
      <h1 className="revelado__titulo">🏆 Resultados</h1>
      {r.revelados.length === 0 ? (
        <motion.p
          className="revelado__intro"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 160, damping: 14 }}
        >
          {r.totalEquipos} equipos · ¿quién se llevó la plata? 💸
        </motion.p>
      ) : (
        <ul className="revelado__lista">
          <AnimatePresence initial={false}>
            {filas.map((p) => (
              <Fila key={p.equipoId} p={p} max={max} />
            ))}
          </AnimatePresence>
        </ul>
      )}
      <p className="revelado__pista">
        {faltan > 3 ? `Quedan ${faltan} equipos…` : "Lo que queda es el podio 👀"}
      </p>
    </div>
  );
}

function Ganador({ p, otros }: { p: Puesto; otros: Puesto[] }) {
  useEffect(() => {
    const fin = Date.now() + 4000;
    const colores = ["#67c462", "#75e46f", "#f5c542", "#3f3797", "#ffffff"];
    confetti({ particleCount: 180, spread: 100, origin: { y: 0.55 }, colors: colores });
    const id = setInterval(() => {
      if (Date.now() > fin) return clearInterval(id);
      confetti({ particleCount: 40, angle: 60, spread: 60, origin: { x: 0 }, colors: colores });
      confetti({ particleCount: 40, angle: 120, spread: 60, origin: { x: 1 }, colors: colores });
    }, 350);
    return () => clearInterval(id);
  }, [p.equipoId]);

  return (
    <motion.div
      className="revelado__ganador"
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 140, damping: 12 }}
    >
      <p className="revelado__ganador-etiqueta">🥇 1.º lugar</p>
      <h1 className="revelado__ganador-proyecto">{p.proyecto || p.nombre}</h1>
      {p.proyecto && <p className="revelado__ganador-equipo">{p.nombre}</p>}
      <p className="revelado__ganador-monto">
        <Contador valor={p.total} duracion={2.5} /> · {p.inversores}{" "}
        {p.inversores === 1 ? "inversor" : "inversores"}
      </p>
      <ul className="revelado__ganador-miembros">
        {p.miembros.map((m, i) => (
          <motion.li
            key={m.id}
            initial={{ opacity: 0, y: 30, scale: 0.5 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.6 + i * 0.12, type: "spring", stiffness: 240, damping: 14 }}
          >
            <Avatar seed={m.id} size={110} titulo={m.nombre} />
            <span>{m.nombre}</span>
          </motion.li>
        ))}
      </ul>
      {otros.length > 0 && (
        <p className="revelado__ganador-otros">
          {otros.map((o) => `${MEDALLA[o.posicion] ?? `#${o.posicion}`} ${o.nombre}`).join("   ·   ")}
        </p>
      )}
    </motion.div>
  );
}

const ALTURAS = ["32vh", "22vh", "15vh"];

function Podio({ r }: { r: Revelado }) {
  const n = r.totalEquipos;
  const slots = Math.min(3, n);
  // r.revelados va del último lugar al recién revelado: los del podio son los de índice >= n - 3.
  const enPodio = r.revelados.slice(Math.max(0, n - 3));
  // slot 0 = 1.º, 1 = 2.º, 2 = 3.º.
  const porSlot = (s: number): Puesto | undefined => {
    const idx = n - 1 - s; // índice en el ranking revelado (del último hacia arriba)
    return r.revelados[idx];
  };
  const ganador = porSlot(0);
  const [verPodio, setVerPodio] = useState(!ganador);
  // Al revelar el 1.º se muestra la celebración; un rato después vuelve el podio completo.
  useEffect(() => {
    if (!ganador) return setVerPodio(true);
    setVerPodio(false);
  }, [ganador?.equipoId]);

  if (ganador && !verPodio) {
    return (
      <div className="revelado__podio-envoltorio" onClick={() => setVerPodio(true)}>
        <Ganador p={ganador} otros={[porSlot(1), porSlot(2)].filter((x): x is Puesto => Boolean(x))} />
      </div>
    );
  }

  const orden = [1, 0, 2].filter((s) => s < slots); // 2.º, 1.º, 3.º
  return (
    <div className="revelado__podio-envoltorio">
      <h1 className="revelado__titulo">{enPodio.length === 0 ? "🥁 El podio…" : "🏆 Podio"}</h1>
      <div className="revelado__podio">
        {orden.map((s) => {
          const p = porSlot(s);
          return (
            <div key={s} className={`revelado__columna revelado__columna--${s + 1}`}>
              <div className="revelado__columna-cima">
                <AnimatePresence>
                  {p && (
                    <motion.div
                      key={p.equipoId}
                      className="revelado__columna-equipo"
                      initial={{ opacity: 0, y: -60, scale: 0.6 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ type: "spring", stiffness: 200, damping: 13 }}
                    >
                      <div className="revelado__columna-avatares">
                        {p.miembros.slice(0, 5).map((m) => (
                          <Avatar key={m.id} seed={m.id} size={s === 0 ? 56 : 44} titulo={m.nombre} />
                        ))}
                      </div>
                      <strong>{p.nombre}</strong>
                      {p.proyecto && <span>{p.proyecto}</span>}
                      <span className="revelado__columna-monto">
                        <Contador valor={p.total} />
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <motion.div
                className="revelado__columna-base"
                initial={{ height: 0 }}
                animate={{ height: ALTURAS[s] }}
                transition={{ type: "spring", stiffness: 90, damping: 16, delay: 0.1 * s }}
              >
                <span>{p ? MEDALLA[p.posicion] ?? `#${p.posicion}` : "?"}</span>
              </motion.div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PantallaRevelado({ vista }: { vista: VistaStage }) {
  const r = vista.revelado;
  if (!r) return null;
  return (
    <div className="revelado">
      <header className="revelado__cabecera">
        <Logo oscuro alto={44} />
        <span className="revelado__progreso">
          {vista.fase === "revelado" ? "¡Terminó! 🎉" : `Paso ${r.paso} de ${r.totalPasos}`}
        </span>
      </header>
      <AnimatePresence mode="wait">
        <motion.main
          key={r.enPodio ? "podio" : "lista"}
          className="revelado__cuerpo"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.5 }}
        >
          {r.enPodio ? <Podio r={r} /> : <Lista r={r} />}
        </motion.main>
      </AnimatePresence>
    </div>
  );
}
