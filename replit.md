# AI Nutrition Tracker

A full-stack nutrition tracking web app with a personal-AI feel. Users log meals (by food search or natural-language input), see calorie/macro breakdowns, and get personalized recommendations driven by an in-app linear-regression TDEE model.

## Architecture

- **Monorepo**: pnpm workspaces (Replit's standard scaffold).
- **Frontend** (`artifacts/nutrition-tracker`): React + Vite + TypeScript + TailwindCSS + shadcn/ui + Wouter routing + TanStack Query + Recharts. Pastel theme (mint/cream/lavender). Wraps protected routes in an `AuthGuard` that uses a JWT bearer token stored in `localStorage` under `nutrition_token`.
- **Backend** (`artifacts/api-server`): Node.js + Express + TypeScript. Mounted at `/api`. Uses Drizzle ORM against the project's PostgreSQL database (provisioned via `DATABASE_URL`). Auth via bcryptjs + jsonwebtoken (signed with `SESSION_SECRET`).
- **Shared libs**:
  - `lib/api-spec` — single OpenAPI spec (source of truth).
  - `lib/api-zod` — Zod schemas generated from the spec (used for request validation).
  - `lib/api-client-react` — TanStack Query hooks generated from the spec (used by the frontend).
  - `lib/db` — Drizzle schema (`users`, `meals` tables) and the database client.

## ML model

`artifacts/api-server/src/lib/mlModel.ts` implements a from-scratch linear regression that predicts BMR from `weight, height, age` per gender. It's trained at boot time with batch gradient descent (2,000 iterations) on a 1,080-sample synthetic dataset whose ground truth is the Mifflin-St Jeor equation. The learned weights converge to (≈ 10·weight + 6.25·height − 5·age + bias) — i.e. the model rediscovers the Mifflin-St Jeor coefficients. TDEE is BMR × activity factor, and target calories are TDEE adjusted by goal (-500 for "lose", +400 for "gain"). The `/ai/model-info` route returns the trained weights + sample data for the transparency page.

## NLP meal parser

`artifacts/api-server/src/lib/nlpParser.ts` is a rule-based tokenizer that splits free text on commas/conjunctions, parses leading numerals or number-words ("two", "half"), recognizes units (cup, slice, glass, bowl, piece, g) and falls back to per-food piece weights (e.g. 1 roti = 40g) before computing nutrition from the food database.

## Food database

`artifacts/api-server/src/lib/foodDatabase.ts` contains 32 curated entries (per-100g macros + sugar) covering Indian, Western, fast-food, and sweet categories with aliases and piece-gram conversions.

## Important commands

- `pnpm -w run typecheck:libs` — rebuild library declarations after schema/spec changes.
- `pnpm --filter @workspace/db run push --force` — push Drizzle schema to Postgres.
- `pnpm --filter @workspace/api-server run typecheck` — typecheck backend.
- `pnpm --filter nutrition-tracker run typecheck` — typecheck frontend.

## Auth flow

1. POST `/api/auth/register` → returns `{ token, user }`. Frontend stores token in `localStorage["nutrition_token"]`.
2. `setAuthTokenGetter` in `lib/api-client-react/src/custom-fetch.ts` reads the token and attaches `Authorization: Bearer <token>` to every request.
3. `AuthGuard` calls `useGetCurrentUser`; on 401 it redirects to `/login`.
4. Logout = `localStorage.removeItem("nutrition_token")` + `queryClient.clear()` + redirect.
