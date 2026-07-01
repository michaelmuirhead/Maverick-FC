// Double round-robin fixture scheduler (SEED_PLAN.md step 5, GDD 6.8).
// 24 clubs -> 46 rounds. Rounds are compressed into 40 in-season weeks:
// six weeks carry a second, midweek round (fixture congestion, Section 6.8).

export interface ScheduledFixture {
  homeIdx: number;
  awayIdx: number;
  round: number; // 1..46
  week: number; // 1..40
  isMidweek: boolean;
  date: Date;
}

// Weeks that carry a weekend round AND the following round midweek.
const CONGESTED_WEEKS = new Set([5, 12, 19, 26, 33, 39]);

/** Map 46 rounds onto 40 weeks. Returns per-round { week, isMidweek }. */
export function roundCalendar(totalRounds: number): { week: number; isMidweek: boolean }[] {
  const calendar: { week: number; isMidweek: boolean }[] = [];
  let week = 1;
  let r = 0;
  while (r < totalRounds) {
    calendar.push({ week, isMidweek: false });
    r++;
    if (CONGESTED_WEEKS.has(week) && r < totalRounds) {
      calendar.push({ week, isMidweek: true });
      r++;
    }
    week++;
  }
  return calendar;
}

/** Circle-method round robin for an even number of teams. */
function singleRoundRobin(n: number): [number, number][][] {
  const rounds: [number, number][][] = [];
  const teams = Array.from({ length: n }, (_, i) => i);
  for (let r = 0; r < n - 1; r++) {
    const pairs: [number, number][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = teams[i];
      const b = teams[n - 1 - i];
      // Alternate home/away by round for fairness
      pairs.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(pairs);
    // rotate all but the first
    teams.splice(1, 0, teams.pop()!);
  }
  return rounds;
}

export function generateFixtures(
  clubCount: number,
  seasonStart: Date,
): ScheduledFixture[] {
  const firstHalf = singleRoundRobin(clubCount);
  const secondHalf = firstHalf.map((round) =>
    round.map(([h, a]) => [a, h] as [number, number]),
  );
  const allRounds = [...firstHalf, ...secondHalf];
  const calendar = roundCalendar(allRounds.length);

  const fixtures: ScheduledFixture[] = [];
  allRounds.forEach((pairs, roundIdx) => {
    const { week, isMidweek } = calendar[roundIdx];
    const date = new Date(seasonStart);
    date.setDate(date.getDate() + (week - 1) * 7 + (isMidweek ? 3 : 0));
    for (const [homeIdx, awayIdx] of pairs) {
      fixtures.push({
        homeIdx,
        awayIdx,
        round: roundIdx + 1,
        week,
        isMidweek,
        date,
      });
    }
  });
  return fixtures;
}

export const TOTAL_WEEKS = 40;
