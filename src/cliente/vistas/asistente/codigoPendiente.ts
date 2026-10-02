// Código de equipo que llega por el QR del equipo (`/?equipo=ABCD`).
// Se guarda en sessionStorage para sobrevivir al flujo de "entrar" y se limpia de la URL.
import { useCallback, useState } from "react";

const PARAM = "equipo";
const CLAVE = "sh_equipo_pendiente";

export function urlUnirse(codigo: string): string {
  return `${location.origin}/?${PARAM}=${encodeURIComponent(codigo)}`;
}

function leerInicial(): string | null {
  const url = new URL(location.href);
  const deUrl = url.searchParams.get(PARAM);
  if (deUrl) {
    url.searchParams.delete(PARAM);
    history.replaceState(null, "", url.pathname + url.search + url.hash);
    try {
      sessionStorage.setItem(CLAVE, deUrl);
    } catch {
      /* modo privado */
    }
    return deUrl.trim().toUpperCase() || null;
  }
  try {
    return sessionStorage.getItem(CLAVE)?.trim().toUpperCase() || null;
  } catch {
    return null;
  }
}

/** [código pendiente o null, descartarlo]. */
export function useCodigoPendiente() {
  const [codigo, setCodigo] = useState<string | null>(leerInicial);
  const descartar = useCallback(() => {
    try {
      sessionStorage.removeItem(CLAVE);
    } catch {
      /* modo privado */
    }
    setCodigo(null);
  }, []);
  return [codigo, descartar] as const;
}
