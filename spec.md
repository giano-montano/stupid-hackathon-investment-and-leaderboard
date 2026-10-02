# Spec: Stupid Hackathon — Inversión y Leaderboard (DSC PUCP)

> Derivado de `goal.md` (v2, post-grill). Evento: jueves 2 de octubre de 2026.

## Glosario

- **Evento**: la única instancia del juego (una noche, DSC PUCP).
- **Asistente**: persona que entra desde su celular con un nombre; recibe un avatar aleatorio.
- **Organizador**: quien opera el evento desde `/admin` (protegido por PIN). No invierte.
- **Equipo**: grupo de asistentes con un **código de equipo** de 4 letras y un **proyecto** (nombre + links).
- **Pitch**: el turno de un equipo para presentar. Cada equipo tiene exactamente uno.
- **Ronda de inversión**: ventana con timer, posterior al pitch, en la que el público invierte en ese equipo.
- **Cheque**: los $1,000,000 ficticios que cada inversor recibe por ronda. Lo no invertido se pierde.
- **Golden Ticket**: comodín único por asistente para toda la noche; duplica su inversión en una ronda.
- **Reacción**: emoji enviado durante un pitch; se muestra flotando en el overlay.
- **Stage**: vista de proyector (lobby, pitch actual, revelado). Pública y de solo lectura.
- **Overlay**: mini ventana Document Picture-in-Picture siempre encima de la presentación. Pública y de solo lectura.
- **Revelado**: secuencia final estilo Kahoot que muestra el ranking paso a paso.
- **Recap**: página pública con los resultados y proyectos, publicada manualmente por el organizador.

## Problem Statement

El organizador de la integración de DSC PUCP quiere correr una mini stupid hackathon como dinámica para que la gente se conozca y se ría. Sin una herramienta, todo se vuelve lento y aburrido: anotar equipos en papel, votar a mano alzada (lo que favorece a quien tiene más amigos y no deja votar en secreto), contar votos al final y anunciar un ganador sin ninguna emoción. Además, cuando termina el evento no queda nada: ni registro de los proyectos absurdos ni algo bonito que compartir en IG o LinkedIn.

## Solution

Una web app para un solo evento:

- Los asistentes entran escaneando un QR, sin cuentas, y arman sus equipos en vivo con un código de 4 letras.
- Durante cada pitch, el público reacciona con emojis que flotan sobre la presentación proyectada.
- Al terminar cada pitch, el organizador abre una ronda de inversión con timer: cada asistente reparte su cheque de $1M ficticio (más un Golden Ticket opcional), sin poder invertir en su propio equipo.
- Los montos quedan ocultos hasta el final.
- El organizador dispara un revelado animado estilo Kahoot, controlado tecla a tecla por el MC.
- Después, el organizador publica un recap con podio, proyectos y links, que queda vivo para siempre.

## User Stories

### Entrada e identidad
1. Como asistente, quiero entrar escaneando un QR proyectado, para no tener que tipear una URL.
2. Como asistente, quiero entrar solo escribiendo mi nombre, para no crear una cuenta ni recordar contraseñas.
3. Como asistente, quiero recibir automáticamente un avatar curioso y aleatorio, para tener identidad visual sin configurar nada.
4. Como asistente, quiero que al recargar la página o reabrir el navegador siga siendo la misma persona, para no perder mi equipo ni mis inversiones.
5. Como asistente, quiero que se me pida agregar la inicial de mi apellido si mi nombre ya existe, para que no haya dos personas con el mismo nombre en pantalla.
6. Como asistente, quiero que la app se reconecte sola si se cae el WiFi o cambio a datos, para no perderme una ronda.
7. Como organizador, quiero ver la lista de conectados en vivo, para saber cuánta gente está dentro.
8. Como organizador, quiero expulsar a una persona, para eliminar cuentas basura o duplicadas.
9. Como organizador, quiero fusionar una cuenta duplicada con la original, para que nadie tenga doble cheque sin echar a la persona real.

