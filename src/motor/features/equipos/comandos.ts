// Handlers de la feature "equipos" (ticket 02). Ver "Receta: agregar un comando" en CLAUDE.md.
import type { ComandoEquipos, RespuestaEquipo } from "../../../protocolo";
import type { Azar, Estado, HandlersDe } from "../../tipos";
import { esRechazo, exigirAsistente, rechazar } from "../../util";
import type { Persona } from "../personas/estado";
import type { Equipo } from "./estado";

export const NOMBRE_EQUIPO_MAX = 32;
export const PROYECTO_MAX = 48;
/** Letras permitidas en el código: A-Z sin las ambiguas O e I (y sin dígitos). */
export const LETRAS_CODIGO = "ABCDEFGHJKLMNPQRSTUVWXYZ";

function limpiar(texto: string): string {
  return texto.trim().replace(/\s+/g, " ");
}

/** Normaliza lo que escribe el usuario: sin espacios, en mayúsculas. */
export function normalizarCodigo(codigo: string): string {
  return codigo.replace(/\s+/g, "").toUpperCase();
}

function generarCodigo(e: Estado, azar: Azar): string {
  const usados = new Set(Object.values(e.equipos).map((eq) => eq.codigo));
  const n = LETRAS_CODIGO.length;
  const deIndice = (k: number) => {
    let c = "";
    for (let i = 0; i < 4; i++, k = Math.floor(k / n)) c = LETRAS_CODIGO[k % n] + c;
    return c;
  };
  for (let intento = 0; intento < 1000; intento++) {
    const c = deIndice(azar.entero(n ** 4));
    if (!usados.has(c)) return c;
  }
  // Respaldo (prácticamente imposible con ~10 equipos): el primero libre.
  for (let k = 0; ; k++) if (!usados.has(deIndice(k))) return deIndice(k);
}

/** Valida nombre de equipo; devuelve el nombre limpio o un rechazo. */
function validarNombre(nombre: unknown) {
  if (typeof nombre !== "string") return rechazar("nombre_equipo_invalido", "Ponle nombre al equipo.");
  const limpio = limpiar(nombre);
  if (limpio.length < 1 || limpio.length > NOMBRE_EQUIPO_MAX) {
    return rechazar(
      "nombre_equipo_invalido",
      `El nombre del equipo debe tener entre 1 y ${NOMBRE_EQUIPO_MAX} caracteres.`,
    );
  }
  return limpio;
}

function validarProyecto(proyecto: unknown) {
  if (typeof proyecto !== "string") return rechazar("proyecto_invalido", "Nombre de proyecto inválido.");
  const limpio = limpiar(proyecto);
  if (limpio.length > PROYECTO_MAX) {
    return rechazar("proyecto_invalido", `El nombre del proyecto puede tener hasta ${PROYECTO_MAX} caracteres.`);
  }
  return limpio;
}

/** Cambiarse o salir de equipo por cuenta propia solo se permite en el lobby. */
function bloqueoCambio(e: Estado) {
  if (e.fase !== "lobby") {
    return rechazar(
      "cambio_bloqueado",
      "Ya empezaron los pitches: no puedes cambiarte de equipo. Pídeselo al organizador.",
    );
  }
  return null;
}

/** Saca a la persona de su equipo; si el equipo queda vacío y aún está pendiente, se elimina. */
function sacarDeEquipo(e: Estado, persona: Persona): void {
  const anterior = persona.equipoId;
  persona.equipoId = null;
  if (!anterior) return;
  const equipo = e.equipos[anterior];
  if (!equipo || equipo.estado !== "pendiente") return;
  const quedan = Object.values(e.personas).some((p) => p.equipoId === anterior);
  if (!quedan) delete e.equipos[anterior];
}

export const comandos: HandlersDe<ComandoEquipos> = {
  crearEquipo(e, cmd, actor, { ahora, entorno }) {
    const yo = exigirAsistente(e, actor);
    if (esRechazo(yo)) return yo;
    const nombre = validarNombre(cmd.nombre);
    if (esRechazo(nombre)) return nombre;
    const proyecto = cmd.proyecto === undefined || cmd.proyecto === null ? "" : validarProyecto(cmd.proyecto);
    if (esRechazo(proyecto)) return proyecto;
    if (yo.equipoId) {
      const bloqueo = bloqueoCambio(e);
      if (bloqueo) return bloqueo;
      sacarDeEquipo(e, yo);
    } else if (e.fase !== "lobby") {
      // Tras el primer pitch no se crean equipos (evita cuentas extra con cheque propio);
      // quien llega tarde se une a uno existente con su código.
      return rechazar("equipos_cerrados", "Ya empezaron los pitches: únete a un equipo existente con su código.");
    }

    const id = entorno.azar.id();
    const codigo = generarCodigo(e, entorno.azar);
    const equipo: Equipo = {
      id,
      codigo,
      nombre,
      proyecto,
      creadoEn: ahora,
      orden: Math.max(-1, ...Object.values(e.equipos).map((eq) => eq.orden)) + 1,
      estado: "pendiente",
      deadline: null,
      links: { github: null, slides: null, video: null },
      descripcion: "",
    };
    e.equipos[id] = equipo;
    yo.equipoId = id;
    const respuesta: RespuestaEquipo = { equipoId: id, codigo };
    return { respuesta };
  },

  unirseEquipo(e, cmd, actor) {
    const yo = exigirAsistente(e, actor);
    if (esRechazo(yo)) return yo;
    if (typeof cmd.codigo !== "string") return rechazar("codigo_invalido", "Escribe el código del equipo.");
    const codigo = normalizarCodigo(cmd.codigo);
    if (!/^[A-Z]{4}$/.test(codigo)) {
      return rechazar("codigo_invalido", "El código tiene 4 letras. Revísalo con tu equipo.");
    }
    const equipo = Object.values(e.equipos).find((eq) => eq.codigo === codigo);
    if (!equipo) {
      return rechazar("codigo_invalido", `No existe ningún equipo con el código ${codigo}.`);
    }
    const respuesta: RespuestaEquipo = { equipoId: equipo.id, codigo };
    if (yo.equipoId === equipo.id) return { respuesta };
    if (yo.equipoId) {
      const bloqueo = bloqueoCambio(e);
      if (bloqueo) return bloqueo;
      sacarDeEquipo(e, yo);
    }
    yo.equipoId = equipo.id;
    return { respuesta };
  },

  salirEquipo(e, _cmd, actor) {
    const yo = exigirAsistente(e, actor);
    if (esRechazo(yo)) return yo;
    if (!yo.equipoId) return rechazar("sin_equipo", "No estás en ningún equipo.");
    const bloqueo = bloqueoCambio(e);
    if (bloqueo) return bloqueo;
    sacarDeEquipo(e, yo);
  },

  editarEquipo(e, cmd, actor) {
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
      if (equipo.estado !== "pendiente") {
        return rechazar("edicion_bloqueada", "Tu pitch ya empezó: ya no puedes editar el equipo.");
      }
    }
    if (cmd.nombre === undefined && cmd.proyecto === undefined) {
      return rechazar("sin_cambios", "No hay nada que cambiar.");
    }
    if (cmd.nombre !== undefined) {
      const nombre = validarNombre(cmd.nombre);
      if (esRechazo(nombre)) return nombre;
      equipo.nombre = nombre;
    }
    if (cmd.proyecto !== undefined) {
      const proyecto = validarProyecto(cmd.proyecto);
      if (esRechazo(proyecto)) return proyecto;
      equipo.proyecto = proyecto;
    }
  },
};
