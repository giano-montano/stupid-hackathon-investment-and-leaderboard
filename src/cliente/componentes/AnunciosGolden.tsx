// Anuncios "💸 Fulano usó su Golden Ticket" (ticket 07) en /stage y en el overlay PiP.
// Animación con CSS @keyframes (no Motion): en el PiP la pestaña que lo abrió queda tapada y
// Chrome detiene su requestAnimationFrame. Solo lectura.
import { useEffect, useRef, useState } from "react";
import { useEventos } from "../conexion/hooks";
import "./anuncios-golden.css";

const DURACION_MS = 4500;
const MAX = 3;

interface Anuncio {
  id: number;
  nombre: string;
  equipoNombre: string;
}

let siguienteId = 1;

export function AnunciosGolden({ tamano = "grande" }: { tamano?: "grande" | "chico" }) {
  const [anuncios, setAnuncios] = useState<Anuncio[]>([]);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);

  useEventos("stage", (ev) => {
    if (ev.tipo !== "goldenUsado") return;
    const a = { id: siguienteId++, nombre: ev.nombre, equipoNombre: ev.equipoNombre };
    setAnuncios((xs) => [...xs, a].slice(-MAX));
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      setAnuncios((xs) => xs.filter((x) => x.id !== a.id));
    }, DURACION_MS);
    timers.current.add(timer);
  });

  if (anuncios.length === 0) return null;
  return (
    <div className={`anuncios-golden anuncios-golden--${tamano}`} aria-live="polite">
      {anuncios.map((a) => (
        <div key={a.id} className="anuncios-golden__item" style={{ animationDuration: `${DURACION_MS}ms` }}>
          🎟️ <strong>{a.nombre}</strong> usó su Golden Ticket 💸
        </div>
      ))}
    </div>
  );
}
