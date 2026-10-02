# 05 — Reacciones y overlay PiP

**What to build:** Durante el pitch (y la ronda) de un equipo, los asistentes tocan emojis (🔥 💀 😂 🗣️ 🤡 🚀 💸 👏) y estos aparecen flotando en el proyector, encima de la presentación. Para eso, el organizador abre `/overlay`, toca "Abrir PiP" y aparece una mini ventana siempre encima, incluso sobre un PPT en pantalla completa. Esa ventana muestra el equipo que pitchea y las reacciones. Las reacciones también flotan en `/stage`.

**Blocked by:** 04 — Orden y pitch

**Status:** ready-for-agent

- [ ] Comando `reaccionar(emoji)`: solo emojis de la lista y solo si hay un equipo en `pitcheando` o `invirtiendo`. Límite de ~5 por segundo por asistente; el exceso se descarta en silencio. Los conteos por equipo y emoji se persisten. Todo con tests.
- [ ] Agregación en el Durable Object en ventanas de ~300 ms; se difunde un evento con los conteos al stage y al overlay.
- [ ] Botonera móvil grande con feedback táctil (vibración si está disponible), también para el equipo que pitchea.
- [ ] `/overlay`: botón que abre una ventana **Document Picture-in-Picture** (Chrome/Edge) con la franja del equipo actual y los emojis flotando (animados con Motion). Si el navegador no soporta PiP, mostrar un mensaje y un fallback dentro de la misma pestaña.
- [ ] Dejar en el overlay un espacio para el timer y los anuncios (06/07).
- [ ] Las reacciones también flotan en la pantalla del pitch actual de `/stage`.
- [ ] Rendimiento: 30 personas spameando no congela el overlay (limitar a N emojis simultáneos en pantalla).
