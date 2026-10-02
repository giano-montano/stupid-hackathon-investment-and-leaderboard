import { defineConfig } from "vitest/config";

// Config separada de vite.config.ts para no cargar el plugin de Cloudflare:
// los tests del motor corren en Node puro.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
