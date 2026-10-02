# Stupid Hackathon — Inversión y Leaderboard (DSC PUCP)

Fuentes de verdad, en orden de lectura:
1. `goal.md`: qué y por qué.
2. `spec.md`: glosario, historias, decisiones de implementación y testing. **Usa su glosario** (Asistente, Equipo, Ronda, Cheque, Golden Ticket, Stage, Overlay, Recap…) en el código y en la UI.
3. `.scratch/stupid-hackathon/issues/NN-*.md`: tickets con criterios de aceptación y dependencias.

## Reglas de trabajo para agentes

- **Toda regla de juego vive en el motor puro** (sin I/O; `ahora` se inyecta). El Durable Object solo adapta: WebSocket ↔ motor ↔ SQLite ↔ difusión.
- **El seam de prueba es el motor**: los tests de Vitest verifican comportamiento observable (errores, proyecciones por rol, eventos con su audiencia), nunca la forma interna del estado.
- **Los montos nunca deben llegar a clientes públicos antes del revelado.** Toda proyección nueva debe cubrirse con el test de no-spoiler.
- La UI está en español. Asistente mobile-first; stage, overlay y admin para laptop.
- Paleta: `#67C462` (principal), `#75E46F` (acento), `#41BC3A` (oscuro), `#3F3797` (índigo PUCP).
- Al terminar un ticket: `npm test` y `npm run build` en verde, marcar los criterios `[x]`, cambiar el `Status` a `done` y hacer commit en tu rama con un mensaje claro.

## Proyecto

_(El ticket 01 completa esta sección: scripts, mapa de carpetas, cómo agregar un comando, un mensaje o una vista.)_
