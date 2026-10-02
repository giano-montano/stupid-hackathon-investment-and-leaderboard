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
import { PantallaPitch } from "./pantallas/PantallaPitch";
import { useCodigoPendiente } from "./codigoPendiente";
import { PantallaNuestroProyecto } from "./pantallas/PantallaNuestroProyecto";
import { abrirNuestroProyecto, useNuestroProyecto } from "./nuestroProyecto";
import { TeaserRonda } from "./inversion/TeaserRonda";
import { PantallaRevelado } from "./pantallas/PantallaRevelado";
import "./asistente.css";

export default function VistaAsistente() {
  const { vista, estadoSocket, identificado } = useConexion("asistente");
  const [sesionCerrada, setSesionCerrada] = useState(false);
  const [codigoPendiente, descartarCodigo] = useCodigoPendiente();
  const proyecto = useNuestroProyecto(vista?.miProyecto?.finEvento ?? null);
  /** Id del pitch cuya tarjeta el asistente cerró para ver su equipo (vuelve sola con el siguiente pitch). */
  const [verPitchDe, setVerPitchDe] = useState<string | null>(null);
  /** Equipo cuyo teaser de cierre (06) ya se descartó. */
  const [teaserVisto, setTeaserVisto] = useState<string | null>(null);

  // Token guardado pero el servidor no lo reconoce (expulsado o reset): se olvida y se vuelve a entrar.
  useEffect(() => {
    if (identificado && vista && !vista.yo && leerTokenSesion()) {
      borrarTokenSesion();
      setSesionCerrada(true);
    }
  }, [identificado, vista]);

  if (!vista) return <Cargando texto="Conectando…" />;

  // Pitch en curso (04): se muestra la tarjeta salvo que el asistente pida ver su equipo / unirse,
  // o que haya escaneado un QR de equipo sin tener uno (se une solo en PantallaSinEquipo).
  // Abrir la ronda (06) vuelve a mostrar la tarjeta a quien tiene equipo, aunque la haya cerrado.
  const clavePitch = vista.pitchActual
    ? `${vista.pitchActual.id}${vista.ronda && vista.miEquipo ? ":ronda" : ""}`
    : null;
  const verPitch =
    vista.yo && vista.pitchActual && verPitchDe !== clavePitch && !(codigoPendiente && !vista.miEquipo);

  let pantalla;
  if (!vista.yo) pantalla = <PantallaEntrar sesionCerrada={sesionCerrada} codigoEquipo={codigoPendiente} />;
  else if (vista.revelado && !proyecto.abierto)
    pantalla = (
      <PantallaRevelado
        revelado={vista.revelado}
        yo={vista.yo}
        tengoEquipo={Boolean(vista.miEquipo)}
        recapPublicado={vista.recapPublicado}
        alAbrirProyecto={vista.miProyecto ? abrirNuestroProyecto : undefined}
      />
    );
  else if (verPitch && vista.pitchActual)
    pantalla = (
      <PantallaPitch
        vista={vista}
        yo={vista.yo}
        pitch={vista.pitchActual}
        alVerEquipo={() => setVerPitchDe(clavePitch)}
        alUnirme={() => setVerPitchDe(clavePitch)}
      />
    );
  else if (!vista.miEquipo)
    pantalla = (
      <PantallaSinEquipo
        yo={vista.yo}
        codigoPendiente={codigoPendiente}
        descartarCodigo={descartarCodigo}
        puedeCrear={vista.fase === "lobby"}
      />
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
      {vista.yo && vista.pitchActual && !verPitch && (
        <button className="asistente__volver-pitch" type="button" onClick={() => setVerPitchDe(null)}>
          {vista.ronda ? "💸 Ronda abierta" : "🎤 Pitcheando"}: <strong>{vista.pitchActual.nombre}</strong> ·{" "}
          {vista.ronda ? "Invertir" : "Ver pitch"}
        </button>
      )}
      {vista.yo && !vista.revelado && !vista.pitchActual && vista.ultimaRonda && teaserVisto !== vista.ultimaRonda.equipoId && (
        <div className="asistente-inv__teaser-envoltorio">
          <TeaserRonda
            teaser={vista.ultimaRonda}
            esMiEquipo={vista.miEquipo?.id === vista.ultimaRonda.equipoId}
            alCerrar={() => setTeaserVisto(vista.ultimaRonda?.equipoId ?? null)}
          />
        </div>
      )}
      {pantalla}
    </div>
  );
}
