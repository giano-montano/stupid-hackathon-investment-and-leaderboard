// Lobby del stage: QR de entrada en grande + contador en vivo de personas conectadas.
// Con equipos, el QR y el contador pasan a una columna izquierda y los equipos a la derecha,
// para que todo entre en una pantalla de proyector (1366×768 incluido) sin hacer scroll.
import { AnimatePresence, motion } from "motion/react";
import { Logo } from "../../../componentes/Logo";
import { QR } from "../../../componentes/QR";
import type { VistaStage } from "../tipos";
import { EquiposLobby } from "./EquiposLobby";

export function PantallaLobby({ vista }: { vista: VistaStage }) {
  const urlEntrada = `${location.origin}/`;
  const { conectadas, registradas } = vista.personas;
  const conEquipos = vista.equipos.length > 0;

  return (
    <div className={`stage__lobby${conEquipos ? " stage__lobby--con-equipos" : ""}`}>
      <header className="stage__cabecera">
        <Logo oscuro alto={72} />
        <div>
          <h1 className="stage__titulo">Stupid Hackathon</h1>
          <p className="stage__lema">Proyectos inútiles. Inversiones ficticias. Gloria real.</p>
        </div>
      </header>

      <div className="stage__lobby-zona">
        <main className="stage__lobby-cuerpo">
          <div className="stage__qr">
            <QR valor={urlEntrada} tamano={360} />
            <p className="stage__url">{urlEntrada.replace(/^https?:\/\//, "")}</p>
          </div>

          <div className="stage__contador">
            <p className="stage__contador-etiqueta">Escanea y entra 📱</p>
            <AnimatePresence mode="popLayout">
              <motion.span
                key={conectadas}
                className="stage__contador-numero"
                initial={{ y: 40, opacity: 0, scale: 0.6 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: -40, opacity: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 18 }}
              >
                {conectadas}
              </motion.span>
            </AnimatePresence>
            <p className="stage__contador-etiqueta">
              {conectadas === 1 ? "persona conectada" : "personas conectadas"}
            </p>
            {registradas > conectadas && (
              <p className="stage__contador-detalle">{registradas} registradas en total</p>
            )}
          </div>
        </main>

        <EquiposLobby equipos={vista.equipos} />
      </div>
    </div>
  );
}
