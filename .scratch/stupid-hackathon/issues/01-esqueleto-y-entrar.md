# 01 — Esqueleto y entrar

**What to build:** Tracer bullet de punta a punta. Un asistente escanea el QR que muestra el stage, escribe su nombre y queda dentro con un avatar aleatorio. Si recarga la página, sigue siendo la misma persona. El stage (lobby) muestra el QR y el contador de personas conectadas, que se actualiza en vivo. Todo queda desplegado en Cloudflare.

Este ticket también **prepara el terreno** para que varias sesiones trabajen en paralelo sin pisarse:
- el motor organizado por feature;
- los mensajes del protocolo tipados en un solo lugar, pero con secciones por feature;
- las vistas y rutas de la SPA en archivos separados;
- los tokens de la paleta definidos como variables CSS.

**Blocked by:** None — can start immediately.

**Status:** done

- [x] Proyecto con Worker + **un Durable Object con SQLite** (migración `new_sqlite_classes`, requisito del free tier) + SPA React/Vite servida como static assets del Worker con fallback SPA para las rutas `/`, `/admin`, `/stage`, `/overlay` y `/recap`.
- [x] **Motor de juego puro** según `spec.md`: `aplicar(estado, comando, actor, ahora) → { estado, eventos } | error`, más las proyecciones por rol. Comando implementado: `entrar(nombre)`, con nombre duplicado (case-insensitive, recortado) → error "agrega la inicial de tu apellido" y longitud de 1 a 24.
- [x] El Durable Object es un adaptador delgado: WebSocket con hibernación, snapshot por rol al conectar, ack o error tipado por id de comando, persistencia en SQLite, difusión de eventos por audiencia y estado cargado en memoria al despertar.
- [x] Sesión: el servidor emite un token opaco al `entrar`; se guarda en localStorage y en una cookie. Al reconectar con el token vuelve la misma persona. El cliente reconecta con backoff exponencial y vuelve a pedir el snapshot.
- [x] El "conectado" se deriva de los WebSockets abiertos (sirve para las listas de conectados de los tickets siguientes).
- [x] Vista `/`: pantalla de nombre → pantalla "dentro" con avatar (`@dicebear/collection`, generado en el cliente, semilla = id de la persona) y nombre. Diseño mobile-first.
- [x] Vista `/stage`: fondo oscuro, logo DSC "para fondo negro", QR de la URL de entrada en grande y contador en vivo.
- [x] Paleta DSC como tokens CSS: `#67C462`, `#75E46F`, `#41BC3A`, `#3F3797`. Los logos de `cosas/` se copian a assets públicos con nombres sin espacios.
- [x] Vitest configurado, con tests del motor para `entrar` (duplicados, longitud, proyecciones). Comando `npm test` en verde.
- [x] `.gitignore` para node_modules, .wrangler, dist, .dev.vars.
- [x] `CLAUDE.md` actualizado con: scripts (dev, test, deploy), mapa de carpetas, cómo agregar un comando nuevo al motor, cómo agregar un mensaje y cómo agregar una vista.
- [x] Desplegado con `wrangler deploy` y URL pública `*.workers.dev` funcionando: entrar desde un celular y ver el contador subir en `/stage`. (Verificado con un cliente WebSocket en Node contra producción; falta la prueba manual con un celular real.)
