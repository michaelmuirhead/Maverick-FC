# Maverick FC — GitHub + Vercel + Neon setup

Follows REPO_CHECKLIST.md. ~15 minutes end to end.

## 1. GitHub (private repo)

1. Create a new repository at github.com/new — name it `maverick-fc`,
   visibility **Private** (GDD Section 3 — set at creation, not later).
2. From this folder:

   ```bash
   git init
   git add .
   git commit -m "Maverick FC: milestones 1-2 (two-tier core loop)"
   git branch -M main
   git remote add origin git@github.com:YOUR_USERNAME/maverick-fc.git
   git push -u origin main
   ```

## 2. Vercel project

1. vercel.com → Add New → Project → import `maverick-fc` from GitHub.
2. Framework preset: Next.js (auto-detected). Don't deploy yet — add the
   database and env vars first (steps 3–4), then deploy.
3. Don't publicize the deployment URL (Section 3). The passcode middleware
   gates every route anyway.

## 3. Neon Postgres (via Vercel)

1. In your Vercel project → **Storage** tab → Create Database → **Neon**
   (Postgres). Accept defaults; Vercel injects the connection env vars
   automatically.
2. Note: Prisma should use the **pooled** connection string. In the project's
   Settings → Environment Variables, confirm `DATABASE_URL` exists (Neon's
   integration usually sets it; if it only set `POSTGRES_PRISMA_URL`, add
   `DATABASE_URL` with the same value).

## 4. Environment variables (Vercel → Settings → Environment Variables)

| Name | Value |
|---|---|
| `DATABASE_URL` | (from the Neon integration — pooled string) |
| `PASSCODE` | your site passcode |
| `AUTH_SECRET` | output of `openssl rand -hex 32` |
| `SEED_EMAIL` | your email (optional, identifies the save's user row) |

## 5. Create the schema

From your machine (with `.env` pointing at the Neon `DATABASE_URL` — copy it
from Vercel → Storage → your database → `.env.local` tab):

```bash
npm install
npx prisma migrate dev --name init
```

This creates all tables. (Alternative without migration history:
`npx prisma db push`.)

## 6. Deploy + first-run checkpoint

1. Vercel → Deployments → Deploy (or push any commit to `main`).
2. Open the deployment URL: you should hit the passcode screen
   (this validates GitHub → Vercel → auth end to end, per the checklist's
   "first deploy checkpoint").
3. Enter your passcode → click **Start new career** (takes a few seconds —
   it creates ~1,100 players and ~1,100 fixtures).
4. Sign 11+ free agents, set tactics, and advance to Week 1.

## 7. iPad

Open the URL in Safari → Share → **Add to Home Screen**. The PWA manifest
gives you a standalone fullscreen app. Vercel preview deployments (one per
PR) double as iPad test builds, per GDD Section 9.

## Troubleshooting

- **"Refusing to seed" when running `npm run db:seed`** — a career already
  exists; the guard is intentional (SEED_PLAN.md idempotency). Use
  `npm run db:seed -- --fresh` only if you want to wipe the save.
- **Advance-week times out** — the weekly batch sims 24 matches and updates
  ~500 players. `maxDuration = 60` is set on the relevant routes; on the
  Vercel Hobby plan make sure Fluid Compute is enabled (default for new
  projects).
- **Prisma "too many connections"** — make sure `DATABASE_URL` is Neon's
  *pooled* connection string, not the direct one.
