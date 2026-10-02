import { Suspense } from "react";
import { RUTAS, rutaActual } from "./rutas";
import { Cargando } from "./componentes/Cargando";

// Router mínimo por pathname (las vistas no navegan entre sí: cada una es una URL distinta).
export function App() {
  const Vista = RUTAS[rutaActual()];
  return (
    <Suspense fallback={<Cargando />}>
      <Vista />
    </Suspense>
  );
}
