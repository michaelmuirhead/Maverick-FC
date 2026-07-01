import Link from "next/link";
import Shell from "@/components/Shell";
import { prisma } from "@/lib/db/client";
import { getCareerOrNull } from "@/lib/db/queries";
import { advanceWeekAction } from "@/app/actions";
import { TOTAL_WEEKS } from "@/lib/data/fixtures";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function FixturesPage() {
  const career = await getCareerOrNull();
  if (!career?.userClubId) {
    return (
      <Shell title="Fixtures & Results">
        <p className="text-sm text-gray-400">Start a career first.</p>
      </Shell>
    );
  }

  const fixtures = await prisma.fixture.findMany({
    where: {
      OR: [{ homeClubId: career.userClubId }, { awayClubId: career.userClubId }],
    },
    include: { homeClub: true, awayClub: true },
    orderBy: [{ week: "asc" }, { scheduledDate: "asc" }],
  });

  const seasonOver = career.currentWeek >= TOTAL_WEEKS;

  return (
    <Shell
      title="Fixtures & Results"
      subtitle={`Maverick FC · National League · ${fixtures.filter((f) => f.played).length}/${fixtures.length} played`}
    >
      {!seasonOver && (
        <form action={advanceWeekAction} className="mb-6">
          <button type="submit" className="btn-primary">
            {career.currentWeek === 0 ? "Start season → Week 1" : `Advance to week ${career.currentWeek + 1}`}
          </button>
        </form>
      )}

      <div className="space-y-2">
        {fixtures.map((f) => {
          const isHome = f.homeClubId === career.userClubId;
          const us = isHome ? f.homeScore : f.awayScore;
          const them = isHome ? f.awayScore : f.homeScore;
          const outcome =
            !f.played || us === null || them === null
              ? null
              : us > them
                ? "W"
                : us < them
                  ? "L"
                  : "D";
          const row = (
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-500 w-14 shrink-0 font-mono">
                Wk {f.week}
                {f.isMidweek ? "·mid" : ""}
              </span>
              <span
                className={`w-6 text-center text-xs font-bold rounded ${
                  outcome === "W"
                    ? "bg-green-800 text-green-200"
                    : outcome === "L"
                      ? "bg-red-900 text-red-200"
                      : outcome === "D"
                        ? "bg-gray-700 text-gray-200"
                        : "text-gray-600"
                }`}
              >
                {outcome ?? "–"}
              </span>
              <span className="flex-1 text-sm">
                <span className={isHome ? "font-semibold" : ""}>{f.homeClub.name}</span>
                <span className="text-gray-500 mx-2">
                  {f.played ? `${f.homeScore} - ${f.awayScore}` : "v"}
                </span>
                <span className={!isHome ? "font-semibold" : ""}>{f.awayClub.name}</span>
              </span>
            </div>
          );
          return f.played ? (
            <Link
              key={f.id}
              href={`/match/${f.id}`}
              className="card p-3 block hover:border-maverick-gold/50 transition-colors"
            >
              {row}
            </Link>
          ) : (
            <div key={f.id} className="card p-3 opacity-80">
              {row}
            </div>
          );
        })}
      </div>
    </Shell>
  );
}
