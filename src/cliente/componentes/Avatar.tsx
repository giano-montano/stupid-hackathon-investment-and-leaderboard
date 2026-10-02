// Avatar generado en el cliente con DiceBear (semilla = id de la persona). Sin CDN.
import { useMemo } from "react";
import { createAvatar } from "@dicebear/core";
import { funEmoji } from "@dicebear/collection";

export function Avatar({ seed, size = 48, titulo }: { seed: string; size?: number; titulo?: string }) {
  const uri = useMemo(() => createAvatar(funEmoji, { seed, radius: 50 }).toDataUri(), [seed]);
  return (
    <img
      src={uri}
      width={size}
      height={size}
      alt={titulo ?? ""}
      title={titulo}
      style={{ borderRadius: "50%", display: "block", flexShrink: 0 }}
    />
  );
}
