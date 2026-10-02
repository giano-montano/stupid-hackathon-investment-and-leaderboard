// Handlers de la feature "proyecto" (ticket 09). Ver "Receta: agregar un comando" en CLAUDE.md.
// Los links y la descripción viven en el Equipo (slice "equipos"); aquí solo se editan.
import type { ComandoProyecto } from "../../../protocolo";
import type { HandlersDe } from "../../tipos";
import { esRechazo, exigirAsistente, rechazar } from "../../util";
import type { Equipo } from "../equipos/estado";
import { CAMPOS_LINK, DESCRIPCION_MAX, finVentanaProyecto, limpiarDescripcion, validarLink } from "./reglas";

const NOMBRE_LINK = { github: "de GitHub", slides: "de las slides", video: "del video" } as const;

export const comandos: HandlersDe<ComandoProyecto> = {
  editarProyecto(e, cmd, actor, { ahora }) {
    let equipo: Equipo | undefined;
    if (actor.tipo === "admin") {
      if (typeof cmd.equipoId !== "string" || !e.equipos[cmd.equipoId]) {
        return rechazar("equipo_inexistente", "Ese equipo no existe.");
      }
      equipo = e.equipos[cmd.equipoId];
    } else {
      const yo = exigirAsistente(e, actor);
      if (esRechazo(yo)) return yo;
      equipo = yo.equipoId ? e.equipos[yo.equipoId] : undefined;
      if (!equipo) return rechazar("sin_equipo", "No estás en ningún equipo.");
      if (ahora >= finVentanaProyecto(e.config.fechaEvento)) {
        return rechazar(
          "ventana_cerrada",
          "La edición del proyecto ya cerró (7 días después del evento). Si falta algo, escríbele al organizador.",
        );
      }
    }

    const links = cmd.links;
    if (links !== undefined && (typeof links !== "object" || links === null || Array.isArray(links))) {
      return rechazar("link_invalido", "Links inválidos.");
    }
    if (links === undefined && cmd.descripcion === undefined) {
      return rechazar("sin_cambios", "No hay nada que cambiar.");
    }

    const nuevos = { ...equipo.links };
    if (links) {
      for (const campo of CAMPOS_LINK) {
        if (links[campo] === undefined) continue;
        const r = validarLink(links[campo]);
        if (!r.ok) {
          return rechazar(
            "link_invalido",
            `El link ${NOMBRE_LINK[campo]} no parece una URL. Pégalo tal cual (ej. github.com/tu-usuario/repo), sin espacios.`,
          );
        }
        nuevos[campo] = r.link;
      }
    }

    let descripcion = equipo.descripcion;
    if (cmd.descripcion !== undefined) {
      if (typeof cmd.descripcion !== "string") return rechazar("descripcion_invalida", "Descripción inválida.");
      descripcion = limpiarDescripcion(cmd.descripcion);
      if (descripcion.length > DESCRIPCION_MAX) {
        return rechazar(
          "descripcion_invalida",
          `La descripción puede tener hasta ${DESCRIPCION_MAX} caracteres (una línea).`,
        );
      }
    }

    equipo.links = nuevos;
    equipo.descripcion = descripcion;
  },
};