### Equipos
10. Como asistente, quiero crear un equipo poniéndole nombre, para registrar al grupo que formamos cara a cara.
11. Como asistente, quiero que el nombre del proyecto sea opcional al crear el equipo, para registrarnos antes de tener la idea.
12. Como creador de un equipo, quiero ver un código de 4 letras grande y un QR, para que mis compañeros se unan en segundos.
13. Como asistente, quiero unirme a un equipo ingresando su código, para no buscar en una lista.
14. Como asistente, quiero unirme escaneando el QR del celular de mi compañero, para no tipear nada.
15. Como asistente que llega tarde, quiero poder unirme a un equipo en cualquier momento, incluso durante los pitches, para participar igual.
16. Como asistente, quiero poder salir de mi equipo o cambiarme mientras no haya empezado el primer pitch, para corregir errores.
17. Como organizador, quiero que después del primer pitch nadie pueda cambiarse de equipo por su cuenta, para evitar que alguien salte a otro equipo e invierta en el propio.
18. Como miembro de un equipo, quiero editar el nombre del equipo y del proyecto hasta que empiece nuestro pitch, para ajustar el chiste a último minuto.
19. Como asistente sin equipo, quiero ver un recordatorio claro de que necesito un equipo para invertir, para no quedarme fuera sin entender por qué.
20. Como organizador, quiero mover a una persona de un equipo a otro en cualquier momento, para corregir errores después del bloqueo.
21. Como organizador, quiero eliminar un equipo vacío o de prueba, para que no aparezca en el orden ni en el ranking.
22. Como organizador, quiero ver los equipos con sus miembros, para confirmar que todos están registrados antes de empezar.

### Orden y pitches
23. Como organizador, quiero definir el orden de pitches arrastrando equipos, para decidir quién abre y quién cierra.
24. Como organizador, quiero un botón "aleatorio" para el orden, para darle drama y transparencia.
25. Como organizador, quiero iniciar el pitch del siguiente equipo con un clic, para que todas las pantallas se actualicen a la vez.
26. Como asistente, quiero ver en mi celular la tarjeta del equipo que está pitcheando (nombre del equipo y del proyecto), para saber a quién estoy viendo.
27. Como asistente, quiero una botonera de reacciones (🔥 💀 😂 🗣️ 🤡 🚀 💸 👏) durante el pitch, para expresarme sin interrumpir.
28. Como presentador, quiero ver las reacciones flotando sobre mi presentación, para sentir al público en vivo.
29. Como organizador, quiero abrir el overlay en una ventana PiP siempre encima, para que las reacciones se vean incluso sobre un PPT en pantalla completa.
30. Como organizador, quiero que el overlay muestre qué equipo está pitcheando y, durante la ronda, el timer y cuántos invirtieron, para que el público siga el ritmo.
31. Como organizador, quiero que el spam de reacciones no sature la red ni la pantalla, para que la app siga fluida.
32. Como miembro del equipo que pitchea, quiero ver "Es tu pitch, suerte 🗣️" y poder reaccionar, para participar aunque no pueda invertir.

### Ronda de inversión
33. Como organizador, quiero abrir la ronda de inversión del equipo que acaba de pitchear, para que el público invierta con el pitch fresco.
34. Como asistente, quiero ver un timer con la cuenta regresiva (30 s por defecto), para saber cuánto tiempo me queda.
35. Como asistente, quiero que los últimos 10 s se pongan en rojo con tic-tac, para sentir la presión.
36. Como asistente, quiero invertir con un slider grande de 0 a $1,000,000, para decidir rápido con el pulgar.
37. Como asistente, quiero atajos de 0 / 25 / 50 / 100 % / ALL IN 🚀, para no pelear con el slider.
38. Como asistente, quiero cambiar mi inversión mientras la ronda está abierta, para corregir si me arrepiento.
39. Como asistente, quiero ver confirmado lo que el servidor registró, para estar seguro de que mi inversión cuenta.
40. Como asistente, quiero activar mi Golden Ticket en una ronda para duplicar mi inversión, para apostar fuerte por el pitch que más me gustó.
41. Como asistente, quiero poder quitar el Golden Ticket antes del cierre, para cambiar de opinión.
42. Como asistente, quiero saber si ya usé mi Golden Ticket y en qué equipo, para no confundirme.
43. Como público, quiero ver en el proyector "💸 Fulano usó su Golden Ticket", para que el momento genere bulla.
44. Como asistente, quiero que no poder invertir en mi propio equipo esté claro en la UI, para no intentarlo.
45. Como asistente que no toca nada, quiero que mi inversión cuente como 0 sin errores, para no bloquear la ronda.
46. Como organizador, quiero ver en vivo "X/Y invirtieron", para decidir si cierro antes.
47. Como organizador, quiero cerrar la ronda antes del timer, para no esperar cuando ya votaron todos.
48. Como organizador, quiero sumar +15 s a la ronda, para dar tiempo si hay caos.
49. Como organizador, quiero cambiar la duración por defecto de la ronda desde el admin, para ajustarla según cómo va la noche.
50. Como organizador, quiero que el cierre lo decida el servidor, para que ningún celular con el reloj desfasado meta inversiones tarde.
51. Como asistente, quiero ver al cierre un teaser sin montos ("Ronda cerrada: 18 inversores, 2 Golden Tickets 🔥"), para mantener la emoción sin spoilers.
52. Como asistente, quiero que los montos de otros nunca lleguen a mi celular antes del revelado, para que nadie pueda espiar el ranking desde las herramientas de desarrollo.

