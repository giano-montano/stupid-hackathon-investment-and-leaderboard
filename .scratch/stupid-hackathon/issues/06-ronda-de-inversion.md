# 06 — Ronda de inversión

**What to build:** Terminado el pitch, el organizador abre la ronda de inversión y arranca un timer (30 s por defecto). Cada asistente invierte entre $0 y $1,000,000 ficticios con un slider grande y atajos (0 / 25 / 50 / 100 % / ALL IN 🚀). Puede cambiar su monto hasta que la ronda cierre y ve lo que el servidor registró.

- Los miembros del equipo que pitcheó no pueden invertir.
- Quien no tiene equipo tampoco puede.
- En los últimos 10 s el timer se pone rojo, y se ve en los celulares, en el stage y en el overlay.
- El organizador ve "X/Y invirtieron" y puede sumar +15 s o cerrar antes.
- La ronda se cierra en el servidor, con su alarma.
- Al cerrar, todos ven un teaser sin montos.

**Blocked by:** 04 — Orden y pitch

**Status:** done

- [x] Estado por equipo: `pitcheando` → `invirtiendo(deadline)` → `cerrado`. Comandos de admin: `abrirInversion`, `extender(+15s)` y `cerrarRonda`. Comando de sistema: `vencerRonda`, disparado por la **alarma del Durable Object**.
- [x] Comando `invertir(monto)`: entero de 0 a 1,000,000. Cuenta la última inversión. Error si no tiene equipo, si es su propio equipo, si no hay ronda abierta o si `ahora` > `deadline`, aunque la alarma aún no haya sonado. Todo con tests.
- [x] La tabla de inversiones tiene clave (persona, equipo). Si los borrados de 03 (expulsar/fusionar) quedaron preparados, conectarlos y testearlos ahora.
- [x] Timer: el servidor envía el `deadline` absoluto y su hora actual; el cliente corrige el desfase de reloj.
- [x] "X/Y invirtieron" (solo admin), según la definición de `spec.md`.
- [x] Teaser de cierre para asistentes, stage y overlay: número de inversores con monto > 0. Deja un hueco para el conteo de Golden Tickets de 07.
- [x] **Test de no-spoiler**: ninguna proyección ni evento para asistentes, stage u overlay contiene montos por equipo ni montos individuales de otros. El asistente sí ve su propio monto.
- [x] UI móvil del inversor con el slider, los atajos y el estado confirmado. UI de admin con abrir, +15 s, cerrar y el contador X/Y.

**Notas de implementación:**

- Motor: `src/motor/features/inversion/` (`comandos.ts`, `vistas.ts`, `reglas.ts`, `inversion.test.ts`) y `src/motor/alarma.ts`. `vencerRonda` es idempotente: si la alarma suena antes del deadline no cierra, y el DO la reprograma.
- `reglas.ts` tiene la ÚNICA función de monto efectivo (`montoEfectivo`: monto × 2 con Golden), además de `totalEquipo`, `numInversores`, `teaserDe` y `motivoNoInvierte`. 07 consume el Golden en `cerrar()` de `comandos.ts` (comentario marcado) y 08 hace el ranking con `montoEfectivo` y `totalEquipo`.
- Vistas: `ronda` (asistente: `deadline`, `motivo`, `miMonto`; stage: `deadline`, `inversores`; admin: `invirtieron`/`elegibles`) y `ultimaRonda` (teaser sin montos; el asistente ve además su `miMonto`). El admin tampoco recibe montos.
- UI: `componentes/Temporizador.tsx` (timer reutilizable con estilos en línea, apto para el PiP), `vistas/asistente/inversion/` (slider y teaser), `vistas/stage/pantallas/RondaStage.tsx` y `vistas/admin/secciones/ControlRonda.tsx`.
- Overlay (05): montar `<Temporizador deadline={vista.ronda.deadline} rol="stage" tamano="chico" oscuro />` cuando `vista.ronda` no sea null (y `vista.ronda.inversores` si se quiere mostrar cuántos invirtieron).
