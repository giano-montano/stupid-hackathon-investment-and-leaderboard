// Document Picture-in-Picture (Chrome/Edge 116+): ventana siempre encima, incluso sobre un PPT
// en pantalla completa. https://developer.chrome.com/docs/web-platform/document-picture-in-picture

interface DocumentPictureInPicture extends EventTarget {
  requestWindow(opciones?: { width?: number; height?: number; disallowReturnToOpener?: boolean }): Promise<Window>;
  readonly window: Window | null;
}

function api(): DocumentPictureInPicture | undefined {
  return (window as unknown as { documentPictureInPicture?: DocumentPictureInPicture }).documentPictureInPicture;
}

export function soportaPip(): boolean {
  return typeof api()?.requestWindow === "function";
}

/**
 * Copia las hojas de estilo de la pestaña a la ventana PiP (reglas inline o <link> si son de otro origen).
 * `cssText` de cada regla incluye los @keyframes y @media, así que las animaciones CSS llegan al PiP.
 * Es una copia al abrir: el CSS del overlay ya está cargado (import estático en ContenidoOverlay).
 */
function copiarEstilos(destino: Document): void {
  for (const hoja of Array.from(document.styleSheets)) {
    try {
      const css = Array.from(hoja.cssRules)
        .map((r) => r.cssText)
        .join("\n");
      const style = destino.createElement("style");
      style.textContent = css;
      destino.head.appendChild(style);
    } catch {
      if (!hoja.href) continue;
      const link = destino.createElement("link");
      link.rel = "stylesheet";
      link.href = hoja.href;
      destino.head.appendChild(link);
    }
  }
}

/** Abre (o reutiliza) la ventana PiP, le copia los estilos y devuelve su ventana. Requiere un gesto del usuario. */
export async function abrirPip(ancho: number, alto: number): Promise<Window> {
  const pip = api();
  if (!pip) throw new Error("Document Picture-in-Picture no disponible");
  if (pip.window) return pip.window;
  const w = await pip.requestWindow({ width: ancho, height: alto });
  copiarEstilos(w.document);
  w.document.title = "Overlay · Stupid Hackathon";
  w.document.documentElement.lang = "es";
  w.document.body.classList.add("overlay-pip");
  return w;
}
