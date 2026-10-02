// Reglas puras del revelado (ticket 08): ranking, pasos y stats personales.
// El recap (10) reutiliza `ranking`.
import type { Estado } from "../../tipos";
import type { Equipo } from "../equipos/estado";
import { montoEfectivo, numInversores, totalEquipo } from "../inversion/reglas";

export interface Puesto {
  equipo: Equipo;
  /** Posición final (1 = ganador). Con empate total (monto e inversores) se comparte. */
  posicion: number;
  /** Suma cruda de montos efectivos. */
  total: number;
  /** Inversores con monto > 0 (primer desempate). */
  inversores: number;
}

/**
 * Ranking final, del 1.º al último. Solo entran los equipos con la ronda cerrada.
 * Orden: total desc, luego inversores desc; si persiste el empate, la posición se comparte
 * (1, 1, 3…). A igualdad, el orden de pitch decide quién se muestra antes (solo visual).
 */
export function ranking(e: Estado): Puesto[] {
  const filas = Object.values(e.equipos)
    .filter((eq) => eq.estado === "cerrado")
    .map((equipo) => ({ equipo, total: totalEquipo(e, equipo.id), inversores: numInversores(e, equipo.id) }))
    .sort(
      (a, b) =>
        b.total - a.total ||
        b.inversores - a.inversores ||
        a.equipo.orden - b.equipo.orden ||
        a.equipo.creadoEn - b.equipo.creadoEn,
    );
  const puestos: Puesto[] = [];
  filas.forEach((f, i) => {
    const prev = puestos[i - 1];
    const empata = prev && prev.total === f.total && prev.inversores === f.inversores;
    puestos.push({ ...f, posicion: empata ? prev.posicion : i + 1 });
  });
  return puestos;
}

/** Equipos que forman el podio (los 3 últimos en revelarse). */
export const TAM_PODIO = 3;

/**
 * Secuencia del revelado para `n` equipos en el ranking. Cada paso es lo que pasa al avanzar:
 * - con más de 3 equipos: del último al 4.º de uno en uno, luego una pausa ("podio": la
 *   pantalla cambia al podio vacío), y luego 3.º, 2.º y 1.º;
 * - con 3 o menos, la pantalla empieza ya en el podio y cada paso revela un puesto.
 */
export function totalPasos(n: number): number {
  return n > TAM_PODIO ? n + 1 : n;
}

/** Estado derivado del paso actual: cuántos equipos van revelados y si se muestra el podio. */
export function estadoPaso(n: number, paso: number): { revelados: number; enPodio: boolean } {
  if (n <= TAM_PODIO) return { revelados: paso, enPodio: true };
  const fuera = n - TAM_PODIO;
  if (paso <= fuera) return { revelados: paso, enPodio: false };
  return { revelados: paso - 1, enPodio: true };
}

/**
 * Puestos ya revelados, en el orden en que se revelaron (del último hacia el 1.º).
 * Fuera de las fases de revelado devuelve [] (nada de montos antes).
 */
export function puestosRevelados(e: Estado): Puesto[] {
  if (e.fase !== "revelando" && e.fase !== "revelado") return [];
  const r = ranking(e);
  const { revelados } = estadoPaso(r.length, e.pasoRevelado);
  return r.slice(r.length - revelados).reverse();
}

/** Stats personales (solo al propio asistente, tras el revelado). */
export function statsDe(e: Estado, personaId: string) {
  const r = ranking(e);
  const posicionDe = new Map(r.map((p) => [p.equipo.id, p]));
  let totalInvertido = 0;
  let mejor: Puesto | null = null;
  for (const inv of Object.values(e.inversiones)) {
    if (inv.personaId !== personaId) continue;
    totalInvertido += montoEfectivo(inv);
    const p = posicionDe.get(inv.equipoId);
    if (inv.monto > 0 && p && (!mejor || r.indexOf(p) < r.indexOf(mejor))) mejor = p;
  }
  return {
    /** Total efectivo invertido en toda la noche (Golden duplica). */
    totalInvertido,
    /** Equipo con mejor posición final entre aquellos en los que invirtió > 0. */
    mejorInversion: mejor ? { equipoId: mejor.equipo.id, nombre: mejor.equipo.nombre, posicion: mejor.posicion } : null,
  };
}