### Revelado
53. Como organizador, quiero disparar el revelado con un botón en la vista stage, para controlar el momento.
54. Como MC, quiero avanzar cada paso del revelado con espacio o flecha, para hablar entre lugares.
55. Como público, quiero ver los equipos del último al 4.º lugar con barras y contadores que suben, para que haya suspenso.
56. Como público, quiero un podio 3 → 2 → 1 con pausa dramática, para el clímax.
57. Como público, quiero confetti, el nombre del proyecto ganador gigante y sus integrantes con avatares, para celebrar.
58. Como asistente, quiero ver en mi celular la posición de mi equipo cuando se revela, para celebrar o llorar.
59. Como asistente, quiero ver mis stats (total invertido y cuál fue mi mejor inversión), para tener un dato divertido que compartir.
60. Como organizador, quiero sonidos (tic-tac, redoble, fanfarria) en la laptop del stage con opción de silenciar, para ambientar sin depender de nadie.

### Recap
61. Como miembro de un equipo, quiero agregar desde mi celular los links de GitHub, slides y video, y una descripción de una línea, para que el proyecto quede documentado.
62. Como miembro de un equipo, quiero editar esos links hasta 7 días después del evento, para subir la grabación cuando la tengamos.
63. Como organizador, quiero editar el proyecto de cualquier equipo, para completar lo que un equipo no subió.
64. Como organizador, quiero publicar el recap cuando yo decida, para no exponer resultados de partidas de prueba.
65. Como organizador, quiero poder despublicar el recap, para corregir algo sin que quede visible.
66. Como visitante, quiero ver el recap con el logo de DSC PUCP, la fecha, el podio y una tarjeta por proyecto, para entender qué pasó esa noche.
67. Como visitante, quiero ver en cada tarjeta la posición, el monto total, los integrantes con avatar, los links y la reacción más usada ("💀 ×134"), para reírme.
68. Como asistente, quiero que mis inversiones individuales nunca sean públicas, para invertir sin presión social.
69. Como persona que vio el post en LinkedIn semanas después, quiero que el link del recap siga funcionando, para ver el resultado.

### Admin, pruebas y operación
70. Como organizador, quiero entrar a `/admin` con un PIN, para que nadie más controle el evento.
71. Como organizador, quiero que la laptop recuerde mi sesión de admin, para no reingresar el PIN toda la noche.
72. Como organizador, quiero que cualquier acción de admin sin token válido sea rechazada por el servidor, para que nadie la ejecute desde la consola.
73. Como organizador, quiero resetear el evento completo con confirmación, para descartar partidas de prueba y empezar limpio.
74. Como organizador, quiero que el stage muestre en el lobby el QR de entrada y los contadores de personas y equipos, para que el MC solo diga "escaneen el QR".
75. Como organizador, quiero que la app aguante a 30 personas conectadas sin perder inversiones, para que no haya reclamos.
76. Como asistente, quiero que la app se vea con los colores de DSC PUCP, para que se sienta nuestra.

## Implementation Decisions

### Arquitectura
- **Un Cloudflare Worker** sirve la SPA (static assets) y enruta las conexiones WebSocket y las peticiones HTTP a **un único Durable Object** que representa al evento.
- **El Durable Object es la fuente de verdad**. Procesa los mensajes en serie (sin condiciones de carrera), persiste en su **SQLite embebido** y usa **WebSockets con hibernación**. El timer de ronda se implementa con la **alarma del Durable Object**, así el cierre lo decide el servidor.
- **Motor de juego puro** (el único seam de prueba): un módulo sin I/O que concentra todas las reglas. El Durable Object es un adaptador delgado: decodifica el mensaje, identifica al actor, llama al motor, persiste el nuevo estado y difunde los eventos.

  Forma de la interfaz (decisión de diseño, no código final):
  ```
  aplicar(estado, comando, actor, ahora) → { estado, eventos } | error
  actor   = asistente(id) | admin | sistema
  evento  = { audiencia: asistente(id) | asistentes | stage | admin, payload }
  ```
