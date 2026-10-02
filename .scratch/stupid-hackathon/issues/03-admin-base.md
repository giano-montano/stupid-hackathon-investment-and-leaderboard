# 03 — Admin base

**What to build:** El organizador abre `/admin`, ingresa el PIN y la laptop recuerda su sesión. Desde ahí:

- ve en vivo a los asistentes conectados;
- puede expulsar a una persona o fusionar una cuenta duplicada con la original;
- ajusta la duración de la ronda (30 s por defecto);
- resetea el evento completo, con doble confirmación.

Ningún comando de admin funciona sin token válido.

**Blocked by:** 01 — Esqueleto y entrar

**Status:** ready-for-agent

- [ ] Login: el PIN viene del secret `ADMIN_PIN` del Worker (en local se lee de `.dev.vars`) y se compara en tiempo constante. Hay límite de intentos fallidos. Si es correcto, se emite un token de admin aleatorio que se persiste y se guarda en la laptop.
- [ ] Rol `admin` en el protocolo, con su propio snapshot y eventos. Un comando de admin sin token válido → error (con test).
- [ ] Comandos `expulsar(persona)` y `fusionar(duplicado→original)` según `spec.md`: expulsar borra la persona, sus sesiones y sus inversiones; fusionar re-apunta las sesiones al original y borra las inversiones del duplicado. Si la tabla de inversiones aún no existe, se deja el borrado preparado y con test cuando exista.
- [ ] Un asistente expulsado ve "Sesión cerrada" y puede volver a entrar.
- [ ] `fijarDuracion(seg)`: rango razonable, de 10 a 180 s.
- [ ] `reset`: vuelve a `lobby` sin datos de juego, conserva la configuración y desconecta o resincroniza a todos los clientes (con test).
- [ ] UI de `/admin` pensada para laptop: lista de conectados con avatar, botones de expulsar/fusionar, control de duración y botón de reset con doble confirmación.
- [ ] Documentar en `CLAUDE.md` cómo configurar `ADMIN_PIN` en local y en producción.
