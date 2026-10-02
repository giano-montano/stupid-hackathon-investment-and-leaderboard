import type { VistaAsistente } from "../../../motor/proyecciones";

export type { VistaAsistente };
/** La persona ya identificada (vista.yo no nulo). */
export type Yo = NonNullable<VistaAsistente["yo"]>;
