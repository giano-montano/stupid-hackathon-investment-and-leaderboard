# Goal

> v2: post-grill. Sin decisiones abiertas.

## Goal

Construir una mini plataforma web para correr **una stupid hackathon express** en la integración de **DSC PUCP** (viernes **2 de octubre de 2026**), donde:

1. Los asistentes entran rápido desde su celular.
2. Se arman equipos en vivo (presencial) y se registran en la app con buena UX.
3. Cada equipo pitchea su proyecto inútil y, **al terminar cada pitch**, el público invierte un **budget ficticio** en ese equipo, mientras reacciona en vivo con emojis durante el pitch.
4. Al final se revela un **leaderboard estilo Kahoot**: gana el equipo que recibió más inversión.
5. Queda una **página de recap** pública con los proyectos (links a repo / slides / video) para reírse después y para el post en IG/LinkedIn.

Es el *MVP del MVP* en alcance de producto (una agrupación, un evento), pero con buena ejecución: animaciones, reacciones y recap entran.

## Cómo se ve el éxito

### Entrada y equipos
- **Entrar toma < 30 s**: escanear QR → escribir nombre → dentro. Sin cuentas ni contraseñas.
- Cada asistente recibe automáticamente un **avatar aleatorio y curioso** (DiceBear, seed = id del usuario).
- **Registrar un equipo toma < 1 min** desde cualquier celular del equipo, con **código de equipo** estilo Kahoot/Among Us:
  1. Alguien toca **"Crear equipo"**, pone nombre del equipo (nombre del proyecto opcional, se completa luego).
  2. La app muestra un **código de 4 letras** grande (ej. `FROG`) + QR.
  3. Los demás tocan **"Unirme a equipo"** e ingresan el código o escanean el QR del celular del compañero.
  4. Cualquier miembro puede editar nombre de equipo/proyecto hasta que empiece su pitch.
- **Hay que estar en un equipo para invertir** (si no, habría inversores "neutrales" con ventaja); quien no tiene equipo ve un recordatorio.
- **Unirse a un equipo se puede en cualquier momento**, incluso durante los pitches (los que llegan tarde entran, se unen e invierten en la ronda abierta si no es la suya).
- **Cambiarse de equipo por cuenta propia solo antes del primer pitch**; después, solo el organizador puede mover gente (evita el exploit de saltar de equipo para invertir en el propio).
- **Sin límite de tamaño de equipo** en la app; lo indica el MC en voz alta.
- **Orden de pitches**: lo define el organizador arrastrando equipos en su vista, o con botón **"aleatorio"** para el drama.

### Pitch y reacciones
- Durante cada pitch, el celular muestra la **tarjeta del equipo** (nombre + proyecto) y una botonera de reacciones: 🔥 💀 😂 🗣️ 🤡 🚀 💸 👏.
- Las reacciones aparecen **flotando sobre la presentación** en el proyector mediante un overlay **Document Picture-in-Picture** (ventana siempre encima, incluso sobre PPT en pantalla completa).
- El overlay es una **URL pública de solo lectura**; se abre en la laptop del organizador y queda toda la noche.

### Ronda de inversión (una por pitch)
- El organizador **abre** la ronda del equipo que acaba de pitchear → arranca un **timer (30 s por defecto, configurable desde el admin)** visible en celulares y overlay; últimos 10 s en rojo con tic-tac.
- **Override manual**: el organizador puede **cerrar antes** (su vista muestra "42/47 invirtieron") o **sumar +15 s**.
- El cierre lo decide el **servidor** (Durable Object): inversiones que lleguen tarde se ignoran aunque el reloj del celular esté desfasado.
- La inversión **se puede editar mientras la ronda está abierta** (cuenta la última); el Golden Ticket también se puede activar/quitar hasta el cierre. Quien no toca nada invierte **0**.
- Cada inversor recibe **$1,000,000 ficticios por ronda**; invierte de 0 a 100 % con un slider grande + atajos (0 / 25 / 50 / 100 % / ALL IN 🚀). Lo no invertido **se pierde** (no se acumula).
- **Golden Ticket**: cada persona tiene **uno solo en toda la noche**, que **duplica** su inversión en la ronda donde lo use. Su uso se anuncia en el proyector ("💸 Fulano usó su Golden Ticket").
- **No puedes invertir en tu propio equipo**: en esa ronda tu celular dice "Es tu pitch, suerte 🗣️" y solo puedes reaccionar.
- Solo invierte **el público**; el organizador no invierte y no hay jurado.

### Leaderboard
- Ranking por **suma cruda** del dinero recibido.
- **Todo oculto hasta el final.** Al cerrar cada ronda solo hay un teaser sin montos en overlay y celulares (ej. "💸 Ronda cerrada: 44 inversores, 3 Golden Tickets usados 🔥"), para mantener el suspenso y que nadie ajuste su estrategia según quién va ganando.
- **Revelado final estilo Kahoot**, disparado por el organizador con **"Revelar"** en la vista proyector (pantalla completa):
  1. Del **último al 4.º lugar**, uno por uno, con barra de monto creciendo y contador subiendo.
  2. Pausa dramática → **podio 3 → 2 → 1**; cada paso avanza con una tecla (espacio/flecha) para que el MC controle el ritmo.
  3. **1.º lugar**: confetti, nombre del proyecto gigante e integrantes con sus avatares.
