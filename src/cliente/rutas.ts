// Tabla de rutas de la SPA: una línea por vista. Cada vista se carga perezosamente (code splitting).
// El Worker sirve index.html para cualquier ruta (fallback SPA), así que basta con agregarla aquí.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";

export const RUTAS: Record<string, LazyExoticComponent<ComponentType>> = {
  "/": lazy(() => import("./vistas/asistente/VistaAsistente")),
  "/stage": lazy(() => import("./vistas/stage/VistaStage")),
  "/overlay": lazy(() => import("./vistas/overlay/VistaOverlay")),
  "/admin": lazy(() => import("./vistas/admin/VistaAdmin")),
  "/recap": lazy(() => import("./vistas/recap/VistaRecap")),
};

export function rutaActual(pathname = location.pathname): string {
  const limpia = pathname.replace(/\/+$/, "") || "/";
  return limpia in RUTAS ? limpia : "/";
}
