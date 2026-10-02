# 08 — Revelado

**What to build:** Con todas las rondas cerradas, el organizador pulsa "Revelar" y el stage pasa a pantalla completa. El MC avanza con espacio o flechas:

- los equipos aparecen del último al 4.º lugar, cada uno con una barra y un contador de monto que sube;
- tras una pausa dramática, el podio se revela en orden 3 → 2 → 1;
- el 1.º lugar sale con confetti, el nombre del proyecto en grande y los avatares de sus integrantes.

En simultáneo, cada celular muestra la posición de su equipo y sus stats personales.

**Blocked by:** 06 — Ronda de inversión

**Status:** ready-for-agent

- [ ] Fases `pitches` → `revelando(paso)` → `revelado`. `iniciarRevelado` solo funciona si no hay ninguna ronda abierta. `siguientePaso` avanza un paso y al final no hace nada. Con tests.
- [ ] Ranking por **suma cruda** del monto efectivo (usar la función única compartida con 07). Desempate por número de inversores con monto > 0; si persiste, la posición se comparte. Los equipos sin ronda cerrada quedan fuera. Con tests.
- [ ] Orden de los pasos: del último al 4.º de uno en uno, luego 3.º, 2.º y 1.º. Con menos de 4 equipos se va directo al podio. Con tests.
- [ ] Las proyecciones públicas solo exponen los montos de los equipos **ya revelados**. Ampliar el test de no-spoiler de 06 para cubrir el revelado parcial.
- [ ] Stage: animaciones con Motion (barras, contadores, podio) y confetti con una librería liviana. Captura de teclado (espacio y flechas) y botón "Revelar" en `/admin` y en `/stage`.
- [ ] Celular: cuando se revela su equipo, muestra "Tu equipo quedó #N" con medalla. Al terminar el revelado, muestra sus stats: total efectivo invertido y "mejor inversión" (según la definición de `spec.md`), con test.
