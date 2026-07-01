import Shell from "@/components/Shell";
import { prisma } from "@/lib/db/client";
import { notFound } from "next/navigation";
import type { MatchEvent } from "@/types";

export const dynamic = "force-dynamic";

interface StoredLog {
  events: MatchEvent[];
  ratings: Record<string, number>;
  motmPlayerId: string | null;
  scorers: { side: "home" | "away"; playerName: string; minute: number }[];
}

const EVENT_ICON: Record<string, string> = {
  goal: "⚽",
  save: "🧤",
  miss: "✗",
  yellow: "🟨",
  red: "🟥",
  kickoff: "▶",
  halftime: "⏸",
  fulltime: "■",
};

export default async function MatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const fixture = await prisma.fixture.findUnique({
    where: { id },
    include: {
      homeClub: { include: { players: true } },
      awayClub: { include: { players: true } },
    },
  });
  if (!fixture || !fixture.played) notFound();

  const log = fixture.eventLog as unknown as StoredLog | null;
  const playersById = new Map(
    [...fixture.homeClub.players, ...fixture.awayClub.players].map((p) => [p.id, p]),
  );
  const motm = log?.motmPlayerId ? playersById.get(log.motmPlayerId) : null;

  const ratedPlayers = log
    ? Object.entries(log.ratings)
        .map(([pid, rating]) => ({ player: playersById.get(pid), rating }))
        .filter((x) => x.player)
        .sort((a, b) => b.rating - a.rating)
    : [];

  return (
    <Shell
      title={`${fixture.homeClub.name} ${fixture.homeScore} - ${fixture.awayScore} ${fixture.awayClub.name}`}
      subtitle={`Week ${fixture.week}${fixture.isMidweek ? " (midweek)" : ""} · ${
        motm ? `Man of the match: ${motm.name}` : "Match report"
      }`}
    >
      {log?.scorers && log.scorers.length > 0 && (
        <div className="card p-4 mb-6 text-sm">
          {log.scorers.map((s, i) => (
            <span key={i} className="mr-4">
              ⚽ {s.playerName} {s.minute}&apos;
              <span className="text-gray-500">
                {" "}
                ({s.side === "home" ? fixture.homeClub.name : fixture.awayClub.name})
              </span>
            </span>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
            Commentary
          </h2>
          <ol className="space-y-2 max-h-[32rem] overflow-y-auto pr-2">
            {(log?.events ?? []).map((e, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className="font-mono text-gray-500 w-8 shrink-0 text-right">
                    {e.minute}&apos;
                  </span>
                  <span className="w-5 shrink-0">{EVENT_ICON[e.type] ?? "·"}</span>
                  <span className={e.type === "goal" ? "font-semibold" : "text-gray-300"}>
                    {e.text}
                  </span>
                </li>
              ))}
          </ol>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
            Player ratings
          </h2>
          <div className="space-y-1.5 max-h-[32rem] overflow-y-auto pr-2">
            {ratedPlayers.map(({ player, rating }) => (
              <div key={player!.id} className="flex justify-between text-sm">
                <span>
                  {player!.name}
                  <span className="text-gray-500 text-xs ml-2">
                    {player!.clubId === fixture.homeClubId
                      ? fixture.homeClub.name
                      : fixture.awayClub.name}
                  </span>
                  {log?.motmPlayerId === player!.id && (
                    <span className="text-maverick-gold ml-1">★</span>
                  )}
                </span>
                <span
                  className={`font-mono font-bold ${
                    rating >= 7.5
                      ? "text-green-400"
                      : rating < 6
                        ? "text-red-400"
                        : "text-gray-200"
                  }`}
                >
                  {rating.toFixed(1)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Shell>
  );
}