- **En los celulares**, en simultáneo: posición del propio equipo ("Tu equipo quedó #3 🥉") + stats personales ("Invertiste $X M en total; tu mejor inversión fue en [ganador] 🧠").
- **Sonido** (tic-tac, redoble, fanfarria) desde la laptop del organizador, con opción de silenciar.

### Recap
- **Links del proyecto**: cualquier miembro del equipo los edita desde su celular en "Nuestro proyecto" (GitHub, slides, video/demo, descripción de una línea; todos opcionales), desde que se crea el equipo hasta **7 días después** del evento. El organizador puede editar cualquier proyecto desde el admin.
- **Publicación manual**: `/recap` se publica **solo cuando el organizador lo decide** desde el admin (no automáticamente tras el revelado). Antes de eso no existe públicamente.
- **Contenido**: header con logo DSC PUCP + fecha, podio, y una tarjeta por proyecto con posición, monto total, integrantes (nombre + avatar), links y su **reacción más usada** durante el pitch (ej. "💀 ×134").
- **Privacidad**: montos de inversores individuales **nunca** se muestran; solo totales por equipo.

### Admin: pruebas y reset
- El organizador puede **resetear el evento completo** (personas, equipos, inversiones, reacciones) con confirmación, para descartar partidas de prueba y empezar limpio.

### Operación
- **Nadie tiene que explicar la app**: el MC solo dice "escaneen el QR".
- **Aguanta el evento completo** con todos conectados a la vez, sin pérdida de inversiones; recargar la página no rompe nada (~20–30 asistentes).
- **Se siente DSC PUCP**: paleta del logo (ver Restricciones) sin ser esclava de ella.

## No goals

- **No** es multi-agrupación ni multi-evento: una instancia, un evento, DSC PUCP.
- **No** hay configuración de reglas desde UI (budget, emojis, modo de ranking van fijos en código/config). Única excepción: la **duración de la ronda** es editable desde el admin.
- **No** hay randomizador de equipos ni mapeo de "quién conoce a quién": los equipos se forman en vivo, cara a cara.
- **No** se importa el Excel de miembros ni se valida identidad contra él.
- **No** hay auth real (login con Google, correo, etc.).
- **No** hay dinero real.
- **No** se suben archivos pesados: el recap solo guarda links.

### Ideas documentadas para el futuro (fuera de este MVP)
- **Plataforma de juegos de integración** para múltiples agrupaciones, cada una con su configuración.
- **Modo budget global**: un budget para toda la noche que se va gastando entre pitches (más estratégico, pero sesgado por el orden de presentación).
- **Ranking por promedio por inversor elegible** (total ÷ personas que podían invertir en esa ronda) como modo configurable, para corregir sesgo por tamaño de equipo y asistencia por ronda.

## Restricciones

- **Fecha límite**: 2 de octubre de 2026. Desarrollo mayormente ejecutado por Claude; el organizador (Sebas) toma decisiones.
- **Costo cero**: free tier.
- **Stack**:
  - **Cloudflare Worker** + **un Durable Object por evento** (fuente de verdad serializada, WebSockets con hibernación, SQLite embebido).
  - **React + Vite** como SPA servida como static assets del Worker (sin SSR).
  - Animaciones con **Motion** (ex Framer Motion); avatares con **`@dicebear/collection`** generados en cliente (sin CDN externo).
  - Elegido sobre Supabase porque el free tier de Supabase pausa proyectos inactivos (~7 días) y el recap debe seguir vivo semanas después.
- **Identidad**: nombre libre + **token de sesión por dispositivo** (localStorage + cookie). Recargar = misma persona. Nombres duplicados exactos → se pide agregar inicial del apellido. El organizador ve la lista de conectados y puede **expulsar / fusionar** duplicados y **mover personas de equipo**.
- **Montaje físico**: un salón, **un proyector**, **todo se proyecta desde la laptop del organizador** (los equipos mandan su link/PPT o lo abren ahí). Overlay PiP requiere **Chrome o Edge** en esa laptop.
- **Mobile-first** para asistentes; vista proyector (desktop) para overlay, leaderboard y control del organizador.
- **Red**: WiFi PUCP o datos móviles; app liviana, reconexión automática del WebSocket, reacciones agrupadas (~300 ms) para no saturar.
- **Organizador**: `/admin` protegido por **PIN** guardado como secret del Worker (`wrangler secret put ADMIN_PIN`, nunca en el repo). Al ingresarlo se entrega un token de admin guardado en esa laptop. **Toda acción de admin se valida en el servidor.** `/overlay` (PiP) y `/stage` (proyector/revelado) son públicas de solo lectura.
- **Escala**: ~20 asistentes seguros, **máx. ~30**. Un solo Durable Object sobra; no se diseña para más.
- **Identidad visual** (extraída del logo, `cosas/`):
  - Verde principal `#67C462`
  - Verde claro / acento `#75E46F`
  - Verde oscuro `#41BC3A`
  - Morado/índigo (PUCP) `#3F3797`
  - Vista proyector sobre fondo oscuro, con la versión del logo "para fondo negro".
