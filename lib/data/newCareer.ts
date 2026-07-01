// Creates a complete new career: tiers, clubs, squads, free agents, fixtures.
// Used by both the in-app "New Career" action and prisma/seed.ts.

import type { PrismaClient } from "@prisma/client";
import { TIERS } from "./tiers";
import {
  LEAGUE_TWO_CLUBS,
  MAVERICK_FC,
  NATIONAL_LEAGUE_CLUBS,
  type ClubDef,
} from "./clubs";
import { generateFreeAgents, generateSquad } from "./generate";
import { generateFixtures } from "./fixtures";
import { hashString, mulberry32, randInt } from "./rng";

// In-game season start: Saturday 8 August 2026 (frozen 2025/26 snapshot,
// career begins the following pre-season — GDD Section 6.5).
export const SEASON_START = new Date("2026-08-08T15:00:00Z");
// Pre-season squad-build window starts four weeks earlier (Section 6.1a).
export const CAREER_START = new Date("2026-07-11T09:00:00Z");

function clubBudgets(tierLevel: number, baseStrength: number, rng: () => number) {
  if (tierLevel === 5) {
    return {
      transferBudget: 25_000 + (baseStrength + 2) * 15_000 + randInt(rng, 0, 10_000),
      wageBudget: 9_000 + (baseStrength + 2) * 2_200 + randInt(rng, 0, 1_500),
      reputation: 3 + Math.max(0, baseStrength),
    };
  }
  return {
    transferBudget: 150_000 + (baseStrength + 2) * 90_000 + randInt(rng, 0, 50_000),
    wageBudget: 28_000 + (baseStrength + 2) * 6_000 + randInt(rng, 0, 4_000),
    reputation: 6 + Math.max(0, baseStrength),
  };
}

export async function createNewCareer(prisma: PrismaClient, userId: string) {
  // 1. Career shell (userClubId set once Maverick FC exists)
  const career = await prisma.career.create({
    data: {
      userId,
      currentDate: CAREER_START,
      currentWeek: 0,
      seasonNumber: 1,
    },
  });

  // 2. Tiers
  const tierRows = await Promise.all(
    TIERS.map((t) =>
      prisma.tier.create({
        data: {
          careerId: career.id,
          name: t.name,
          level: t.level,
          autoPromotionSpots: t.autoPromotionSpots,
          playoffSpots: t.playoffSpots,
          relegationSpots: t.relegationSpots,
        },
      }),
    ),
  );
  const nlTier = tierRows.find((t) => t.level === 5)!;
  const l2Tier = tierRows.find((t) => t.level === 4)!;

  // 3. Clubs + squads
  async function createClubs(defs: ClubDef[], tierId: string, tierLevel: number) {
    const ids: string[] = [];
    for (const def of defs) {
      const rng = mulberry32(hashString(`${def.name}::budget`));
      const budgets = clubBudgets(tierLevel, def.baseStrength, rng);
      const club = await prisma.club.create({
        data: {
          tierId,
          name: def.name,
          city: def.city,
          isRealClub: true,
          stadiumName: def.stadiumName,
          stadiumCap: def.stadiumCap,
          kitHomeColors: { primary: def.primary, secondary: def.secondary },
          kitAwayColors: { primary: def.secondary, secondary: def.primary },
          ...budgets,
        },
      });
      ids.push(club.id);

      const squad = generateSquad(def.name, tierLevel, def.baseStrength, SEASON_START);
      await prisma.player.createMany({
        data: squad.map((p) => ({ ...p, clubId: club.id, isRealPlayer: true })),
      });
    }
    return ids;
  }

  const l2ClubIds = await createClubs(LEAGUE_TWO_CLUBS, l2Tier.id, 4);
  const nlRealClubIds = await createClubs(NATIONAL_LEAGUE_CLUBS, nlTier.id, 5);

  // 4. Maverick FC — empty squad, modest budget (GDD Section 6.1a)
  const maverick = await prisma.club.create({
    data: {
      tierId: nlTier.id,
      name: MAVERICK_FC.name,
      city: MAVERICK_FC.city,
      isRealClub: false,
      stadiumName: MAVERICK_FC.stadiumName,
      stadiumCap: MAVERICK_FC.stadiumCap,
      kitHomeColors: { primary: MAVERICK_FC.primary, secondary: MAVERICK_FC.secondary },
      kitAwayColors: { primary: "#ffffff", secondary: MAVERICK_FC.primary },
      reputation: 1,
      transferBudget: 20_000,
      wageBudget: 6_500,
    },
  });
  const nlClubIds = [...nlRealClubIds, maverick.id];

  await prisma.career.update({
    data: { userClubId: maverick.id },
    where: { id: career.id },
  });

  // 5. Free-agent / trialist pool (clubId null)
  const pool = generateFreeAgents(SEASON_START);
  await prisma.player.createMany({
    data: pool.map((p) => ({ ...p, clubId: null, isRealPlayer: false })),
  });

  // 6. Fixtures — full double round-robin per tier
  async function createFixtures(clubIds: string[], tierId: string) {
    const sched = generateFixtures(clubIds.length, SEASON_START);
    await prisma.fixture.createMany({
      data: sched.map((f) => ({
        tierId,
        homeClubId: clubIds[f.homeIdx],
        awayClubId: clubIds[f.awayIdx],
        round: f.round,
        week: f.week,
        scheduledDate: f.date,
        isMidweek: f.isMidweek,
      })),
    });
  }
  await createFixtures(nlClubIds, nlTier.id);
  await createFixtures(l2ClubIds, l2Tier.id);

  // 7. Welcome inbox entries (Section 6.14)
  await prisma.inboxEntry.createMany({
    data: [
      {
        careerId: career.id,
        type: "season_summary",
        title: "Welcome to Maverick FC",
        body:
          "The club has been accepted into the National League as a new entrant. " +
          "You have an empty squad, a small budget, and five tiers between you and the Premier League. " +
          "Sign free agents to field a matchday squad before Week 1.",
        linkTo: "/free-agents",
        needsAction: true,
      },
      {
        careerId: career.id,
        type: "board",
        title: "Pre-season objectives",
        body:
          "Assemble a legal matchday squad (11 starters minimum, 16+ recommended), " +
          "set your tactics, and pick a weekly training focus. The season kicks off on 8 August 2026.",
        linkTo: "/tactics",
        needsAction: false,
      },
    ],
  });

  return career.id;
}
