import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig, loadEnv } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig(({ mode }) => {
  // Server-only secrets from .env (written by scripts/set-key.ps1) reach the dev server's
  // process.env here; Vite never ships non-VITE_ variables to the browser.
  const env = loadEnv(mode, process.cwd(), "");
  for (const k of ["ANTHROPIC_API_KEY", "AI_MODEL", "AI_DAILY_LIMIT"])
    if (env[k] && !process.env[k]) process.env[k] = env[k];
  return {
    server: {
      port: 8080,
      strictPort: false,
    },
    plugins: [
      tanstackStart({
        server: { entry: "server" },
      }),
      viteReact(),
      tailwindcss(),
      tsconfigPaths(),
      nitro(),
    ],
  };
});
