import { config } from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";

const here = path.dirname(fileURLToPath(import.meta.url));

const candidates = [
  path.resolve(here, "..", "..", "..", ".env"),
  path.resolve(here, "..", "..", ".env"),
  path.resolve(here, "..", ".env"),
  path.resolve(process.cwd(), ".env"),
  path.resolve(process.cwd(), "..", "..", ".env"),
];

const seen = new Set<string>();
for (const envPath of candidates) {
  if (seen.has(envPath)) continue;
  seen.add(envPath);
  if (existsSync(envPath)) {
    config({ path: envPath, override: false, quiet: true });
  }
}
