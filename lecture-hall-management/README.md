# 🌿 LHMS — Lecture Hall Management System

A modern, full-stack, enterprise-grade **Lecture Hall Management System** for smart campus space optimization, real-time activity tracking, automated communications workflows (simulated SMS), and AI-driven hall recommendations.

**Stack:** React 19 (Vite) frontend + Express (TypeScript) backend + **PostgreSQL** for all persistent data (login credentials and every other dataset).

---

## 🚀 Features

- **Real-Time Hall Occupancy** — interactive matrix to monitor, occupy, or release lecture halls instantly across roles (Lecturer, Course Representative, Admin).
- **Weekly Schedule Grid** — visual timeline of scheduled classes with drag-and-drop/status controls and collision detection.
- **Smart SMS Watchdog** — alert timeline simulation that dispatches automated notifications to course representatives.
- **Occupancy Confirmation Watchdog** — when a class is scheduled/occupied, that hall is exclusively locked (no other booking or occupation is allowed). If a representative or lecturer does **not** confirm they entered the hall within **5 minutes** of the class start time, the system fires a one-time **in-app notification that plays a sound alert** (no SMS). The rep can confirm directly from the schedule grid ("Mark Occupied") or via the Live Occupancy tab, which clears the reminder.
- **AI-Powered Recommendation Engine** — server-side Google Gemini integration that suggests optimal spaces by capacity, facilities, and preferred building (with a heuristic fallback when no API key is set).
- **Sustainable Campus Pulse** — live aggregate stats of utilization, peak loading, and cancellation rates.
- **Persistent Storage** — everything (users, halls, schedules, approvals, notifications, SMS logs, activity logs) is stored in PostgreSQL.

---

## 🧰 Prerequisites

Install these before starting:

| Tool | Version | Notes |
|------|---------|-------|
| **Node.js** | v18.x or higher | Includes `npm` |
| **npm** | v9.x or higher | Bundled with Node.js |
| **PostgreSQL** | v14.x or higher | The database that stores all data |

