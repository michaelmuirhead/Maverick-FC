# Maverick FC

A browser-based football club management sim. Maverick FC starts from nothing
in the National League and has to climb the entire English pyramid to the
Premier League.

**This repo must stay private** — it reproduces real club and player
identities (see GDD Section 3). Keep the Vercel deployment unlisted and
passcode-gated (already enforced by `middleware.ts`).

## Status: milestones 1–2 of the GDD build order

Working now:

- Two-tier world (National League + League Two), 47 real clubs + Maverick FC,
  ~1,100 generated players, full double round-robin fixtures with midweek
  congestion weeks
- Career start per GDD 6.1a: empty squad, free-agent/trialist pool, minimum-XI
  guardrail before Week 1
- Tactics (8 formations, mentality, instructions, XI picker with auto-pick
  fallback), weekly training focus with attribute development
- Text match sim for every fixture in both tiers (event log, commentary,
  ratings, MOTM), driven by the TUNING_VALUES position-weight formulas
- League tables with promotion/playoff/relegation zones, fixtures/results,
  match reports, inbox/news feed dashboard, basic weekly finances
- Passcode auth gating the whole site, cloud save in Postgres, PWA manifest

Not yet (per the GDD's Section 10 build order):

- M3: promotion/relegation resolution + off-season
- M4: transfers between clubs, contract renewals/transfer requests, fuller finances
- M5: staff hires + the detailed injury system
- M6: 2D match visualization + live substitutions (SSE)
- M7–10: tiers 1–3, aging/retirement/regens, art pass, polish

Placeholder crest/kit colors are in `lib/data/clubs.ts`; the real asset pass
is deliberately decoupled (GDD 6.12).

## Player data honesty note

Players are **AI-approximated placeholders** (GDD 6.5): plausible generated
names with tier-calibrated attributes, deterministic per club. Real-name
squads would be a hand-correction pass later — the generation seed lives in
`lib/data/generate.ts`.

## Stack

Next.js (App Router) + TypeScript + Tailwind, Prisma + Postgres (Neon via
Vercel), deployed GitHub → Vercel. The sim engine (`lib/sim`) is pure
TypeScript with no framework imports, per GDD Section 9.

## Local dev

```bash
npm install
cp .env.example .env   # fill in DATABASE_URL, PASSCODE, AUTH_SECRET
npx prisma migrate dev --name init
npm run dev
```

Then open http://localhost:3000, enter your passcode, and click **Start new
career**. (You can also seed from the CLI: `npm run db:seed`.)

See `SETUP.md` for the full GitHub + Vercel + Neon walkthrough.
