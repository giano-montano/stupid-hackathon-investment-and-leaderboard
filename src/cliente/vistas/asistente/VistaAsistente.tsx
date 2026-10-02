// Vista del asistente (/), mobile-first. Elige la sub-pantalla según la vista del servidor.
// Cada sub-pantalla vive en su propio archivo dentro de ./pantallas.
import { useEffect, useState } from "react";
import { useConexion } from "../../conexion/hooks";
import { borrarTokenSesion, leerTokenSesion } from "../../conexion/sesion";
import { Cargando } from "../../componentes/Cargando";
import { IndicadorConexion } from "../../componentes/IndicadorConexion";
import { PantallaEntrar } from "./pantallas/PantallaEntrar";
import { PantallaDentro } from "./pantallas/PantallaDentro";
import "./asistente.css";

export default function VistaAsistente() {
  const { vista, estadoSocket, identificado } = useConexion("asistente");
  const [sesionCerrada, setSesionCerrada] = useState(false);

  // Token guardado pero el servidor no lo reconoce (expulsado o reset): se olvida y se vuelve a entrar.
  useEffect(() => {
    if (identificado && vista && !vista.yo && leerTokenSesion()) {
      borrarTokenSesion();
      setSesionCerrada(true);
    }
  }, [identificado, vista]);

  if (!vista) return <Cargando texto="Conectando…" />;

  let pantalla;
  if (!vista.yo) pantalla = <PantallaEntrar sesionCerrada={sesionCerrada} />;
  // Tickets siguientes: agregar aquí ramas por fase/estado (equipo, pitch, inversión, revelado…).
  else pantalla = <PantallaDentro vista={vista} yo={vista.yo} />;

  return (
    <div className="asistente">
      <IndicadorConexion estado={estadoSocket} />
      {pantalla}
    </div>
  );
}
