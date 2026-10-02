// Vista del proyector (/stage), pública y de solo lectura. Fondo oscuro, pensada para laptop.
// Elige la sub-pantalla según la fase; cada una vive en ./pantallas.
import { useConexion } from "../../conexion/hooks";
import { Cargando } from "../../componentes/Cargando";
import { IndicadorConexion } from "../../componentes/IndicadorConexion";
import { PantallaLobby } from "./pantallas/PantallaLobby";
import "./stage.css";

export default function VistaStage() {
  const { vista, estadoSocket } = useConexion("stage");

  if (!vista) {
    return (
      <div className="stage">
        <Cargando texto="Conectando…" />
      </div>
    );
  }

  let pantalla;
  // Tickets siguientes: ramas por fase (pitch actual / ronda / teaser / revelado).
  switch (vista.fase) {
    default:
      pantalla = <PantallaLobby vista={vista} />;
  }

  return (
    <div className="stage">
      <IndicadorConexion estado={estadoSocket} />
      {pantalla}
    </div>
  );
}
