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

Producción: https://stupid-hackathon-dsc.gianomontanoc.workers.dev (`/`, `/stage`, `/admin`, `/overlay`, `/recap`).

### Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Vite + Worker + Durable Object en un solo proceso (`@cloudflare/vite-plugin`), en http://localhost:5173. Lee secrets de `.dev.vars` (copia `.dev.vars.example`). Para probar con el celular: `npm run dev -- --host`. |
| `npm test` | Vitest sobre el motor puro (`src/**/*.test.ts`, en Node). |
| `npm run build` | `tsc -b` (cliente + worker + configs) y `vite build` → `dist/`. |
| `npm run deploy` | Build + `wrangler deploy`. **No uses `npx wrangler deploy` solo**: despliega el último `dist/` sin recompilar. |
| `npm run cf-typegen` | Regenera `worker-configuration.d.ts` (tipo `Env`) tras tocar `wrangler.jsonc` o `.dev.vars`. |

### Mapa de carpetas

```
src/
  protocolo/            Tipos de mensajes cliente<->servidor. index.ts = sobres + uniones; un archivo por feature.
  motor/                Motor PURO (sin I/O). Toda regla de juego vive aquí.
    index.ts            API pública: aplicar, estadoInicial, rehidratar, vista*, resolverActor, alarma.
    aplicar.ts          aplicar(estado, cmd, actor, ahora, entorno?) + registro de handlers (ya compone todas las features).
    estado.ts           Estado = intersección de los slices de cada feature.
    proyecciones.ts     vistaAsistente/Stage/Admin/Recap = spread de lo que aporta cada feature.
    identidad.ts        (rol, token) del socket -> Actor.
    alarma.ts           proximaAlarma / comandoAlarma (ticket 06; el DO ya los usa).
    tipos.ts, util.ts   Actor, Audiencia, Evento, Resultado, Handler; rechazar(), esRechazo(), exigirAsistente(), exigirAdmin().
    pruebas.ts          Helper de tests: nuevaPartida() con azar determinista, reloj controlado y vistas.
    features/<f>/       evento, personas, equipos, admin, pitch, reacciones, inversion, golden, revelado, proyecto, recap
      estado.ts         Slice de estado de la feature (forma ya pre-declarada según spec.md).
      comandos.ts       Handlers de sus comandos.
      vistas.ts         Su aporte a cada proyección por rol.
      <f>.test.ts       Tests de la feature.
  worker/
    index.ts            Worker: /ws y /api/* -> Durable Object (lo demás son static assets con fallback SPA).
    evento-do.ts        EventoDO: adaptador delgado (WebSocket hibernable, SQLite, alarma, difusión).
  cliente/
    main.tsx, App.tsx   Arranque y router mínimo por pathname.
    rutas.ts            Tabla ruta -> vista (lazy).
    conexion/           conexion.ts (WebSocket por rol, backoff, enviar() -> ack/error, ahoraServidor()),
                        hooks.ts (useConexion, useEventos), sesion.ts (tokens en localStorage + cookie).
    componentes/        Avatar (DiceBear), Logo, QR, IndicadorConexion, Cargando.
    estilos/            tokens.css (paleta DSC como variables CSS) y base.css (.boton, .campo, .centrado…).
    vistas/<vista>/     asistente, stage, admin, overlay, recap. Vista<X>.tsx elige la sub-pantalla;
                        pantallas/ tiene una sub-pantalla por archivo.
public/                 logo-dsc.png, logo-dsc-fondo-negro.png (servidos en /).
```

### Cómo funciona (lo mínimo)

- El cliente abre `/ws`, manda `{tipo:"hola", rol, token}` y recibe `{tipo:"vista", vista, respuestaHola:true}` (snapshot de su rol). `/overlay` usa el rol `stage`. Un admin sin token válido recibe `vista: null`.
- Comandos: `{tipo:"cmd", id, cmd}` → `{tipo:"ack", id, respuesta}` o `{tipo:"error", id, codigo, mensaje}`. El `mensaje` ya viene en español para la UI.
- Tras cada comando exitoso el DO: persiste, difunde los `eventos` a su audiencia (`{tipo:"evento"}`) y **reenvía la vista a cada socket cuya proyección cambió**. La UI se dibuja desde `vista` (estado confirmado por el servidor); los eventos son para cosas efímeras (anuncios, animaciones, reacciones).
- El actor se resuelve en cada mensaje desde `(rol, token)` del socket, así expulsar/fusionar/reset se reflejan solos. Tras `entrar` (o el login de admin) el cliente guarda el token y llama `conexion.identificar()` (re-`hola`).
- "Conectado" = persona con algún WebSocket de asistente abierto (`CtxVista.conectados` en las proyecciones).
- Persistencia: el estado completo se guarda como JSON en una fila de SQLite (tabla `estado`). Agregar campos no requiere migración: `rehidratar` rellena con el valor inicial del slice. Free tier = 100k filas escritas/día: comandos muy frecuentes (reacciones) deben devolver `diferible: true` (el DO agrupa la escritura cada 2 s y **no** recalcula vistas ni alarma: un comando diferible no debe cambiar proyecciones). Los eventos `reacciones` el DO los agrupa en ventanas de ~300 ms (`motor/features/reacciones/agregador.ts`).
- Timer de ronda (06): implementar `motor/alarma.ts`; el DO ya programa la alarma tras cada comando y aplica el comando de sistema cuando suena.
- `/api/recap` (HTTP GET) devuelve `vistaRecap` (10: agregar 404 si no está publicado y caché corta en `evento-do.ts`).

### Receta: agregar un comando al motor

