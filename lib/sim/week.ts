// Weekly cycle orchestrator (GDD Section 4): training -> fixtures -> squad
// status updates -> inbox. This is the batch path that resolves every fixture
// in both tiers for the coming week.

import { Prisma, type PrismaClient, type Player, type Career } from "@prisma/client";
import type { LineupSlot, Mentality, PositionGroup, SimPlayer } from "@/types";
import { hashString, mulberry32 } from "@/lib/data/rng";
import { TOTAL_WEEKS } from "@/lib/data/fixtures";
import { simulateMatch, type SimTeam } from "./engine";
import { pickBestXI } from "./strength";

function toSimPlayer(p: Player): SimPlayer {
  return {
    id: p.id,
    name: p.name,
    position: p.position,
    secondaryPosition: p.secondaryPosition,
    morale: p.morale,
    fitness: p.fitness,
    form: p.form,
    passing: p.passing,
    shooting: p.shooting,
    tackling: p.tackling,
    dribbling: p.dribbling,
    heading: p.heading,
    pace: p.pace,
    stamina: p.stamina,
    strength: p.strength,
    decisions: p.decisions,
    composure: p.composure,
    workRate: p.workRate,
    goalkeeping: p.goalkeeping,
  };
}

const TRAINING_GROUPS: Record<string, string[]> = {
  Fitness: ["stamina", "strength", "pace"],
  Attacking: ["shooting", "dribbling", "passing"],
  Defending: ["tackling", "heading", "decisions"],
  SetPieces: ["heading", "composure", "passing"],
};

export interface AdvanceResult {
  week: number;
  userFixtureId: string | null;
  seasonComplete: boolean;
  error?: string;
}

