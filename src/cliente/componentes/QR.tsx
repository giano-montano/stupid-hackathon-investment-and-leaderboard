import { QRCodeSVG } from "qrcode.react";

/** QR con margen blanco (legible en el proyector sobre fondo oscuro). */
export function QR({ valor, tamano = 320 }: { valor: string; tamano?: number }) {
  return (
    <div style={{ background: "#fff", padding: 16, borderRadius: 20, lineHeight: 0 }}>
      <QRCodeSVG value={valor} size={tamano} level="M" fgColor="#1b1830" />
    </div>
  );
}
