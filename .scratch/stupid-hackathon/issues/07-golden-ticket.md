# 07 — Golden Ticket

**What to build:** Cada asistente tiene un único Golden Ticket para toda la noche. Durante una ronda abierta puede activarlo, y su inversión en esa ronda cuenta doble. Puede quitarlo antes de que la ronda cierre. Al cerrar la ronda con el ticket activo, se consume. En el proyector (stage y overlay) aparece el anuncio "💸 Fulano usó su Golden Ticket", y el teaser de cierre muestra cuántos se usaron.

**Blocked by:** 06 — Ronda de inversión

**Status:** done

- [x] Comando `golden(activar|quitar)` según `spec.md`. Con tests para: duplica el monto efectivo, se puede quitar antes del cierre, se consume al cerrar y un segundo uso en otra ronda devuelve error.
- [x] La función de totales usa el monto efectivo (monto × 2 si tiene golden). Coordinar con el ranking del ticket 08 usando una **única función de monto efectivo** en el motor.
- [x] El anuncio se difunde al stage y al overlay cuando se activa. Decisión: anunciar al activar, no al cerrar, para generar bulla en vivo; si lo quita, no se anuncia nada más.
- [x] El teaser de cierre incluye el conteo de Golden Tickets usados.
- [x] UI móvil: toggle llamativo con el estado "disponible / activo en esta ronda / usado en [equipo]".


Nota de implementación: un Golden activo con monto 0 al cierre no se consume ni cuenta en el teaser (no duplica nada).