- **Proyecciones por rol**: el motor expone funciones puras que derivan la vista de cada audiencia (`vistaAsistente(estado, id)`, `vistaStage(estado)`, `vistaAdmin(estado)`, `vistaRecap(estado)`). **Los montos por equipo no aparecen en ninguna proyección pública hasta que empieza el revelado.** Los montos individuales nunca aparecen en ninguna proyección pública.
- **Frontend**: SPA en React + Vite, con Motion para animaciones y `@dicebear/collection` para avatares (generados en el cliente con el id del asistente como semilla). Sin SSR, sin CDN externos en runtime.

### Rutas (vistas)
- `/`: asistente (entrar, equipo, tarjeta del pitch, reacciones, inversión, resultado, "Nuestro proyecto").
- `/admin`: organizador (PIN, conectados, equipos, orden, control de pitch y ronda, duración, revelado, recap, reset).
- `/stage`: proyector (lobby con QR, pitch actual y ronda, teaser al cierre, revelado paso a paso). Captura espacio y flechas.
- `/overlay`: lanzador del PiP. Un botón abre la ventana Document PiP con la franja del equipo, las reacciones flotando, el timer y los anuncios del Golden Ticket.
- `/recap`: página pública. Si no está publicada, muestra "Pronto".

### Máquina de estados del evento
- **Fase del evento**: `lobby` → `pitches` → `revelando(paso)` → `revelado`. La publicación del recap es un flag independiente que solo se puede activar desde `revelado`.
- **Estado por equipo**: `pendiente` → `pitcheando` → `invirtiendo(deadline)` → `cerrado`.
  - Solo un equipo puede estar en `pitcheando` o `invirtiendo` a la vez.
  - Pasar el primer equipo a `pitcheando` mueve el evento a `pitches` y **bloquea los cambios de equipo por cuenta propia**.
  - Las reacciones se aceptan para el equipo en `pitcheando` o `invirtiendo`.
- **Revelado**: solo entran al ranking los equipos en estado `cerrado`. Los pasos van del último lugar al 4.º (uno por paso) y luego 3.º, 2.º y 1.º. Con menos de 4 equipos se pasa directo al podio. Solo se puede iniciar si no hay una ronda abierta.

### Comandos
- **Asistente**: `entrar(nombre)`, `crearEquipo(nombreEquipo, nombreProyecto?)`, `unirseEquipo(codigo)`, `salirEquipo`, `editarEquipo(campos)`, `editarProyecto(links, descripción)`, `reaccionar(emoji)`, `invertir(monto)`, `golden(activar|quitar)`.
- **Admin**: `login(pin)`, `ordenar(lista)`, `ordenAleatorio`, `iniciarPitch(equipo)`, `abrirInversion`, `extender(+15s)`, `cerrarRonda`, `fijarDuracion(seg)`, `iniciarRevelado`, `siguientePaso`, `publicarRecap(sí|no)`, `expulsar(persona)`, `fusionar(duplicado→original)`, `mover(persona, equipo)`, `eliminarEquipo(equipo)`, `editarEquipo/Proyecto(equipo, campos)`, `reset`.
- **Sistema**: `vencerRonda`, disparado por la alarma del Durable Object.

