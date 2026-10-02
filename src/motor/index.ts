// API pública del motor puro. El DO y los tests importan desde aquí.
export { aplicar } from "./aplicar";
export { estadoInicial, rehidratar, type Estado } from "./estado";
export { vistaAsistente, vistaStage, vistaAdmin, vistaRecap } from "./proyecciones";
export type { VistaAsistente, VistaStage, VistaAdmin, VistaRecap } from "./proyecciones";
export { resolverActor } from "./identidad";
export { proximaAlarma, comandoAlarma } from "./alarma";
export { azarCripto, azarDeterminista, entornoPorDefecto } from "./azar";
export type * from "./tipos";
