// Logo DSC PUCP. `oscuro` = versión para fondo negro (stage/overlay).
export function Logo({ oscuro = false, alto = 48 }: { oscuro?: boolean; alto?: number }) {
  return (
    <img
      src={oscuro ? "/logo-dsc-fondo-negro.png" : "/logo-dsc.png"}
      alt="DSC PUCP"
      style={{ height: alto, width: "auto", display: "block" }}
    />
  );
}