### Reglas de negocio (las impone el motor)
- **Nombre**: se recorta y se compara sin distinguir mayúsculas. Si ya existe → error "agrega la inicial de tu apellido". Longitud de 1 a 24 caracteres.
- **Código de equipo**: 4 letras mayúsculas, único y sin ambigüedades (se excluyen O/0, I/1).
- **Inversión**: entero de 0 a 1,000,000. Solo se acepta si el asistente tiene equipo, la ronda abierta no es la de su equipo y estamos antes del `deadline` (según `ahora` del servidor). Cuenta la última. Si alguien no invierte, cuenta como 0.
- **Golden Ticket**: un solo uso por asistente. Se puede activar o quitar mientras la ronda está abierta. Se **consume** al cerrar esa ronda si estaba activo. La inversión efectiva es monto × 2.
- **Total del equipo** = suma de las inversiones efectivas de su ronda (**suma cruda**).
- **Desempates del ranking**: primero, más inversores con monto > 0; si sigue empatado, se comparte la posición.
- **Fusionar**: las sesiones del duplicado pasan a apuntar al original y se eliminan las inversiones del duplicado (el original conserva las suyas y su Golden Ticket). **Expulsar**: se eliminan la persona, sus sesiones y sus inversiones.
- **Mover (admin)**: las inversiones ya hechas se mantienen.
- **Edición de equipo y proyecto**: los miembros pueden editar el nombre del equipo y del proyecto hasta que su pitch empieza. Los links y la descripción del recap se pueden editar hasta la fecha del evento + 7 días. El admin puede editar siempre.
- **Reacciones**: solo emojis de la lista fija. Límite de unas 5 por segundo por asistente (el exceso se descarta en silencio). Se cuentan por equipo para el recap.
- **Teaser de cierre**: número de inversores con monto > 0 y número de Golden Tickets usados. Sin montos.
- **"X/Y invirtieron"** (solo admin): X = asistentes con monto > 0 en la ronda; Y = asistentes conectados con equipo que no pertenecen al equipo de la ronda.
- **Stats personales** (solo al propio asistente, después del revelado): total efectivo invertido y "mejor inversión", que es el equipo con mejor posición final entre aquellos en los que invirtió más de 0.
- **Reset**: borra personas, sesiones, equipos, rondas, inversiones, reacciones y el flag del recap, y vuelve al `lobby`. Conserva la configuración (duración de ronda). Requiere doble confirmación en la UI.

### Protocolo cliente-servidor
- **Un WebSocket por cliente**. Al conectar, el cliente envía su rol y su token (de sesión o de admin). El servidor responde con un **snapshot completo** de la proyección de su rol. Después solo envía eventos.
- Al reconectar (con backoff exponencial), el cliente vuelve a recibir el snapshot, así nunca hay estado inconsistente.
- Cada comando lleva un id de cliente. El servidor responde con un ack o un error tipado, y la UI muestra el estado confirmado por el servidor.
- **Timer**: el servidor envía el `deadline` en tiempo absoluto y su hora actual. El cliente calcula el desfase de reloj y dibuja la cuenta regresiva. La autoridad es la alarma del servidor.
- **Reacciones**: el servidor las agrupa en ventanas de unos 300 ms y difunde un evento con los conteos por emoji al stage y al overlay.
- **Recap**: se sirve por **HTTP GET** (JSON), sin WebSocket, para que la página pública sea liviana y cacheable. Devuelve 404 o "no publicado" si el flag está apagado.

### Identidad y seguridad
- **Sesión de asistente**: token opaco aleatorio que entrega el servidor al `entrar`. Se guarda en localStorage y en una cookie. El servidor solo guarda la relación entre el token y la persona.
- **Admin**: el PIN es un **secret del Worker** y se compara en tiempo constante, con un límite de intentos fallidos. Si es válido, se emite un token de admin aleatorio guardado en el Durable Object y en la laptop. Todo comando de admin valida ese token en el servidor.
- `/stage`, `/overlay` y `/recap` no requieren autenticación y solo reciben proyecciones públicas.

### Persistencia (SQLite del Durable Object)
- Tablas conceptuales:
  - `config`: duración de ronda, fecha del evento, recap publicado, fase, paso del revelado.
  - `personas`: id, nombre, equipo, golden usado en (equipo), creado.
  - `sesiones`: token → persona.
  - `admin_tokens`
  - `equipos`: id, código, nombre, proyecto, links, descripción, orden, estado, deadline.
  - `inversiones`: persona, equipo, monto, golden; clave (persona, equipo).
  - `reacciones`: equipo, emoji, conteo.
- El estado completo se carga en memoria al despertar el Durable Object (unas 30 personas y unos 10 equipos caben de sobra) y cada comando exitoso se persiste en la misma transacción.

### UI y marca
- Paleta tomada del logo: verde `#67C462` (principal), `#75E46F` (acento), `#41BC3A` (oscuro) e índigo PUCP `#3F3797`. Stage y overlay usan fondo oscuro con el logo "para fondo negro".
- Asistente mobile-first: botones grandes, una acción principal por pantalla.
- Sonidos empaquetados como assets. Solo suenan en `/stage` y tienen un toggle para silenciar.
- Toda la UI está en español.

## Testing Decisions

