<div align="center">

# 💸 Stupid Hackathon

**Proyectos inútiles. Inversiones ficticias. Gloria real.**

Una plataforma en tiempo real para correr una *stupid hackathon* en una noche: la gente entra con un QR,<br>
arma equipos, pitchea algo absurdo y el público invierte un millón de dólares que no existe.

Hecha para la integración de **DSC PUCP** del 2 de octubre de 2026. Se usó una vez y cumplió.

<img src="docs/img/proyector.png" alt="Vista de proyector: QR para entrar y contador de personas conectadas" width="100%">

</div>

---

## 🎬 Cómo va la noche

1. **📱 Escaneas y entras.** Escribes tu nombre, te toca un avatar aleatorio. Sin cuentas.
2. **🤝 Armas equipo.** Código de 4 letras, estilo Kahoot o Among Us.
3. **🗣️ Pitcheas.** Mientras hablas, el público reacciona con 🔥 💀 😂 🤡 y los emojis flotan **encima de tus diapositivas**.
4. **💰 Invierten en ti.** Al acabar se abre una ronda de 30 segundos. Cada persona tiene $1,000,000 ficticios y **un solo Golden Ticket** en toda la noche, que duplica su inversión.
5. **🏆 Revelado.** Los montos se guardan en secreto hasta el final: del último al primero, podio, redoble y confeti.
6. **📸 Recap.** Queda una página con todos los proyectos inútiles para reírse después.

<div align="center">
<img src="docs/img/celular.png" alt="Vista de celular: pantalla para entrar escribiendo tu nombre" width="280">
</div>

## 🛠️ Lo interesante por dentro

- **Todo el evento es un Durable Object** de Cloudflare: el estado vive en su SQLite y los clientes se sincronizan por WebSocket.
- **El servidor manda.** Cierra las rondas aunque el reloj de un celular esté desfasado, y ninguna vista pública recibe montos antes del revelado.
- **Cada rol recibe su propia proyección** del estado: asistente, organizador, proyector y overlay.
- **Las reacciones sobre el PPT** usan la API *Document Picture-in-Picture*: una ventana siempre encima, incluso con la presentación en pantalla completa.

**Stack:** TypeScript · React · Vite · Cloudflare Workers + Durable Objects · Vitest

Se desarrolló con agentes de IA sobre una spec escrita: [`goal.md`](goal.md), [`spec.md`](spec.md) y sus [tickets](.scratch/stupid-hackathon/issues).

## 🚀 Córrela

```bash
npm install
cp .dev.vars.example .dev.vars   # ahí va el PIN de organizador
npm run dev                      # http://localhost:5173
```

| Ruta | Para quién |
|---|---|
| `/` | Asistentes, desde el celular |
| `/stage` | El proyector |
| `/overlay` | Las reacciones sobre las diapositivas |
| `/admin` | Quien organiza, con PIN |

¿La vas a usar en un evento? [Guía de ensayo y día del evento](docs/ensayo-y-dia-del-evento.md).

## 👥 Quiénes

Hecha por **[Giano Montaño](https://github.com/giano-montano)**, con aportes de **Leonardo Flores**, para [DSC PUCP](https://github.com/DSC-PUCP).
