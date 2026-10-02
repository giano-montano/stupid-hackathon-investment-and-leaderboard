# 09 — Nuestro proyecto

**What to build:** En la sección "Nuestro proyecto" del celular, cualquier miembro de un equipo agrega o edita los datos del proyecto:

- link de GitHub;
- link de las slides;
- link del video o demo;
- una descripción de una línea.

Todo es opcional. Pueden editarlo desde que crean el equipo hasta 7 días después del evento. El organizador puede editar el proyecto de cualquier equipo en cualquier momento.

**Blocked by:** 02 — Equipos; 03 — Admin base

**Status:** ready-for-agent

- [ ] Comando `editarProyecto(links, descripción)` para miembros y para el admin. Validar que los links sean URLs http(s) y la longitud de la descripción (≤ 140). Fuera de la ventana (fecha del evento + 7 días, con la fecha del evento en la configuración) responde error al miembro, pero el admin siempre puede editar. Con tests.
- [ ] Estos campos son independientes de la edición del nombre del equipo y del proyecto, que se bloquea al iniciar el pitch (04).
- [ ] Como el asistente puede volver días después, la UI debe funcionar fuera del flujo del juego: con la sesión guardada se entra directo a "Nuestro proyecto".
- [ ] UI del admin para editar el proyecto de cualquier equipo.