> Windows users can install PostgreSQL via the [official installer](https://www.postgresql.org/download/windows/) or `winget install PostgreSQL.PostgreSQL`. During install, **remember the `postgres` superuser password** you set — you will need it below.

---

## 📋 Step-by-Step Launch Guide

Follow these steps in order. Every command is run from the project root (`lecture-hall-management/`).

### Step 1 — Get the code

Extract the project zip or clone the repository, then open a terminal in the project folder:

```bash
cd lecture-hall-management
```

### Step 2 — Install dependencies

```bash
npm install
```

This installs the React, Express, Vite, `pg` (PostgreSQL driver), and build-tooling packages.

### Step 3 — Create the PostgreSQL database

Open a terminal with `psql` available (on Windows, use the **SQL Shell (psql)** app or add PostgreSQL's `bin` folder to `PATH`). Connect as the superuser and create a database named `lhms`:

```sql
-- Connect first (enter your postgres password when prompted):
psql -U postgres

-- Then inside psql:
CREATE DATABASE lhms;
\q
```

Verify it exists:

```bash
psql -U postgres -l
```

You should see `lhms` in the list.

> Tip: If PostgreSQL is on a different host/port or uses another user, adjust the connection string in Step 4 accordingly.

### Step 4 — Configure environment variables

Copy the template into a local `.env` file:

```bash
cp .env.example .env
```

Open `.env` and set the values:

```env
# Google Gemini API Key for smart recommendations (optional).
# Leave as the default to use the built-in heuristic fallback.
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# Application URL
APP_URL="http://localhost:3000"

# PostgreSQL connection string — stores login credentials + all app data.
# Format: postgresql://USER:PASSWORD@HOST:PORT/DATABASE
DATABASE_URL="postgresql://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/lhms"
```

Replace `YOUR_POSTGRES_PASSWORD` with the password you set in Step 3.

> `.env` is git-ignored; only `.env.example` is committed. Never commit real credentials.

### Step 5 — (Optional) Prepare the database manually

The server **automatically creates its tables and seeds demo data on first launch**, so this step is optional. Run it if you want to set up the database without starting the server:

```bash
npm run db:setup
```

Expected output:

```
LHMS connected to PostgreSQL.
LHMS database schema ensured.
LHMS seed data inserted.
```

### Step 6 — Start the application

#### Development mode (recommended)

Runs the Express backend on **port 3000** with live HMR for the frontend:

```bash
npm run dev
```

On first run you will see:

```
LHMS connected to PostgreSQL.
LHMS database schema ensured.
LHMS seed data inserted.
LHMS backend running on http://localhost:3000
```

Open your browser to 👉 **http://localhost:3000**

#### Production mode

```bash
npm run build   # compiles frontend + bundles backend to dist/server.cjs
npm run start   # serves the production build on port 3000
```

---

## 🔐 Demo Login Credentials

After seeding, sign in with these accounts (credentials are stored as salted scrypt hashes in the `users` table):

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@ttu.edu` | `admin123` |
| Lecturer | `mensah@ttu.edu` | `lecturer123` |
| Course Representative | `caleb.osei@student.ttu.edu` | `rep123` |
> **Security note:** Accounts lock for 5 minutes after 3 failed attempts. Failed-attempt and lockout state is persisted in the database, so it survives server restarts.

---

## 🗄️ Database Reference

LHMS persists **all** data in PostgreSQL. Tables:

| Table | Purpose |
|-------|---------|
| `users` | Login accounts. `password_hash` + `password_salt` (scrypt), `role`, profile fields, rate-limit state. |
| `lecture_halls` | Hall definitions and live occupancy (`status`, `current_course`, `occupied_at`, `ends_at`). |
| `schedules` | Weekly class schedule with conflict detection. `confirmed_occupied` marks a class whose hall was confirmed entered; `reminded_at` records the last watchdog reminder sent. |
| `pending_approvals` | Course Rep registration requests (incl. hashed credentials); promoted to `users` on admin approval. |
| `notifications` | In-app notification feed. `sound` flags alerts that should play an audio chime on arrival. |
| `sms_logs` | Simulated SMS watchdog history. |
| `activity_logs` | Audit trail of all actions. |

- Schema is defined in **`schema.sql`** (can be run directly via `psql`).
- Tables are created automatically from the embedded DDL in **`db.ts`** on server start.
- Demo data is seeded **only when the database is empty** (idempotent).

### Re-seeding / resetting data

To wipe and reload demo data, drop the tables (or the database) and re-run setup:

```bash
psql -U postgres -d lhms -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
npm run db:setup
```

---

## 📂 Project Structure

```
lecture-hall-management/
├── .env.example            # Environment variables template (DATABASE_URL, GEMINI_API_KEY, APP_URL)
├── index.html              # Frontend entry point
├── server.ts               # Express backend server & all API routes (PostgreSQL-backed)
├── db.ts                   # PostgreSQL pool, query helper, embedded schema & seeding
├── db-setup.ts             # Standalone script: create schema + seed (npm run db:setup)
├── schema.sql              # Canonical SQL table definitions
├── package.json            # Scripts and dependencies
├── tsconfig.json           # TypeScript config
├── vite.config.ts          # Vite + Tailwind build rules
└── src/
    ├── main.tsx            # React client bootstrap
    ├── App.tsx             # Router & dashboard portal (fetches /api/state)
    ├── index.css           # Tailwind theme rules
    ├── types.ts            # Shared TypeScript interfaces
    └── components/
        ├── LandingPage.tsx        # Public promotional gateway
        ├── LoginRegister.tsx      # Auth + Course Rep registration (stores credentials)
        ├── LiveOccupancy.tsx      # Real-time occupancy matrix
        ├── WeeklySchedule.tsx     # Schedule grid with collision check
        ├── SmsCenter.tsx          # SMS watchdog timeline
        ├── RecommendationEngine.tsx # Gemini AI search form
        └── AnalyticsDashboard.tsx # SVG analytics charts
```

---

## 🧪 Utility Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server (Vite HMR + Express on port 3000). |
| `npm run build` | Build frontend assets and bundle backend to `dist/`. |
| `npm run start` | Run the production server from `dist/`. |
| `npm run db:setup` | Create tables and seed demo data without starting the server. |
| `npm run lint` | Type-check with `tsc --noEmit`. |
| `npm run clean` | Remove `dist/` and build artifacts. |

---

## 🔧 Troubleshooting

- **`Failed to connect to PostgreSQL`** — check that PostgreSQL is running (`pg_isready` / Services) and that `DATABASE_URL` in `.env` has the correct host, port, user, and password.
- **`role "..." does not exist` / `database "lhms" does not exist`** — complete Step 3 to create the database and user.
- **Port 3000 already in use** — stop the other process, or change `PORT` in `server.ts` (`startServer()`).
- **AI recommendations return a generic answer** — `GEMINI_API_KEY` is missing/invalid; the app automatically uses the local heuristic fallback.
- **No data appears after restart** — that is expected; data is now persisted in PostgreSQL, not memory.

---

## 🛡️ Security Notes

- Passwords are never stored in plaintext — only scrypt hashes + per-user salts.
- The `.env` file (with `DATABASE_URL`) is git-ignored.
- Brute-force protection (attempt counting + temporary lockout) is enforced and persisted server-side.
