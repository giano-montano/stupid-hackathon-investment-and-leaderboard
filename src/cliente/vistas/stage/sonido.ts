// Sonidos del stage (ticket 11), sintetizados con Web Audio: sin archivos ni CDN.
// El navegador exige un gesto del usuario para sonar: `desbloquear()` se llama desde un clic.
// Silencio recordado en localStorage.

const CLAVE_SILENCIO = "sh_stage_silencio";

let ctx: AudioContext | null = null;
let ruido: AudioBuffer | null = null;

export function leerSilencio(): boolean {
  try {
    return localStorage.getItem(CLAVE_SILENCIO) === "1";
  } catch {
    return false;
  }
}

export function guardarSilencio(silencio: boolean): void {
  try {
    localStorage.setItem(CLAVE_SILENCIO, silencio ? "1" : "0");
  } catch {
    /* modo privado */
  }
}

/** Crea/reanuda el AudioContext. Llamar desde un clic o tecla. */
export function desbloquear(): void {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
}

export function desbloqueado(): boolean {
  return ctx?.state === "running";
}

function bufferRuido(c: AudioContext): AudioBuffer {
  if (ruido) return ruido;
  ruido = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const datos = ruido.getChannelData(0);
  for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
  return ruido;
}

function tono(c: AudioContext, frecuencia: number, inicio: number, duracion: number, volumen: number, tipo: OscillatorType) {
  const osc = c.createOscillator();
  const gan = c.createGain();
  osc.type = tipo;
  osc.frequency.value = frecuencia;
  gan.gain.setValueAtTime(0.0001, inicio);
  gan.gain.exponentialRampToValueAtTime(volumen, inicio + 0.01);
  gan.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);
  osc.connect(gan).connect(c.destination);
  osc.start(inicio);
  osc.stop(inicio + duracion + 0.05);
}

function golpe(c: AudioContext, inicio: number, volumen: number, duracion = 0.08, frecuencia = 1800) {
  const src = c.createBufferSource();
  src.buffer = bufferRuido(c);
  const filtro = c.createBiquadFilter();
  filtro.type = "bandpass";
  filtro.frequency.value = frecuencia;
  filtro.Q.value = 0.8;
  const gan = c.createGain();
  gan.gain.setValueAtTime(volumen, inicio);
  gan.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);
  src.connect(filtro).connect(gan).connect(c.destination);
  src.start(inicio, Math.random() * 0.5);
  src.stop(inicio + duracion + 0.02);
}

function listo(): AudioContext | null {
  if (!ctx || ctx.state !== "running" || leerSilencio()) return null;
  return ctx;
}

/** Tic (par) o tac (impar) del reloj en los últimos segundos. */
export function tictac(segundo: number): void {
  const c = listo();
  if (!c) return;
  const t = c.currentTime;
  tono(c, segundo % 2 === 0 ? 1500 : 1000, t, 0.06, 0.35, "square");
  golpe(c, t, 0.25, 0.04, 3000);
}

/** Cierre de la ronda: campanita. */
export function campana(): void {
  const c = listo();
  if (!c) return;
  const t = c.currentTime;
  tono(c, 1318.5, t, 0.9, 0.3, "sine");
  tono(c, 1975.5, t + 0.02, 0.7, 0.15, "sine");
}

/** Redoble de tambor (~2.4 s) que acelera y termina en platillo. */
export function redoble(): void {
  const c = listo();
  if (!c) return;
  const t0 = c.currentTime;
  const dur = 2.4;
  let t = 0;
  while (t < dur) {
    const prog = t / dur;
    golpe(c, t0 + t, 0.15 + prog * 0.45, 0.07, 400 + prog * 300);
    t += 0.075 - prog * 0.035;
  }
  golpe(c, t0 + dur, 0.9, 1.2, 6000);
  tono(c, 110, t0 + dur, 0.5, 0.5, "sine");
}

/** Revelar un puesto: "ta-dá" corto. */
export function tada(): void {
  const c = listo();
  if (!c) return;
  const t = c.currentTime;
  tono(c, 523.25, t, 0.15, 0.25, "triangle");
  tono(c, 783.99, t + 0.12, 0.45, 0.3, "triangle");
}

/** Fanfarria del 1.º lugar. */
export function fanfarria(): void {
  const c = listo();
  if (!c) return;
  const t = c.currentTime;
  const notas: [number, number, number][] = [
    [523.25, 0, 0.18],
    [523.25, 0.2, 0.18],
    [523.25, 0.4, 0.18],
    [659.25, 0.6, 0.5],
    [587.33, 1.1, 0.18],
    [659.25, 1.3, 0.18],
    [783.99, 1.5, 1.4],
  ];
  for (const [f, d, l] of notas) {
    tono(c, f, t + d, l, 0.28, "sawtooth");
    tono(c, f / 2, t + d, l, 0.18, "triangle");
  }
  // Acorde final.
  for (const f of [523.25, 659.25, 783.99, 1046.5]) tono(c, f, t + 1.5, 1.6, 0.12, "triangle");
  golpe(c, t + 1.5, 0.7, 1.4, 6000);
}
