import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import { mockupPreviewPlugin } from "./mockupPreviewPlugin";

const isReplit = process.env.REPL_ID !== undefined;

export default defineConfig(async ({ mode }) => {
  const projectRoot = path.resolve(import.meta.dirname, "..", "..");
  const rootEnv = loadEnv(mode, projectRoot, "");
  const localEnv = loadEnv(mode, import.meta.dirname, "");
  for (const [key, value] of Object.entries({ ...rootEnv, ...localEnv })) {
    if (process.env[key] === undefined) process.env[key] = value;
  }

  const rawPort = process.env.PORT ?? "5174";
  const port = Number(rawPort);
  if (Number.isNaN(port) || port <= 0) {
    throw new Error(`Invalid PORT value: "${rawPort}"`);
  }

  const basePath = process.env.BASE_PATH ?? "/";

  const replitPlugins = isReplit
    ? [
        (await import("@replit/vite-plugin-runtime-error-modal")).default(),
        ...(process.env.NODE_ENV !== "production"
          ? [
              await import("@replit/vite-plugin-cartographer").then((m) =>
                m.cartographer({ root: projectRoot }),
              ),
            ]
          : []),
      ]
    : [];

  return {
    base: basePath,
    plugins: [mockupPreviewPlugin(), react(), tailwindcss(), ...replitPlugins],
    resolve: {
      alias: { "@": path.resolve(import.meta.dirname, "src") },
    },
    root: path.resolve(import.meta.dirname),
    build: {
      outDir: path.resolve(import.meta.dirname, "dist"),
      emptyOutDir: true,
    },
    server: {
      port,
      host: "0.0.0.0",
      allowedHosts: true,
      fs: { strict: true, deny: ["**/.*"] },
    },
    preview: {
      port,
      host: "0.0.0.0",
      allowedHosts: true,
    },
  };
});
