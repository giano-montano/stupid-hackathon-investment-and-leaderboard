// Vista del proyector (/stage), pública y de solo lectura. Fondo oscuro, pensada para laptop.
// Elige la sub-pantalla según la fase; cada una vive en ./pantallas.
import { useState } from "react";
import { useConexion } from "../../conexion/hooks";
import { Cargando } from "../../componentes/Cargando";
import { IndicadorConexion } from "../../componentes/IndicadorConexion";
import { PantallaLobby } from "./pantallas/PantallaLobby";
import { PantallaPitch } from "./pantallas/PantallaPitch";
import { PantallaRevelado } from "./pantallas/PantallaRevelado";
import { MandoStage } from "./MandoStage";
import { SonidoStage } from "./SonidoStage";
import { AnunciosGolden } from "../../componentes/AnunciosGolden";
import { leerTokenAdmin } from "../../conexion/sesion";
import "./stage.css";

export default function VistaStage() {
  const { vista, estadoSocket } = useConexion("stage");
  const [tieneAdmin] = useState(() => Boolean(leerTokenAdmin()));

  if (!vista) {
    return (
      <div className="stage">
        <Cargando texto="Conectando…" />
      </div>
    );
  }

  let pantalla;
  switch (vista.fase) {
    case "pitches":
      pantalla = <PantallaPitch vista={vista} />;
      break;
    case "revelando":
    case "revelado":
      pantalla = <PantallaRevelado vista={vista} />;
      break;
    default:
      pantalla = <PantallaLobby vista={vista} />;
  }

  return (
    <div className="stage">
      <IndicadorConexion estado={estadoSocket} />
      {pantalla}
      <AnunciosGolden />
      <SonidoStage vista={vista} />
      {/* Solo la laptop con sesión de admin controla el revelado desde aquí. */}
      {tieneAdmin && <MandoStage vista={vista} />}
    </div>
  );
}