- **Seam único: el motor de juego puro.** Los tests envían secuencias de comandos con actores y tiempos controlados (`ahora` inyectado) y verifican **solo comportamiento observable**: errores devueltos, proyecciones por rol y eventos emitidos con su audiencia. Nunca verifican estructuras internas del estado.
- **Herramienta**: Vitest. Los tests corren en Node, sin runtime de Workers.
- **Escenarios clave a cubrir**:
  - Entrar con un nombre duplicado (sin distinguir mayúsculas) → error. El mismo token vuelve a entrar como la misma persona.
  - Crear equipo → código único de 4 letras; unirse por código; código inválido → error.
  - Salir o cambiarse de equipo: permitido en `lobby`, rechazado después del primer pitch; el admin sí puede mover.
  - Unirse a un equipo durante los pitches → permitido y queda habilitado para invertir en la ronda abierta si no es la suya.
  - Invertir sin equipo, en el propio equipo, fuera de rango, sin ronda abierta o después del `deadline` → error.
  - Re-invertir → cuenta la última.
  - Golden Ticket: duplica; se puede quitar antes del cierre; se consume al cerrar; un segundo uso en otra ronda → error.
  - Timer: `vencerRonda` cierra; `extender` mueve el `deadline`; `cerrarRonda` manual; una inversión con `ahora` > `deadline` → error aunque no haya llegado la alarma.
  - Solo una ronda abierta a la vez.
  - **No hay spoilers**: antes del revelado, ninguna proyección o evento para asistentes, stage u overlay contiene montos. Las proyecciones públicas nunca contienen montos individuales.
  - Teaser de cierre con el conteo de inversores > 0 y de Golden Tickets correcto.
  - Ranking por suma cruda, desempate por número de inversores, posiciones compartidas, exclusión de equipos sin ronda cerrada.
  - Secuencia del revelado: orden de los pasos con más y con menos de 4 equipos; `siguientePaso` al final no hace nada.
  - Stats personales correctas, incluida la "mejor inversión".
  - Fusionar y expulsar eliminan las inversiones del duplicado o expulsado y recalculan los totales.
  - Comandos de admin sin token de admin → error.
  - Edición de proyecto: miembro antes y después de la ventana de 7 días; el admin siempre.
  - Recap: no disponible hasta que se publique; contiene el podio, la reacción más usada y ningún monto individual.
  - Reset: vuelve al `lobby` sin datos y conserva la configuración.
  - Límite de reacciones por asistente.
- **Fuera de los tests automatizados**: el adaptador del Durable Object, el WebSocket y la UI se verifican con una **partida completa de prueba** (el organizador y de 3 a 4 celulares reales, más el overlay PiP en Chrome o Edge) antes del evento, seguida de un `reset`.
- **Prior art**: ninguno, el repo está vacío. Estos tests establecen el patrón.

## Out of Scope

- Multi-agrupación o multi-evento; una plataforma de juegos de integración configurable.
- Configurar reglas desde la UI (budget, emojis, modo de ranking). La única excepción es la duración de la ronda.
- Modo de budget global (para toda la noche).
- Ranking por promedio por inversor elegible.
- Randomizador de equipos o mapeo de "quién conoce a quién".
- Importar el Excel de miembros o validar identidades contra él.
- Autenticación real (Google, correo) y dinero real.
- Subir archivos (videos, PPT): el recap solo guarda links.
- Jurado o inversión del organizador.
- Tests automatizados del Durable Object, del WebSocket o de la UI.
- Internacionalización (solo español) y soporte del overlay en navegadores sin Document PiP (solo Chrome y Edge).

## Further Notes

- **Decisiones menores tomadas al escribir el spec** (no se discutieron en el grill; se pueden revertir):
  - El desempate del ranking es por número de inversores y, si persiste, se comparte la posición.
  - Los equipos sin ronda cerrada quedan fuera del ranking.
  - Fusionar elimina las inversiones del duplicado.
  - El recap se puede despublicar.
  - El reset conserva la configuración.
  - Límite de unas 5 reacciones por segundo.
  - Se excluyen letras ambiguas en los códigos de equipo.
- **Riesgo principal: el tiempo** (el evento es el 2/10). Orden de construcción sugerido:
  1. Motor y tests.
  2. Durable Object y protocolo.
  3. Flujo del asistente.
  4. Admin.
  5. Stage y revelado.
  6. Overlay PiP.
  7. Recap.
  8. Pulido de animaciones y sonido.

  Si el tiempo aprieta, lo último en entrar es el pulido; el overlay PiP se puede reemplazar por el stage en una pestaña.
- **Antes del evento**: configurar `ADMIN_PIN` como secret, hacer el deploy, correr la partida de prueba completa, hacer `reset` y probar el PiP en la laptop real del proyector.
- El free tier de Cloudflare (Workers y Durable Objects con SQLite) cubre de sobra a 30 personas y mantiene el recap disponible indefinidamente.
