// Vista del asistente (/), mobile-first. Elige la sub-pantalla según la vista del servidor.
// Cada sub-pantalla vive en su propio archivo dentro de ./pantallas.
import { useEffect, useState } from "react";
import { useConexion } from "../../conexion/hooks";
import { borrarTokenSesion, leerTokenSesion } from "../../conexion/sesion";
import { Cargando } from "../../componentes/Cargando";
import { IndicadorConexion } from "../../componentes/IndicadorConexion";
import { PantallaEntrar } from "./pantallas/PantallaEntrar";
import { PantallaSinEquipo } from "./pantallas/PantallaSinEquipo";
import { PantallaMiEquipo } from "./pantallas/PantallaMiEquipo";
import { useCodigoPendiente } from "./codigoPendiente";
import { PantallaNuestroProyecto } from "./pantallas/PantallaNuestroProyecto";
import { useNuestroProyecto } from "./nuestroProyecto";
import "./asistente.css";

export default function VistaAsistente() {
  const { vista, estadoSocket, identificado } = useConexion("asistente");
  const [sesionCerrada, setSesionCerrada] = useState(false);
  const [codigoPendiente, descartarCodigo] = useCodigoPendiente();
  const proyecto = useNuestroProyecto(vista?.miProyecto?.finEvento ?? null);

  // Token guardado pero el servidor no lo reconoce (expulsado o reset): se olvida y se vuelve a entrar.
  useEffect(() => {
    if (identificado && vista && !vista.yo && leerTokenSesion()) {
      borrarTokenSesion();
      setSesionCerrada(true);
    }
  }, [identificado, vista]);

  if (!vista) return <Cargando texto="Conectando…" />;

  let pantalla;
  if (!vista.yo) pantalla = <PantallaEntrar sesionCerrada={sesionCerrada} codigoEquipo={codigoPendiente} />;
  // Tickets siguientes: agregar aquí ramas por fase/estado (pitch, inversión, revelado…).
  else if (!vista.miEquipo)
    pantalla = (
      <PantallaSinEquipo yo={vista.yo} codigoPendiente={codigoPendiente} descartarCodigo={descartarCodigo} />
    );
  else if (proyecto.abierto && vista.miProyecto)
    pantalla = (
      <PantallaNuestroProyecto
        yo={vista.yo}
        equipo={vista.miEquipo}
        proyecto={vista.miProyecto}
        alVolver={proyecto.cerrar}
      />
    );
  else
    pantalla = (
      <PantallaMiEquipo
        vista={vista}
        yo={vista.yo}
        equipo={vista.miEquipo}
        codigoPendiente={codigoPendiente}
        descartarCodigo={descartarCodigo}
      />
    );

  return (
    <div className="asistente">
      <IndicadorConexion estado={estadoSocket} />
      {pantalla}
    </div>
  );
}
