// Lanzador del overlay Document Picture-in-Picture (/overlay). Ticket 05.
// Un botón abre una mini ventana (400×120) siempre encima, pensada para una esquina sobre el PPT.
// El contenido se dibuja con un portal de React dentro del documento de la ventana PiP, así que
// comparte la conexión (rol "stage") y el estado de esta pestaña. Sin soporte de PiP (Firefox,
// Safari), el mismo contenido se muestra aquí mismo.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useConexion } from "../../conexion/hooks";
import { IndicadorConexion } from "../../componentes/IndicadorConexion";
import { Logo } from "../../componentes/Logo";
import { ContenidoOverlay } from "./ContenidoOverlay";
import { abrirPip, soportaPip } from "./pip";
import "./overlay.css";

const ANCHO = 400;
const ALTO = 120;

export default function VistaOverlay() {
  const { vista, estadoSocket } = useConexion("stage");
  const [pip, setPip] = useState<Window | null>(null);
  const [error, setError] = useState<string | null>(null);
  const soportado = soportaPip();

  useEffect(() => {
    if (!pip) return;
    const alCerrar = () => setPip(null);
    pip.addEventListener("pagehide", alCerrar);
    return () => pip.removeEventListener("pagehide", alCerrar);
  }, [pip]);

  async function abrir() {
    setError(null);
    try {
      setPip(await abrirPip(ANCHO, ALTO));
    } catch (e) {
      console.error(e);
      setError("No se pudo abrir la ventana PiP. Vuelve a intentarlo (necesita un clic).");
    }
  }

  return (
    <div className="overlay-lanzador">
      <IndicadorConexion estado={estadoSocket} />
      <header className="overlay-lanzador__cabecera">
        <Logo oscuro alto={40} />
        <h1>Overlay de reacciones</h1>
      </header>

      {soportado ? (
        <>
          <p className="overlay-lanzador__texto">
            Abre la mini ventana, arrástrala a una esquina y luego pon el PPT en pantalla completa: se queda siempre
            encima. Deja esta pestaña abierta (puede quedar detrás).
          </p>
          {pip ? (
            <button className="boton boton--secundario" type="button" onClick={() => pip.close()}>
              Cerrar PiP
            </button>
          ) : (
            <button className="boton" type="button" onClick={abrir}>
              Abrir PiP 📺
            </button>
          )}
          {error && <p className="error-texto">{error}</p>}
        </>
      ) : (
        <p className="overlay-lanzador__aviso">
          ⚠️ Este navegador no soporta Document Picture-in-Picture (usa Chrome o Edge de escritorio). Te mostramos el
          overlay aquí mismo: puedes achicar esta ventana y ponerla encima.
        </p>
      )}

      {pip ? (
        <>
          <p className="overlay-lanzador__texto">✅ PiP abierto.</p>
          {createPortal(<ContenidoOverlay vista={vista} />, pip.document.body)}
        </>
      ) : (
        // Vista previa del tamaño del PiP; sin soporte, ocupa la pestaña (fallback).
        <div
          className={soportado ? "overlay-lanzador__vista-previa" : "overlay-lanzador__completo"}
          style={soportado ? { width: ANCHO, height: ALTO } : undefined}
        >
          <ContenidoOverlay vista={vista} />
        </div>
      )}
    </div>
  );
}
