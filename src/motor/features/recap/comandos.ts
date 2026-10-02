// Handlers de la feature "recap" (ticket 10).
import type { ComandoRecap } from "../../../protocolo";
import type { HandlersDe } from "../../tipos";
import { exigirAdmin, rechazar } from "../../util";

export const comandos: HandlersDe<ComandoRecap> = {
  publicarRecap(e, cmd, actor) {
    const noAdmin = exigirAdmin(actor);
    if (noAdmin) return noAdmin;
    if (typeof cmd.publicar !== "boolean") return rechazar("recap_invalido", "Comando inválido.");
    if (cmd.publicar && e.fase !== "revelado") {
      return rechazar("fase_invalida", "El recap se publica cuando termina el revelado.");
    }
    e.recapPublicado = cmd.publicar;
  },
};
