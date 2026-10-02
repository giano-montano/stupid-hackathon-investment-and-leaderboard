# 04 — Orden y pitch

**What to build:** El organizador define el orden de los pitches arrastrando los equipos o con un botón "aleatorio". Luego inicia el pitch del equipo que toca. En ese momento:

- todos los celulares muestran la tarjeta del equipo (nombre del equipo y del proyecto);
- los miembros del equipo que pitchea ven "Es tu pitch, suerte 🗣️";
- el stage muestra el pitch actual.

Desde el primer pitch, nadie puede cambiarse de equipo por su cuenta. A partir de ahí, solo el admin puede mover personas, eliminar equipos o editar cualquier equipo.

**Blocked by:** 02 — Equipos; 03 — Admin base

**Status:** ready-for-agent

- [ ] Máquina de estados según `spec.md`: fase del evento `lobby` → `pitches`, y estado por equipo `pendiente` → `pitcheando`. Solo un equipo puede estar activo a la vez. Iniciar el primer pitch cambia la fase a `pitches`.
- [ ] Comandos de admin: `ordenar(lista)`, `ordenAleatorio`, `iniciarPitch(equipo)`, `mover(persona, equipo)`, `eliminarEquipo(equipo)` y `editarEquipo/Proyecto(equipo, campos)`. Todos con tests, incluido el bloqueo de `salirEquipo` del asistente después del primer pitch.
- [ ] La edición del equipo por parte de sus miembros se bloquea cuando empieza su pitch.
- [ ] UI de `/admin`: lista de equipos ordenable (drag and drop), botón aleatorio, botón "Iniciar pitch" en el siguiente equipo, y acciones de mover, eliminar y editar.
- [ ] UI móvil: tarjeta del equipo que pitchea; vista "Es tu pitch" para sus miembros.
- [ ] Stage: pantalla del pitch actual con el nombre del equipo, del proyecto y los miembros con avatar.
- [ ] Dejar previsto en la UI el espacio para la botonera de reacciones (05) y para la inversión (06), sin implementarlos.
