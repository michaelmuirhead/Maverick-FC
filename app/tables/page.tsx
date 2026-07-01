import Link from "next/link";
import Shell from "@/components/Shell";
import { prisma } from "@/lib/db/client";
import { getCareerOrNull } from "@/lib/db/queries";
import { computeTable } from "@/lib/sim/table";

export const dynamic = "force-dynamic";

export default async function TablesPage({
  searchParams,
}: {
  searchParams: Promise<{ tier?: string }>;
}) {
  const { tier: tierParam } = await searchParams;
  const career = await getCareerOrNull();
  if (!career) {
    return (
      <Shell title="League Tables">
        <p className="text-sm text-gray-400">Start a career first.</p>
      </Shell>
    );
  }

  const tiers = await prisma.tier.findMany({
    where: { careerId: career.id },
    include: { clubs: true, fixtures: true },
    orderBy: { level: "desc" }, // user's tier (5) first
  });

  const activeLevel = tierParam ? Number(tierParam) : 5;
  const tier = tiers.find((t) => t.level === activeLevel) ?? tiers[0];
  const clubs = tier.clubs as { id: string; name: string }[];
  const clubName = new Map(clubs.map((c) => [c.id, c.name]));
  const table = computeTable(
    clubs.map((c) => c.id),
    tier.fixtures,
  );

  // Promotion/relegation zone highlighting (Section 6.8)
  const promoCut = tier.autoPromotionSpots;
  const playoffCut = promoCut + tier.playoffSpots;
  const relCut = table.length - tier.relegationSpots;

  return (
    <Shell title="League Tables" subtitle="Two tiers live — the other three arrive with milestone 7.">
      <div className="flex gap-2 mb-4 overflow-x-auto">
        {tiers.map((t) => (
          <Link
            key={t.id}
            href={`/tables?tier=${t.level}`}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap min-h-[44px] flex items-center ${
              t.level === tier.level
                ? "bg-maverick-gold text-black"
                : "bg-maverick-card text-gray-300"
            }`}
          >
            {t.name}
          </Link>
        ))}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[560px]">
          <thead className="border-b border-maverick-line">
            <tr>
              <th className="th">#</th>
              <th className="th">Club</th>
              <th className="th">P</th>
              <th className="th">W</th>
              <th className="th">D</th>
              <th className="th">L</th>
              <th className="th">GF</th>
              <th className="th">GA</th>
              <th className="th">GD</th>
              <th className="th">Pts</th>
            </tr>
          </thead>
          <tbody>
            {table.map((row, i) => {
              const isUser = row.clubId === career.userClubId;
              const zone =
                i < promoCut
                  ? "border-l-2 border-l-green-500"
                  : i < playoffCut
                    ? "border-l-2 border-l-sky-500"
                    : tier.relegationSpots > 0 && i >= relCut
                      ? "border-l-2 border-l-red-600"
                      : "";
              return (
                <tr
                  key={row.clubId}
                  className={`border-b border-maverick-line/50 ${zone} ${
                    isUser ? "bg-maverick-gold/10" : ""
                  }`}
                >
                  <td className="td text-gray-400">{i + 1}</td>
                  <td className={`td ${isUser ? "font-bold text-maverick-gold" : "font-medium"}`}>
                    {clubName.get(row.clubId)}
                  </td>
                  <td className="td">{row.played}</td>
                  <td className="td">{row.won}</td>
                  <td className="td">{row.drawn}</td>
                  <td className="td">{row.lost}</td>
                  <td className="td">{row.goalsFor}</td>
                  <td className="td">{row.goalsAgainst}</td>
                  <td className="td">{row.goalDifference}</td>
                  <td className="td font-bold">{row.points}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-500 mt-3">
        <span className="text-green-500">■</span> automatic promotion ·{" "}
        <span className="text-sky-500">■</span> playoffs ·{" "}
        <span className="text-red-600">■</span> relegation
      </p>
    </Shell>
  );
}
