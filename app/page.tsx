// Home/Dashboard = the Inbox/News Feed (GDD Sections 6.14, 7).
import Link from "next/link";
import Shell from "@/components/Shell";
import { prisma } from "@/lib/db/client";
import { getCareerOrNull } from "@/lib/db/queries";
import { advanceWeekAction, newCareerAction } from "./actions";
import { TOTAL_WEEKS } from "@/lib/data/fixtures";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const career = await getCareerOrNull();

  if (!career) {
    return (
      <Shell title="Welcome, gaffer" subtitle="No career found yet.">
        <div className="card p-6 max-w-lg">
          <p className="text-sm text-gray-300 mb-4">
            Start a new career: Maverick FC enters the National League as a new
            club with an empty squad, a small budget, and the whole English
            pyramid above it. (This creates ~1,100 players and two full tiers
            of fixtures — takes a few seconds.)
          </p>
          <form action={newCareerAction}>
            <button type="submit" className="btn-primary">
              Start new career
            </button>
          </form>
        </div>
      </Shell>
    );
  }

  const [inbox, squadCount, nextFixtures] = await Promise.all([
    prisma.inboxEntry.findMany({
      where: { careerId: career.id },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.player.count({ where: { clubId: career.userClubId ?? "" } }),
    prisma.fixture.findMany({
      where: {
        tier: { careerId: career.id },
        week: career.currentWeek + 1,
        OR: [
          { homeClubId: career.userClubId ?? "" },
          { awayClubId: career.userClubId ?? "" },
        ],
      },
      include: { homeClub: true, awayClub: true },
      orderBy: { scheduledDate: "asc" },
    }),
  ]);

  const preSeason = career.currentWeek === 0;
  const seasonOver = career.currentWeek >= TOTAL_WEEKS;
  const canAdvance = squadCount >= 11 && !seasonOver;

  return (
    <Shell
      title="Inbox"
      subtitle={`Season ${career.seasonNumber} · ${
        preSeason ? "Pre-season" : seasonOver ? "Season complete" : `Week ${career.currentWeek} of ${TOTAL_WEEKS}`
      } · Squad: ${squadCount}`}
    >
      {error && (
        <div className="card border-red-800 bg-red-950/40 p-4 mb-4 text-sm text-red-300">
          {decodeURIComponent(error)}
        </div>
      )}

      <div className="card p-4 mb-6 flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[200px]">
          {nextFixtures.length > 0 ? (
            nextFixtures.map((f) => (
              <div key={f.id} className="text-sm">
                <span className="text-gray-400">
                  Next{f.isMidweek ? " (midweek)" : ""}:{" "}
                </span>
                <span className="font-semibold">
                  {f.homeClub.name} v {f.awayClub.name}
                </span>
              </div>
            ))
          ) : (
            <span className="text-sm text-gray-400">
              {seasonOver ? "No fixtures remaining." : "No fixture next week."}
            </span>
          )}
          {squadCount < 11 && (
            <div className="text-sm text-amber-400 mt-1">
              You need at least 11 players before the season can start —{" "}
              <Link href="/free-agents" className="underline">
                sign free agents
              </Link>
              .
            </div>
          )}
        </div>
        <form action={advanceWeekAction}>
          <button
            type="submit"
            className={canAdvance ? "btn-primary" : "btn-secondary opacity-50 pointer-events-none"}
          >
            {preSeason ? "Start season → Week 1" : "Advance week"}
          </button>
        </form>
      </div>

      <div className="space-y-2">
        {inbox.length === 0 && (
          <p className="text-sm text-gray-500">Nothing in the inbox yet.</p>
        )}
        {inbox.map((entry) => (
          <Link
            key={entry.id}
            href={entry.linkTo ?? "/"}
            className="card p-4 block hover:border-maverick-gold/50 transition-colors"
          >
            <div className="flex items-start gap-3">
              {entry.needsAction && (
                <span className="mt-1.5 w-2 h-2 rounded-full bg-maverick-gold shrink-0" />
              )}
              <div>
                <div className="font-semibold text-sm">{entry.title}</div>
                {entry.body && (
                  <div className="text-sm text-gray-400 mt-0.5">{entry.body}</div>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-8">
        <form action={newCareerAction}>
          <button
            type="submit"
            className="text-xs text-gray-600 hover:text-gray-400 underline"
          >
            Abandon and start a new career
          </button>
        </form>
      </div>
    </Shell>
  );
}