export async function advanceWeek(
  prisma: PrismaClient,
  career: Career,
): Promise<AdvanceResult> {
  const week = career.currentWeek + 1;

  if (career.currentWeek >= TOTAL_WEEKS) {
    return {
      week: career.currentWeek,
      userFixtureId: null,
      seasonComplete: true,
      error: "The season is complete. Off-season handling arrives with milestone 3.",
    };
  }

  // --- Load the world -----------------------------------------------------
  const tiers = await prisma.tier.findMany({
    where: { careerId: career.id },
    include: { clubs: { include: { players: true } } },
  });
  type ClubWorld = import("@prisma/client").Club & { players: Player[] };
  const clubsById = new Map<string, ClubWorld>(
    tiers.flatMap((t) => t.clubs as ClubWorld[]).map((c) => [c.id, c]),
  );

  const userClub = career.userClubId ? clubsById.get(career.userClubId) : null;
  if (!userClub) {
    return { week, userFixtureId: null, seasonComplete: false, error: "No user club found." };
  }

  // Guardrail (GDD 6.1a): can't start the week without a legal XI.
  if (userClub.players.length < 11) {
    return {
      week,
      userFixtureId: null,
      seasonComplete: false,
      error: `You need at least 11 players to start the week - you have ${userClub.players.length}. Sign free agents first.`,
    };
  }

  const fixtures = await prisma.fixture.findMany({
    where: { tier: { careerId: career.id }, week, played: false },
  });

  // --- 1. Training (Section 6.7) - user club focus, small weekly effects ---
  const rng = mulberry32(hashString(`${career.id}::week${week}`));
  const focusAttrs = TRAINING_GROUPS[career.trainingFocus] ?? TRAINING_GROUPS.Fitness;
  const trainingUpdates: { id: string; attr: string }[] = [];
  for (const p of userClub.players) {
    const age = Math.floor(
      (Date.now() - p.dateOfBirth.getTime()) / (365.25 * 24 * 3600 * 1000),
    );
    const bestAttr = Math.max(p.passing, p.shooting, p.tackling, p.pace, p.goalkeeping);
    if (age <= 27 && p.potential > bestAttr && rng() < 0.07) {
      const attr = focusAttrs[Math.floor(rng() * focusAttrs.length)];
      if ((p as unknown as Record<string, number>)[attr] < 20) {
        trainingUpdates.push({ id: p.id, attr });
      }
    }
  }

  // --- 2. Simulate all fixtures for the week -------------------------------
  let userFixtureId: string | null = null;
  const playedDeltas = new Map<
    string,
    { fatigue: number; rating: number; moraleDelta: number }
  >();
  const fixtureWrites: Prisma.PrismaPromise<unknown>[] = [];
  const inboxWrites: {
    type: string;
    title: string;
    body: string;
    linkTo: string;
    needsAction: boolean;
  }[] = [];

  const userLineup = (career.lineup as unknown as LineupSlot[] | null) ?? null;

  for (const fixture of fixtures) {
    const homeClub = clubsById.get(fixture.homeClubId)!;
    const awayClub = clubsById.get(fixture.awayClubId)!;

    const buildTeam = (club: typeof homeClub): SimTeam => {
      const squad = club.players.map(toSimPlayer);
      const isUser = club.id === userClub.id;
      let xi: { player: SimPlayer; pos: PositionGroup }[] | null = null;

      if (isUser && userLineup && userLineup.length === 11) {
        const byId = new Map(squad.map((p) => [p.id, p]));
        const chosen = userLineup
          .map((slot) => {
            const player = byId.get(slot.playerId);
            return player ? { player, pos: slot.pos } : null;
          })
          .filter((x): x is { player: SimPlayer; pos: PositionGroup } => x !== null);
        if (chosen.length === 11) xi = chosen;
      }
      if (!xi) {
        // AI clubs (and the user's auto-pick fallback) use a best-XI pick.
        xi = pickBestXI(squad, isUser ? career.formation : "4-4-2");
      }
      return {
        name: club.name,
        xi,
        mentality: (isUser ? career.mentality : "Balanced") as Mentality,
      };
    };

    const home = buildTeam(homeClub);
    const away = buildTeam(awayClub);
    const matchRng = mulberry32(hashString(`${fixture.id}::sim`));
    const result = simulateMatch(home, away, matchRng);

    fixtureWrites.push(
      prisma.fixture.update({
        where: { id: fixture.id },
        data: {
          played: true,
          homeScore: result.homeScore,
          awayScore: result.awayScore,
          eventLog: {
            events: result.events,
            ratings: result.ratings,
            motmPlayerId: result.motmPlayerId,
            scorers: result.scorers,
          } as unknown as Prisma.InputJsonValue,
        },
      }),
    );

    // Per-player post-match deltas (fitness, form, morale)
    const homeWon = result.homeScore > result.awayScore;
    const awayWon = result.awayScore > result.homeScore;
    const applySide = (team: SimTeam, won: boolean, drew: boolean) => {
      for (const s of team.xi) {
        const rating = result.ratings[s.player.id] ?? 6.0;
        const fatigue = Math.round(26 - s.player.stamina * 0.6); // ~14-25
        const moraleDelta = won ? 8 : drew ? 1 : -7;
        playedDeltas.set(s.player.id, { fatigue, rating, moraleDelta });
      }
    };
    applySide(home, homeWon, !homeWon && !awayWon);
    applySide(away, awayWon, !homeWon && !awayWon);

    if (homeClub.id === userClub.id || awayClub.id === userClub.id) {
      userFixtureId = fixture.id;
      const isHome = homeClub.id === userClub.id;
      const us = isHome ? result.homeScore : result.awayScore;
      const them = isHome ? result.awayScore : result.homeScore;
      const opponent = isHome ? awayClub.name : homeClub.name;
      const outcome = us > them ? "win" : us < them ? "defeat" : "draw";
      inboxWrites.push({
        type: "match_report",
        title: `Match report: ${homeClub.name} ${result.homeScore}-${result.awayScore} ${awayClub.name}`,
        body: `A ${outcome} ${isHome ? "at home to" : "away at"} ${opponent} in week ${week}${fixture.isMidweek ? " (midweek)" : ""}.`,
        linkTo: `/match/${fixture.id}`,
        needsAction: false,
      });
    }
  }

  // --- 3. Persist ----------------------------------------------------------
  await prisma.$transaction(fixtureWrites);

  // Weekly fitness recovery for every contracted player in this career.
  await prisma.$executeRaw`
    UPDATE "Player" SET "fitness" = LEAST(100, "fitness" + 16)
    WHERE "clubId" IN (
      SELECT c."id" FROM "Club" c
      JOIN "Tier" t ON c."tierId" = t."id"
      WHERE t."careerId" = ${career.id}
    )`;

  // Players who played: fatigue (net of recovery), rolling form, morale.
  // One raw VALUES update per chunk - ~500 players per matchweek across both
  // tiers, far too many for row-by-row updates in a serverless window.
  const deltaEntries = [...playedDeltas.entries()];
  for (let i = 0; i < deltaEntries.length; i += 250) {
    const chunk = deltaEntries.slice(i, i + 250);
    const values = chunk
      .map(([id, d]) => {
        const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "");
        return `('${safeId}', ${d.fatigue}, ${d.rating}, ${d.moraleDelta})`;
      })
      .join(", ");
    await prisma.$executeRawUnsafe(`
      UPDATE "Player" AS p SET
        "fitness" = GREATEST(20, LEAST(100, p."fitness" - v.fatigue)),
        "form"    = p."form" * 0.65 + (v.rating - 6.5) * 0.35,
        "morale"  = GREATEST(5, LEAST(100, p."morale" + v.morale_delta))
      FROM (VALUES ${values}) AS v(id, fatigue, rating, morale_delta)
      WHERE p."id" = v.id`);
  }

  // Training attribute bumps (user club only, handful of rows)
  if (trainingUpdates.length > 0) {
    await prisma.$transaction(
      trainingUpdates.map((u) =>
        prisma.player.update({
          where: { id: u.id },
          data: { [u.attr]: { increment: 1 } },
        }),
      ),
    );
  }

  // Simple weekly finances for the user club (fuller model is milestone 4)
  const wageBill = userClub.players.reduce(
    (s: number, p: Player) => s + (p.contractWage ?? 0),
    0,
  );
  const userHomeFixture = fixtures.find((f) => f.homeClubId === userClub.id);
  const financeRows: Prisma.FinanceEntryCreateManyInput[] = [
    {
      careerId: career.id,
      clubId: userClub.id,
      type: "wages",
      amount: -wageBill,
      weekOf: career.currentDate,
    },
  ];
  if (userHomeFixture) {
    const attendance = Math.round(
      userClub.stadiumCap * Math.min(1, 0.35 + userClub.reputation * 0.03),
    );
    financeRows.push({
      careerId: career.id,
      clubId: userClub.id,
      type: "ticket_income",
      amount: attendance * 14,
      weekOf: career.currentDate,
    });
  }
  await prisma.financeEntry.createMany({ data: financeRows });

  // Advance the calendar
  const seasonComplete = week >= TOTAL_WEEKS;
  await prisma.career.update({
    where: { id: career.id },
    data: {
      currentWeek: week,
      currentDate: new Date(
        new Date("2026-08-08T15:00:00Z").getTime() + week * 7 * 86400000,
      ),
    },
  });

  if (seasonComplete) {
    inboxWrites.push({
      type: "season_summary",
      title: `Season ${career.seasonNumber} complete`,
      body:
        "All fixtures have been played. Promotion/relegation resolution and the off-season " +
        "arrive with milestone 3 - check the final tables to see how the climb went.",
      linkTo: "/tables",
      needsAction: false,
    });
  }
  if (inboxWrites.length > 0) {
    await prisma.inboxEntry.createMany({
      data: inboxWrites.map((e) => ({ ...e, careerId: career.id })),
    });
  }

  return { week, userFixtureId, seasonComplete };
}
