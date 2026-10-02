export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return (
    <div className="centrado" style={{ color: "var(--texto-suave)" }}>
      {texto}
    </div>
  );
}
