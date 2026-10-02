// Recap público (/recap), ticket 10. Usa HTTP GET /api/recap, sin WebSocket.
// Sin publicar, el endpoint responde 404 y aquí se ve "Pronto".
import { useEffect, useState } from "react";
import type { VistaRecap as TipoVistaRecap } from "../../../motor/proyecciones";
import { Avatar } from "../../componentes/Avatar";
import { Cargando } from "../../componentes/Cargando";
import { Logo } from "../../componentes/Logo";
import "./recap.css";

type Recap = NonNullable<TipoVistaRecap["recap"]>;
type Tarjeta = Recap["equipos"][number];

const MEDALLA: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };
const formatoMonto = (n: number) => `$${n.toLocaleString("en-US")}`;

function formatoFecha(iso: string): string {
  const [a, m, d] = iso.split("-").map(Number);
  const texto = new Date(Date.UTC(a, m - 1, d, 12)).toLocaleDateString("es-PE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Lima",
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

type Estado = { tipo: "cargando" } | { tipo: "pronto" } | { tipo: "error" } | { tipo: "ok"; fecha: string; recap: Recap };

export default function VistaRecap() {
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });

  useEffect(() => {
    document.title = "Recap · Stupid Hackathon DSC PUCP";
    fetch("/api/recap")
      .then(async (r) => {
        if (r.status === 404) return setEstado({ tipo: "pronto" });
        if (!r.ok) return setEstado({ tipo: "error" });
        const v = (await r.json()) as TipoVistaRecap;
        setEstado(v.recap ? { tipo: "ok", fecha: v.fechaEvento, recap: v.recap } : { tipo: "pronto" });
      })
      .catch(() => setEstado({ tipo: "error" }));
  }, []);

  if (estado.tipo === "cargando") return <Cargando texto="Cargando el recap…" />;
  if (estado.tipo !== "ok") {
    return (
      <div className="recap recap--vacio">
        <Logo alto={72} />
        <h1>{estado.tipo === "pronto" ? "Pronto 👀" : "No se pudo cargar el recap"}</h1>
        <p>
          {estado.tipo === "pronto"
            ? "Los resultados de la Stupid Hackathon se publican aquí."
            : "Revisa tu conexión y vuelve a intentarlo."}
        </p>
      </div>
    );
  }

  const { recap, fecha } = estado;
  const podio = recap.equipos.filter((t) => t.posicion <= 3);

  return (
    <div className="recap">
      <header className="recap__cabecera">
        <Logo alto={64} />
        <div>
          <h1 className="recap__titulo">Stupid Hackathon</h1>
          <p className="recap__fecha">DSC PUCP · {formatoFecha(fecha)}</p>
        </div>
      </header>

      {podio.length > 0 && (
        <section className="recap__podio" aria-label="Podio">
          {podio.map((t) => (
            <div key={t.equipoId} className={`recap__podio-item recap__podio-item--${t.posicion}`}>
              <span className="recap__podio-medalla">{MEDALLA[t.posicion]}</span>
              <strong>{t.proyecto || t.nombre}</strong>
              {t.proyecto && <span>{t.nombre}</span>}
              <span className="recap__podio-monto">{formatoMonto(t.total)}</span>
            </div>
          ))}
        </section>
      )}

      <section className="recap__tarjetas" aria-label="Proyectos">
        {recap.equipos.map((t) => (
          <TarjetaProyecto key={t.equipoId} t={t} />
        ))}
      </section>

      <footer className="recap__pie">
        Dinero 100 % ficticio. Las inversiones individuales nunca se muestran. Hecho con 💚 por DSC PUCP.
      </footer>
    </div>
  );
}

function TarjetaProyecto({ t }: { t: Tarjeta }) {
  const links = [
    { url: t.links.github, texto: "GitHub" },
    { url: t.links.slides, texto: "Slides" },
    { url: t.links.video, texto: "Video / demo" },
  ].filter((l): l is { url: string; texto: string } => Boolean(l.url));
  return (
    <article className="recap__tarjeta">
      <div className="recap__tarjeta-cabecera">
        <span className="recap__tarjeta-pos">{MEDALLA[t.posicion] ?? `#${t.posicion}`}</span>
        <div className="recap__tarjeta-nombres">
          <h2>{t.proyecto || t.nombre}</h2>
          {t.proyecto && <p>{t.nombre}</p>}
        </div>
      </div>
      {t.descripcion && <p className="recap__tarjeta-desc">{t.descripcion}</p>}
      <p className="recap__tarjeta-datos">
        <strong>{formatoMonto(t.total)}</strong> · {t.inversores} {t.inversores === 1 ? "inversor" : "inversores"}
        {t.reaccionTop && (
          <span className="recap__tarjeta-reaccion">
            {t.reaccionTop.emoji} ×{t.reaccionTop.conteo}
          </span>
        )}
      </p>
      <ul className="recap__tarjeta-miembros">
        {t.miembros.map((m) => (
          <li key={m.id}>
            <Avatar seed={m.id} size={32} titulo={m.nombre} />
            <span>{m.nombre}</span>
          </li>
        ))}
      </ul>
      {links.length > 0 && (
        <div className="recap__tarjeta-links">
          {links.map((l) => (
            <a key={l.texto} href={l.url} target="_blank" rel="noopener noreferrer">
              {l.texto} ↗
            </a>
          ))}
        </div>
      )}
    </article>
  );
}
