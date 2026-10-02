// aplicar(estado, comando, actor, ahora) -> Resultado. Punto de entrada único del motor.
// El registro de handlers se compone con lo que exporta cada feature: NO agregues handlers aquí.
import type { Comando } from "../protocolo";
import { entornoPorDefecto } from "./azar";
import type { Actor, Entorno, Estado, Handler, HandlersDe, Resultado, SalidaHandler } from "./tipos";
import { esRechazo } from "./util";
import { comandos as personas } from "./features/personas/comandos";
import { comandos as equipos } from "./features/equipos/comandos";
import { comandos as admin } from "./features/admin/comandos";
import { comandos as pitch } from "./features/pitch/comandos";
import { comandos as reacciones } from "./features/reacciones/comandos";
import { comandos as inversion } from "./features/inversion/comandos";
import { comandos as golden } from "./features/golden/comandos";
import { comandos as revelado } from "./features/revelado/comandos";
import { comandos as proyecto } from "./features/proyecto/comandos";
import { comandos as recap } from "./features/recap/comandos";

// Si agregas un comando al protocolo y olvidas su handler, esto no compila.
const registro: HandlersDe<Comando> = {
  ...personas,
  ...equipos,
  ...admin,
  ...pitch,
  ...reacciones,
  ...inversion,
  ...golden,
  ...revelado,
  ...proyecto,
  ...recap,
};

export function aplicar(
  estado: Estado,
  comando: Comando,
  actor: Actor,
  ahora: number,
  entorno: Entorno = entornoPorDefecto(),
): Resultado {
  const tipo = (comando as { tipo?: unknown } | null)?.tipo;
  const handler =
    typeof tipo === "string" && Object.hasOwn(registro, tipo)
      ? (registro[tipo as Comando["tipo"]] as Handler<Comando>)
      : undefined;
  if (!handler) {
    return { ok: false, error: { codigo: "comando_desconocido", mensaje: "Comando desconocido." } };
  }

  const borrador = structuredClone(estado);
  let salida: SalidaHandler;
  try {
    salida = handler(borrador, comando, actor, { ahora, entorno });
  } catch (err) {
    console.error("Error en handler", tipo, err);
    return {
      ok: false,
      error: { codigo: "interno", mensaje: "Algo falló en el servidor. Intenta de nuevo." },
    };
  }
  if (esRechazo(salida)) return { ok: false, error: salida.rechazo };
  return {
    ok: true,
    estado: borrador,
    eventos: salida?.eventos ?? [],
    respuesta: salida?.respuesta,
    diferible: salida?.diferible ?? false,
  };
}
