# Nourish — AI Nutrition Tracker

A full-stack nutrition tracking app: clean modern UI, JWT auth, meal logging, calorie/macro charts, and an in-app linear-regression model that personalises calorie targets and recommendations.

- **Frontend** — React + Vite + TypeScript + TailwindCSS + shadcn/ui (`artifacts/nutrition-tracker`)
- **API** — Node + Express + TypeScript + Drizzle ORM (`artifacts/api-server`)
- **Database** — PostgreSQL (schema in `lib/db`)
- **Monorepo** — pnpm workspaces

---

## Run on Windows (step-by-step)

These steps assume you've downloaded and unzipped the project to a folder, e.g. `C:\projects\nourish`.

### 1. Install the prerequisites

| Tool | Version | Where to get it |
| --- | --- | --- |
| **Node.js** | 20 LTS or newer | https://nodejs.org/ — pick the **LTS Windows Installer (.msi)** |
| **pnpm** | 9 or newer | After Node is installed, open PowerShell and run: `npm install -g pnpm` |
| **PostgreSQL** | 14 or newer | See the next section |
| **Git** *(optional)* | any | https://git-scm.com/download/win |

Verify everything is installed by opening a **new** PowerShell window and running:

```powershell
node --version    # should print v20.x or higher
pnpm --version    # should print 9.x or higher
psql --version    # should print psql (PostgreSQL) 14 or higher (skip if using Docker/Neon)
```

### 2. Get a PostgreSQL database

Pick **one** of these — whichever feels easiest:

**Option A — Native installer (recommended for most users)**
1. Download the Windows installer: https://www.postgresql.org/download/windows/
2. During install, set the password for the `postgres` user to `postgres` (or remember whatever you choose).
3. Keep the default port `5432`.
4. After install opens **SQL Shell (psql)** from the Start Menu, press Enter through the prompts, then run:
   ```sql
   CREATE DATABASE nourish;
   ```

**Option B — Docker Desktop**
```powershell
docker run --name nourish-pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16
```
The database `postgres` already exists; use that, or run `docker exec -it nourish-pg psql -U postgres -c "CREATE DATABASE nourish;"`.

**Option C — Neon (no install, free tier)**
Sign up at https://neon.tech, create a new project, and copy the connection string from the dashboard. Skip the rest of this step.

### 3. Configure environment variables

In PowerShell, from the project root:

```powershell
cd C:\projects\nourish
copy .env.example .env
notepad .env
```

Set two values:

- **`DATABASE_URL`** — your Postgres connection string. For the local installer (Option A) with the suggested password, the default in `.env.example` already works:
  ```
  DATABASE_URL=postgresql://postgres:postgres@localhost:5432/nourish
  ```
  For Neon, paste the URL Neon gave you (it ends with `?sslmode=require`).
- **`SESSION_SECRET`** — any random string of 32+ characters. Used to sign auth tokens.

Save and close Notepad.

### 4. Install all dependencies

From the project root:

```powershell
pnpm install
```

This installs every package in the monorepo in one go (about 1–2 minutes the first time).

> If pnpm complains about a frozen lockfile, run `pnpm install --no-frozen-lockfile` once. This regenerates the lockfile for Windows.

### 5. Create the database tables

```powershell
pnpm --filter @workspace/db push
```

You should see `[+] All tables created` (or `Changes applied` if tables already exist).

### 6. Start the backend (API server)

In **PowerShell window #1** (keep it open):

```powershell
pnpm --filter @workspace/api-server dev
```

Wait for `Server listening { port: 8080, host: '0.0.0.0' }`.

### 7. Start the frontend (web app)

Open a **second** PowerShell window, `cd` back to the project root, then:

```powershell
pnpm --filter @workspace/nutrition-tracker dev
```

Wait for `Local: http://localhost:5173/`.

### 8. Open the app

Visit **http://localhost:5173** in your browser. Sign up, fill in your profile, and start logging meals.

The Vite dev server transparently forwards every `/api/*` call to the backend on port 8080 — no extra config required.

---

## Day-to-day commands

| What you want to do | Command |
| --- | --- |
| Start the API | `pnpm --filter @workspace/api-server dev` |
| Start the web app | `pnpm --filter @workspace/nutrition-tracker dev` |
| Re-sync database schema after editing `lib/db/src/schema` | `pnpm --filter @workspace/db push` |
| Type-check everything | `pnpm typecheck` |
| Production build | `pnpm build` |

You can edit `.env` and restart the affected window — both apps re-read it on startup.

---

## Customising ports

If port `8080` or `5173` is already taken on your machine, edit `.env`:

```
PORT=9000                                  # API server port
VITE_API_PROXY_TARGET=http://localhost:9000  # tell the frontend where to find it
```

To change the frontend port, run it with an inline variable in PowerShell:

```powershell
$env:PORT=3000; pnpm --filter @workspace/nutrition-tracker dev
```

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `Error: connect ECONNREFUSED 127.0.0.1:5432` | Postgres isn't running. Open **Services** in Windows and start `postgresql-x64-16` (or whatever version you installed). For Docker: `docker start nourish-pg`. |
| `password authentication failed for user "postgres"` | The password in your `DATABASE_URL` doesn't match what you set during Postgres install. Edit `.env` and try again. |
| `relation "users" does not exist` | You skipped step 5. Run `pnpm --filter @workspace/db push`. |
| `DATABASE_URL is not set` | Your `.env` is missing or in the wrong folder. It must be at the project root (next to `package.json`). |
| `EADDRINUSE: address already in use :::8080` | Something else is using port 8080. Set a different `PORT` in `.env` (and update `VITE_API_PROXY_TARGET` to match). |
| `pnpm install` fails with platform errors | Run `pnpm install --no-frozen-lockfile` once. |
| Login returns 401 even with the right password | Old tokens stop working when `SESSION_SECRET` changes. Just sign in again. |
| PowerShell says `pnpm` is not recognised | Close and reopen PowerShell after installing pnpm so it picks up the updated PATH. |

> **Tip:** if you prefer a Unix-like shell on Windows, both **Git Bash** (ships with Git for Windows) and **WSL** work fine — the same `pnpm ...` commands above work unchanged.

---

## Project layout

```
.
├── artifacts/
│   ├── api-server/          # Express + Drizzle API
│   ├── nutrition-tracker/   # React + Vite frontend
│   └── mockup-sandbox/      # Design preview server (optional, Replit-only)
├── lib/
│   ├── db/                  # Drizzle schema + migrations
│   ├── api-spec/            # OpenAPI spec
│   ├── api-zod/             # Zod schemas generated from the spec
│   └── api-client-react/    # Generated TanStack Query hooks
├── .env.example             # template — copy to .env
├── pnpm-workspace.yaml
└── package.json
```
#
