// Worker: los static assets (SPA) se sirven solos (wrangler.jsonc -> assets, con fallback SPA).
// Solo /ws y /api/* llegan aquí (run_worker_first) y se enrutan al único Durable Object del evento.
export { EventoDO } from "./evento-do";

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/ws" || url.pathname.startsWith("/api/")) {
      const stub = env.EVENTO.get(env.EVENTO.idFromName("evento"));
      return stub.fetch(request);
    }
    return new Response("No encontrado", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
