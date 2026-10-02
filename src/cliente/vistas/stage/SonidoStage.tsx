// Ambientación sonora del stage (ticket 11): tic-tac en los últimos 10 s de la ronda, campana al
// cerrar, "ta-dá" por puesto revelado, redoble antes del podio y fanfarria para el 1.º.
// Solo en /stage. El audio se desbloquea con el primer clic o tecla; el silencio se recuerda.
import { useEffect, useRef, useState } from "react";
import { SEGUNDOS_URGENTES, useRestanteMs } from "../../componentes/Temporizador";
import { useEventos } from "../../conexion/hooks";
import * as sonido from "./sonido";
import type { VistaStage } from "./tipos";

export function SonidoStage({ vista }: { vista: VistaStage }) {
  const [silencio, setSilencio] = useState(sonido.leerSilencio);
  const [activo, setActivo] = useState(false);

  // Cualquier gesto en la página desbloquea el audio (el MC igual hace clic o pulsa teclas).
  useEffect(() => {
    const desbloquear = () => {
      sonido.desbloquear();
      setTimeout(() => setActivo(sonido.desbloqueado()), 50);
    };
    window.addEventListener("pointerdown", desbloquear);
    window.addEventListener("keydown", desbloquear);
    return () => {
      window.removeEventListener("pointerdown", desbloquear);
      window.removeEventListener("keydown", desbloquear);
    };
  }, []);

  // Tic-tac: un golpe por segundo en la zona roja.
  const restanteMs = useRestanteMs(vista.ronda?.deadline, "stage");
  const seg = vista.ronda ? Math.ceil(restanteMs / 1000) : null;
  const ultimoSeg = useRef<number | null>(null);
  useEffect(() => {
    if (seg === null || seg <= 0 || seg > SEGUNDOS_URGENTES) {
      ultimoSeg.current = null;
      return;
    }
    if (ultimoSeg.current === seg) return;
    ultimoSeg.current = seg;
    sonido.tictac(seg);
  }, [seg]);

  useEventos("stage", (ev) => {
    if (ev.tipo === "rondaCerrada") sonido.campana();
    if (ev.tipo !== "pasoRevelado") return;
    const { paso, totalPasos, enPodio } = ev;
    const pausaPodio = totalPasos > 3 ? totalPasos - 3 : 0;
    if (enPodio && paso === pausaPodio) sonido.redoble();
    else if (paso === totalPasos) setTimeout(sonido.fanfarria, 250);
    else if (paso > 0) sonido.tada();
  });

  function alternar() {
    const nuevo = !silencio;
    setSilencio(nuevo);
    sonido.guardarSilencio(nuevo);
  }

  return (
    <button
      type="button"
      className="sonido-stage"
      onClick={(e) => {
        e.currentTarget.blur();
        if (activo) alternar();
      }}
      title={activo ? (silencio ? "Activar sonido" : "Silenciar") : "Haz clic para activar el sonido"}
    >
      {!activo ? "🔈 Clic para activar sonido" : silencio ? "🔇" : "🔊"}
    </button>
  );
}
