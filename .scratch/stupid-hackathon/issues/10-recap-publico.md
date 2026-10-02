# 10 — Recap público

**What to build:** Cuando el organizador lo decide, publica el recap desde el admin y también puede despublicarlo. Mientras está publicado, cualquiera puede abrir `/recap` y ver:

- el logo de DSC PUCP y la fecha;
- el podio;
- una tarjeta por proyecto con su posición, monto total, integrantes con avatar, links y su reacción más usada (por ejemplo, "💀 ×134").

Las inversiones individuales nunca se muestran. Mientras no está publicado, `/recap` dice "Pronto".

**Blocked by:** 05 — Reacciones y overlay; 08 — Revelado; 09 — Nuestro proyecto

**Status:** ready-for-agent

- [ ] Comando de admin `publicarRecap(sí|no)`, que solo se acepta en la fase `revelado`. Con tests.
- [ ] Proyección `vistaRecap(estado)` con tests: incluye podio, totales por equipo, links y la reacción top; **no** incluye montos individuales ni nada si el recap no está publicado.
- [ ] Endpoint HTTP GET (JSON) servido por el Worker y el Durable Object, sin WebSocket y con cabeceras de caché cortas.
- [ ] Página `/recap` responsive y compartible: título, descripción y meta tags Open Graph básicos para la previsualización en LinkedIn/IG. Usa la paleta DSC.
- [ ] Toggle publicar/despublicar en `/admin`.
