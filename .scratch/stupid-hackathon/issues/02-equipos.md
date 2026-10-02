# 02 — Equipos (asistente)

**What to build:** Un asistente crea un equipo con su nombre (el nombre del proyecto es opcional) y ve en grande un código de 4 letras y un QR. Sus compañeros se unen ingresando el código o escaneando ese QR. Mientras el evento está en `lobby`, un asistente puede salir de su equipo o cambiarse a otro. Cualquier miembro puede editar el nombre del equipo y del proyecto. Quien no tiene equipo ve un recordatorio. El stage muestra en vivo los equipos y cuántos miembros tiene cada uno.

**Blocked by:** 01 — Esqueleto y entrar

**Status:** ready-for-agent

- [ ] Comandos del motor: `crearEquipo`, `unirseEquipo(codigo)`, `salirEquipo` y `editarEquipo`, con tests.
- [ ] Código de equipo: 4 letras mayúsculas, único y sin caracteres ambiguos (O/0, I/1).
- [ ] Un código inválido devuelve un error claro en la UI.
- [ ] Escanear el QR del equipo abre `/` con el código precargado. Si el asistente aún no entró, primero entra y luego se une solo.
- [ ] Salir o cambiarse de equipo solo se permite en fase `lobby`; después del primer pitch, el motor responde error. Por ahora la fase es siempre `lobby`; dejar test con el estado forzado.
- [ ] Unirse a un equipo se permite en cualquier fase.
- [ ] Editar nombre de equipo/proyecto se permite a miembros hasta que su pitch empiece (con test sobre el estado del equipo).
- [ ] UI móvil: crear / unirme / ver mi equipo (código + QR + miembros con avatar) / editar.
- [ ] Stage lobby: lista de equipos con sus miembros y avatares.
