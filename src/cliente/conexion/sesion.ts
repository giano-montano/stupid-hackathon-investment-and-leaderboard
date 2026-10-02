// Tokens guardados en el dispositivo: localStorage + cookie (respaldo si se borra uno de los dos).
const CLAVE_SESION = "sh_token";
const CLAVE_ADMIN = "sh_admin_token";
const UN_ANIO = 60 * 60 * 24 * 365;

function leer(clave: string): string | null {
  try {
    const v = localStorage.getItem(clave);
    if (v) return v;
  } catch {
    /* modo privado */
  }
  const m = document.cookie.match(new RegExp(`(?:^|; )${clave}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : null;
}

function guardar(clave: string, valor: string): void {
  try {
    localStorage.setItem(clave, valor);
  } catch {
    /* modo privado */
  }
  document.cookie = `${clave}=${encodeURIComponent(valor)}; Max-Age=${UN_ANIO}; Path=/; SameSite=Lax`;
}

function borrar(clave: string): void {
  try {
    localStorage.removeItem(clave);
  } catch {
    /* modo privado */
  }
  document.cookie = `${clave}=; Max-Age=0; Path=/; SameSite=Lax`;
}

export const leerTokenSesion = () => leer(CLAVE_SESION);
export const guardarTokenSesion = (t: string) => guardar(CLAVE_SESION, t);
export const borrarTokenSesion = () => borrar(CLAVE_SESION);

export const leerTokenAdmin = () => leer(CLAVE_ADMIN);
export const guardarTokenAdmin = (t: string) => guardar(CLAVE_ADMIN, t);
export const borrarTokenAdmin = () => borrar(CLAVE_ADMIN);
