import type { Azar, Entorno } from "./tipos";

const ALFABETO = "abcdefghijkmnpqrstuvwxyz23456789";

function aleatorio(n: number): string {
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  let s = "";
  for (const b of bytes) s += ALFABETO[b % ALFABETO.length];
  return s;
}

/** Azar real (crypto). Lo usa el Durable Object. */
export const azarCripto: Azar = {
  id: () => aleatorio(10),
  token: () => aleatorio(32),
  entero: (max) => {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % max;
  },
};

/** Azar determinista para tests: ids "id1", "id2"...; tokens "tok1"...; entero con LCG. */
export function azarDeterminista(semilla = 1): Azar {
  let n = 0;
  let s = semilla;
  return {
    id: () => `id${++n}`,
    token: () => `tok${++n}`,
    entero: (max) => {
      s = (s * 1103515245 + 12345) % 2147483648;
      return s % max;
    },
  };
}

export function entornoPorDefecto(): Entorno {
  return { azar: azarCripto };
}