1. Tipo en `src/protocolo/<feature>.ts`: `export type ComandoEquipos = { tipo: "crearEquipo"; nombre: string } | ...;`
2. Handler en `src/motor/features/<feature>/comandos.ts` (si falta, no compila):
   ```ts
   export const comandos: HandlersDe<ComandoEquipos> = {
     crearEquipo(e, cmd, actor, { ahora, entorno }) {
       const yo = exigirAsistente(e, actor);
       if (esRechazo(yo)) return yo;
       if (typeof cmd.nombre !== "string") return rechazar("nombre_invalido", "Ponle nombre al equipo.");
       // `e` es un borrador (copia profunda): mutarlo es seguro; si rechazas, se descarta.
       return { respuesta: { codigo }, eventos: [{ audiencia: { tipo: "stage" }, payload: { tipo: "...", ... } }] };
     },
   };
   ```
   Valida siempre los tipos de `cmd` (viene del cliente). Usa `entorno.azar` para aleatoriedad y `ahora` para el tiempo: nada de `Date.now()` ni `Math.random()` en el motor.
3. Si necesitas estado nuevo, agrégalo al slice `features/<feature>/estado.ts` (interfaz + valor inicial).
4. Expón lo necesario en `features/<feature>/vistas.ts` con claves propias de la feature. **Nunca montos en vistas públicas antes del revelado.**
5. Test en `features/<feature>/<feature>.test.ts` con `nuevaPartida()` de `motor/pruebas.ts`: `p.entrar("Ana")`, `p.ok(cmd, actor)`, `p.aplicar(cmd, actor)`, `p.avanzar(ms)`, `p.vistaAsistente(id)`, `p.vistaStage()`, `p.eventos`. Actores: `ANONIMO`, `ADMIN`, `SISTEMA`, `asistente(id)`.
6. Desde la UI: `const { enviar } = useConexion("asistente"); const r = await enviar({ tipo: "crearEquipo", nombre }); if (!r.ok) setError(r.mensaje);`

No hace falta tocar `aplicar.ts`, `estado.ts`, `proyecciones.ts` ni `protocolo/index.ts`: ya importan todas las features.

### Receta: agregar un mensaje (evento) del protocolo

1. Payload en `src/protocolo/<feature>.ts`: `export type EventoGolden = { tipo: "goldenUsado"; nombre: string };`
2. Emítelo desde el handler: `eventos: [{ audiencia: { tipo: "stage" }, payload: { tipo: "goldenUsado", nombre } }]`. Audiencias: `{tipo:"asistente", id}`, `{tipo:"asistentes"}`, `{tipo:"stage"}` (incluye /overlay), `{tipo:"admin"}`.
3. Escúchalo en la UI: `useEventos("stage", (ev) => { if (ev.tipo === "goldenUsado") ... })`.
4. Si el dato debe sobrevivir a una recarga, un evento no basta: ponlo también en la vista (`vistas.ts`).

Los sobres (`hola`, `cmd`, `vista`, `ack`, `error`) están en `src/protocolo/index.ts`; casi nunca hay que tocarlos.

### Receta: agregar una vista o sub-pantalla

- **Sub-pantalla** (lo normal): crea `src/cliente/vistas/<vista>/pantallas/PantallaX.tsx` y agrega una rama en `Vista<Vista>.tsx` (p. ej. en `VistaAsistente.tsx` según `vista.yo`, `vista.fase`…). Lee datos con `useConexion("<rol>")`; tipos de la vista en `vistas/<vista>/tipos.ts`.
- **Ruta nueva**: crea `src/cliente/vistas/<nombre>/Vista<Nombre>.tsx` con `export default` y agrega una línea en `src/cliente/rutas.ts`. El fallback SPA del Worker ya sirve `index.html` para cualquier ruta.
- Estilos: CSS plano por vista (`vistas/<vista>/<vista>.css`, clases con prefijo de la vista) usando las variables de `estilos/tokens.css`. Comunes: `.boton`, `.boton--secundario`, `.campo`, `.error-texto`, `.centrado`.
- Componentes compartidos en `src/cliente/componentes/`: `<Avatar seed={persona.id} />`, `<QR valor="..." />`, `<Logo oscuro />`, `<IndicadorConexion estado={estadoSocket} />`.

### Despliegue y secrets

- Worker `stupid-hackathon-dsc` en la cuenta de Cloudflare autenticada en esta máquina (`npx wrangler whoami`).
- `ADMIN_PIN`: en local va en `.dev.vars` (copia `.dev.vars.example`); en producción, `npx wrangler secret put ADMIN_PIN`. El DO lo pasa al motor como `entorno.adminPin`.
  - **Local**: `cp .dev.vars.example .dev.vars` y edita `ADMIN_PIN=...`; reinicia `npm run dev` (Vite lo lee al arrancar: "Using secrets defined in .dev.vars").
  - **Producción**: `npx wrangler secret put ADMIN_PIN` (pide el valor por consola; no hace falta redeploy). Para cambiarlo, repite el comando. `npx wrangler secret list` confirma que existe.
  - Sin `ADMIN_PIN` configurado nadie puede entrar a `/admin` (error `admin_no_configurado`).
  - Login (`login(pin)`, ticket 03): comparación en tiempo constante; tras 5 fallos seguidos se bloquea 60 s. Un PIN incorrecto llega como ack con `respuesta: { ok: false, mensaje }` (no como error) para que el motor pueda contar el intento. Si es correcto, el ack trae `{ ok: true, token }`: la laptop lo guarda (`guardarTokenAdmin`) y re-identifica el socket. El `reset` conserva los tokens de admin y la config.
