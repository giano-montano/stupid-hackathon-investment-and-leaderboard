# 11 — Sonido y pulido

**What to build:** El stage ambienta la noche con sonido:

- tic-tac en los últimos 10 s de cada ronda;
- redoble antes del podio;
- fanfarria para el 1.º lugar.

Tiene un botón para silenciar. Además, toda la app se ve y se siente pulida en celulares reales: transiciones suaves, estados de carga y de reconexión visibles, y textos claros en español.

**Blocked by:** 05 — Reacciones y overlay; 06 — Ronda de inversión; 08 — Revelado

**Status:** ready-for-agent

- [ ] Sonidos empaquetados como assets propios (generados con Web Audio o archivos libres de derechos dentro del repo, sin CDN). Solo suenan en `/stage` y requieren un clic inicial para desbloquear el audio del navegador.
- [ ] Toggle para silenciar en `/stage`, recordado en localStorage.
- [ ] Indicador de "reconectando…" en todas las vistas cuando el WebSocket se cae.
- [ ] Revisión mobile en 360 px de ancho: sin scroll horizontal, botones de al menos 44 px y el slider usable con el pulgar.
- [ ] Revisión de copy en español en todas las vistas.
- [ ] Verificar con `npm run build` sin warnings relevantes y con el tamaño del bundle razonable.
