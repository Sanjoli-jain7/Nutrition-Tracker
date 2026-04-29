import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

const isReplit = process.env.REPL_ID !== undefined;

export default defineConfig(async ({ mode }) => {
  // Load .env from the project root so the user only has to maintain one file.
  // Local artifact-level .env values still take precedence.
  const projectRoot = path.resolve(import.meta.dirname, "..", "..");
  const rootEnv = loadEnv(mode, projectRoot, "");
  const localEnv = loadEnv(mode, import.meta.dirname, "");
  for (const [key, value] of Object.entries({ ...rootEnv, ...localEnv })) {
    if (process.env[key] === undefined) process.env[key] = value;
  }

  const rawPort = process.env.PORT ?? "5173";
  const port = Number(rawPort);
  if (Number.isNaN(port) || port <= 0) {
    throw new Error(`Invalid PORT value: "${rawPort}"`);
  }

  const basePath = process.env.BASE_PATH ?? "/";
  const apiProxyTarget =
    process.env.VITE_API_PROXY_TARGET ?? "http://localhost:8080";

  const replitPlugins = isReplit
    ? [
        (await import("@replit/vite-plugin-runtime-error-modal")).default(),
        ...(process.env.NODE_ENV !== "production"
          ? [
              await import("@replit/vite-plugin-cartographer").then((m) =>
                m.cartographer({ root: projectRoot }),
              ),
              await import("@replit/vite-plugin-dev-banner").then((m) =>
                m.devBanner(),
              ),
            ]
          : []),
      ]
    : [];

  return {
    base: basePath,
    plugins: [react(), tailwindcss(), ...replitPlugins],
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "src"),
        "@assets": path.resolve(projectRoot, "attached_assets"),
      },
      dedupe: ["react", "react-dom"],
    },
    root: path.resolve(import.meta.dirname),
    build: {
      outDir: path.resolve(import.meta.dirname, "dist/public"),
      emptyOutDir: true,
    },
    server: {
      port,
      strictPort: true,
      host: "0.0.0.0",
      allowedHosts: true,
      fs: { strict: true },
      proxy: {
        "/api": { target: apiProxyTarget, changeOrigin: true },
      },
    },
    preview: {
      port,
      host: "0.0.0.0",
      allowedHosts: true,
      proxy: {
        "/api": { target: apiProxyTarget, changeOrigin: true },
      },
    },
  };
});
