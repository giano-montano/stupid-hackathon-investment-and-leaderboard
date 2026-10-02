// Aporte de la feature "revelado" (ticket 08) a cada proyección por rol.
// Regla: las vistas públicas solo exponen los montos de los equipos YA revelados.
import type { CtxVista, Estado } from "../../tipos";
import { miembrosDe } from "../equipos/vistas";
import { estadoPaso, puestosRevelados, ranking, statsDe, totalPasos, type Puesto } from "./reglas";

function enRevelado(e: Estado): boolean {
  return e.fase === "revelando" || e.fase === "revelado";
}

function puestoPublico(e: Estado, p: Puesto) {
  return {
    equipoId: p.equipo.id,
    nombre: p.equipo.nombre,
    proyecto: p.equipo.proyecto,
    posicion: p.posicion,
    total: p.total,
    inversores: p.inversores,
    miembros: miembrosDe(e, p.equipo.id),
  };
}

/** Estado público del revelado (stage, overlay y admin), o null fuera de las fases de revelado. */
function reveladoPublico(e: Estado) {
  if (!enRevelado(e)) return null;
  const n = ranking(e).length;
  return {
    paso: e.pasoRevelado,
    totalPasos: totalPasos(n),
    /** Equipos en el ranking. */
    totalEquipos: n,
    /** true = la pantalla muestra el podio (3.º, 2.º, 1.º). */
    enPodio: estadoPaso(n, e.pasoRevelado).enPodio,
    /** Puestos ya revelados, del último revelado hacia atrás: [último, …, el recién revelado]. */
    revelados: puestosRevelados(e).map((p) => puestoPublico(e, p)),
  };
}

export function vistaAsistente(e: Estado, personaId: string | null, _cx: CtxVista) {
  if (!enRevelado(e)) return { revelado: null };
  const persona = personaId ? e.personas[personaId] : undefined;
  const revelados = puestosRevelados(e);
  const mio = persona?.equipoId ? revelados.find((p) => p.equipo.id === persona.equipoId) : undefined;
  const n = ranking(e).length;
  // El 1.º es el último en revelarse (revelados va del último lugar hacia arriba).
  const primero = revelados.length === n ? revelados[revelados.length - 1] : undefined;
  const terminado = e.fase === "revelado";
  return {
    revelado: {
      totalEquipos: n,
      /** Posición de mi equipo, solo cuando ya se reveló. */
      miPuesto: mio ? { posicion: mio.posicion, total: mio.total } : null,
      /** Ganador, cuando ya se reveló el 1.º. */
      ganador: primero ? { nombre: primero.equipo.nombre, proyecto: primero.equipo.proyecto } : null,
      terminado,
      /** Stats personales: solo al propio asistente y al terminar el revelado. */
      stats: terminado && personaId && persona ? statsDe(e, personaId) : null,
    },
  };
}

export function vistaStage(e: Estado, _cx: CtxVista) {
  return { revelado: reveladoPublico(e) };
}

export function vistaAdmin(e: Estado, _cx: CtxVista) {
  return {
    revelado: reveladoPublico(e),
    /** Equipos con la ronda cerrada (los que entrarían al ranking). Sin montos. */
    equiposParaRevelar: ranking(e).length,
  };
}

export function vistaRecap(_e: Estado) {
  return {};
}
