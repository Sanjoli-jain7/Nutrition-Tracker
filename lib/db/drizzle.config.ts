import { defineConfig } from "drizzle-kit";
import { config as loadEnv } from "dotenv";
import path from "path";
import { existsSync } from "fs";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));

for (const candidate of [
  path.resolve(here, "..", "..", ".env"),
  path.resolve(here, ".env"),
  path.resolve(process.cwd(), ".env"),
]) {
  if (existsSync(candidate)) {
    loadEnv({ path: candidate, override: false, quiet: true });
  }
}

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is not set. Copy .env.example to .env at the project root and set DATABASE_URL.",
  );
}

export default defineConfig({
  schema: "./src/schema/index.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});