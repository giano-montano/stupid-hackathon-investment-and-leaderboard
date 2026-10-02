// Panel del organizador. Cada bloque es una sección en ../secciones: los tickets siguientes
// (equipos, orden, pitch, ronda, revelado, recap) agregan su sección aquí.
import { Logo } from "../../../componentes/Logo";
import { borrarTokenAdmin } from "../../../conexion/sesion";
import { useConexion } from "../../../conexion/hooks";
import type { VistaAdmin } from "../tipos";
import { SeccionAsistentes } from "../secciones/SeccionAsistentes";
import { SeccionDuracion } from "../secciones/SeccionDuracion";
import { SeccionReset } from "../secciones/SeccionReset";
import { SeccionProyectos } from "../secciones/SeccionProyectos";
import { SeccionPitch } from "../secciones/SeccionPitch";
import { SeccionOrden } from "../secciones/SeccionOrden";
import { SeccionRevelado } from "../secciones/SeccionRevelado";

const FASES: Record<VistaAdmin["fase"], string> = {
  lobby: "Lobby",
  pitches: "Pitches",
  revelando: "Revelando",
  revelado: "Revelado",
};

export function PantallaPanel({ vista }: { vista: VistaAdmin }) {
  const { conexion } = useConexion("admin");

  function salir() {
    borrarTokenAdmin();
    conexion.identificar();
  }

  return (
    <div className="admin__panel">
      <header className="admin__cabecera">
        <Logo alto={40} />
        <h1 className="admin__titulo">Admin</h1>
        <span className="admin__chip">Fase: {FASES[vista.fase]}</span>
        <nav className="admin__links">
          <a href="/stage" target="_blank" rel="noreferrer">Stage ↗</a>
          <a href="/overlay" target="_blank" rel="noreferrer">Overlay ↗</a>
          <a href="/recap" target="_blank" rel="noreferrer">Recap ↗</a>
          <button className="admin__link-boton" onClick={salir}>Cerrar sesión</button>
        </nav>
      </header>

      <div className="admin__grid">
        <div className="admin__columna">
          <SeccionOrden vista={vista} />
          <SeccionAsistentes vista={vista} />
        </div>
        <div className="admin__columna">
          <SeccionPitch vista={vista} />
          <SeccionRevelado vista={vista} />
          <SeccionDuracion vista={vista} />
          <SeccionReset />
        </div>
      </div>

      <div className="admin__proyectos">
        <SeccionProyectos vista={vista} />
      </div>
    </div>
  );
}
