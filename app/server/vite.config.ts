// Bundles the server (and the few engine files it shares with the browser) into dist-server/index.js.
import { defineConfig } from "vite";

export default defineConfig({
  publicDir: false,
  build: {
    ssr: true,
    outDir: "dist-server",
    emptyOutDir: true,
    target: "node22",
    rollupOptions: { input: { index: "server/main.ts" } },
  },
  ssr: { noExternal: true },
});
