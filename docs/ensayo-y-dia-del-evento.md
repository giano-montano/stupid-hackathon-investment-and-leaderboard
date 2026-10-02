# Ensayo y día del evento

Checklist operativo para la integración de DSC PUCP. App: https://stupid-hackathon-dsc.gianomontanoc.workers.dev

| Ruta | Quién la usa | Dónde |
|---|---|---|
| `/` | Asistentes | Su celular (entran por el QR del stage) |
| `/admin` | Organizador | Laptop del proyector, pestaña propia |
| `/stage` | Proyector (lobby, pitch, ronda, revelado) | Laptop del proyector, **mismo navegador que `/admin`** |
| `/overlay` | Ventana PiP con reacciones y timer sobre el PPT | Laptop del proyector |
| `/recap` | Público, después del evento | Cualquiera |

## 1. Preparar la laptop del proyector (unos minutos antes)

Usa **Chrome o Edge**: Firefox y Safari no tienen Document PiP.

- [ ] Entra a `/admin` e ingresa el PIN. La sesión queda guardada en ese navegador.
- [ ] Abre `/stage` en **el mismo navegador**. Si no, el stage no muestra "Revelar" y las teclas no avanzan el revelado.
- [ ] En `/stage`, haz **un clic** para activar el sonido. El navegador lo exige; el toggle de silencio está en la esquina.
- [ ] Abre `/overlay` y presiona **"Abrir PiP"**. Arrastra la mini ventana a una esquina.
- [ ] Abre un PPT en **pantalla completa** y verifica que la ventana PiP siga encima.
- [ ] Revisa que la duración de la ronda en `/admin` sea la que quieres (30 s por defecto).
- [ ] Revisa que el WiFi del salón deje abrir la app desde un celular.

## 2. Partida corta de verificación (3 celulares, ~5 min)

Úsala en el ensayo y, si hay dudas, otra vez antes de empezar. Usa los celulares A, B y C más la laptop.

1. **Entrar:** A, B y C escanean el QR de `/stage` y ponen su nombre. El contador del stage sube a 3.
2. **Equipos:**
   - A crea el equipo "Uno"; B se une con el código de A, o escaneando el QR del celular de A.
   - C crea el equipo "Dos".
   - El stage muestra los 2 equipos con sus miembros.
3. **Orden y pitch:** en `/admin` ordena (Uno, Dos) e **Inicia el pitch** de "Uno".
   - Los celulares de A y B dicen "Es tu pitch"; el de C muestra la tarjeta de "Uno".
4. **Reacciones:** C manda varios emojis. Flotan en el stage **y en la ventana PiP sobre el PPT**.
5. **Ronda:** en `/admin`, **Abrir inversión**.
   - El timer se ve en los celulares, el stage y el PiP.
   - C invierte con el slider, activa el **Golden Ticket** y el proyector lo anuncia.
   - A y B no pueden invertir: es su equipo.
   - Prueba **+15 s**, y deja que el timer llegue a 0.
   - Al cerrar, todos ven el teaser **sin montos**.
6. **Segundo pitch:** inicia "Dos", abre la inversión, A y B invierten y **cierra manualmente**.
7. **Llegó tarde (opcional):** un cuarto navegador entra durante los pitches. **No** puede crear equipo, pero sí unirse a uno con su código.
8. **Revelado:** en `/stage` aparece **🏆 Revelar** (o úsalo desde `/admin`).
   - Avanza con **espacio o →**, con redoble, podio y confetti.
   - Cada celular muestra la posición de su equipo y sus stats.
9. **Recap:**
   - En "Nuestro proyecto", A agrega un link de GitHub.
   - En `/admin`, **publica el recap** y abre `/recap`.
   - Luego **despublícalo**.
10. **Reset:** en `/admin`, despublica el recap si está publicado y luego **Reset** (escribe RESET). Todos vuelven a la pantalla de entrada.

✅ Si todo esto pasó, la app está lista.

## 3. Justo antes de empezar

- [ ] **Reset** desde `/admin` para borrar las pruebas. Antes, despublica el recap si estaba publicado.
- [ ] Deja abiertos, en la laptop del proyector: `/admin`, `/stage` (sonido activado) y el PiP de `/overlay`.
- [ ] El MC dice: "Escaneen el QR, pongan su nombre y armen equipos con el código de 4 letras".

## 4. Durante el evento

- **No despliegues nada** (`npm run deploy`): un deploy desconecta a todos. Se reconectan solos, pero se corta el ritmo.
- **Orden recomendado por equipo:**
  1. Iniciar pitch.
  2. Pitch, con reacciones.
  3. Abrir inversión, con 30 s de timer.
  4. La ronda se cierra sola (o manualmente).
  5. Siguiente equipo.
- **Equipos:** después del primer pitch nadie puede crear equipos ni cambiarse por su cuenta. Los que llegan tarde **se unen** a uno existente con su código. Para mover a alguien, usa `/admin` (no se puede mientras su equipo de origen o destino tenga la ronda abierta).
- **Duplicados:** si ves a alguien con dos cuentas, usa **fusionar** en `/admin`, siempre **antes** del revelado, porque durante el revelado el ranking queda congelado.
- **Revelado:**
  - Desde el stage, "Revelar" solo aparece cuando ya pitchearon todos.
  - Desde `/admin` se puede forzar antes, pero los equipos que no pitchearon quedan fuera del ranking.
  - **No tiene vuelta atrás.**
- **Si un celular se queda congelado:** que recargue la página. Vuelve como la misma persona y con su inversión.

## 5. Después del evento

- [ ] Los equipos completan sus links en "Nuestro proyecto". Pueden hacerlo hasta 7 días después; el admin puede editar siempre.
- [ ] **Publica el recap** desde `/admin` y comparte `/recap` en IG o LinkedIn.
- [ ] **No hagas reset** después del evento real: borraría el recap. El sistema exige despublicarlo antes de resetear, justamente para evitarlo.

## Notas técnicas

- **Cupo de escrituras:** el free tier de Cloudflare permite 100k escrituras al día y se reinicia a las **19:00 hora de Lima** (00:00 UTC). Una partida normal usa unos pocos miles.
- **Admin:** con 5 PIN incorrectos seguidos, el login se bloquea 60 s. La laptop del proyector mantiene la sesión, así que no hace falta volver a ingresar el PIN.
- **Cambiar el PIN:** `npx wrangler secret put ADMIN_PIN` en una terminal normal, no con el `!` de Claude Code, porque pide escribir el valor. No hace falta redeploy.
