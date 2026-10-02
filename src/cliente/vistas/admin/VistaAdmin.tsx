// Vista del organizador (/admin), pensada para laptop. Sin token válido muestra el login con PIN;
// con token, el panel. Cada sub-pantalla vive en ./pantallas.
import { useEffect } from "react";
import { useConexion } from "../../conexion/hooks";
import { borrarTokenAdmin, leerTokenAdmin } from "../../conexion/sesion";
import { Cargando } from "../../componentes/Cargando";
import { IndicadorConexion } from "../../componentes/IndicadorConexion";
import { PantallaLogin } from "./pantallas/PantallaLogin";
import { PantallaPanel } from "./pantallas/PantallaPanel";
import "./admin.css";

export default function VistaAdmin() {
  const { vista, estadoSocket, identificado } = useConexion("admin");

  // Token guardado que el servidor ya no reconoce: se olvida y se vuelve a pedir el PIN.
  useEffect(() => {
    if (identificado && vista === null && leerTokenAdmin()) borrarTokenAdmin();
  }, [identificado, vista]);

  if (vista === undefined) return <Cargando texto="Conectando…" />;

  return (
    <div className="admin">
      <IndicadorConexion estado={estadoSocket} />
      {vista === null ? <PantallaLogin /> : <PantallaPanel vista={vista} />}
    </div>
  );
}
