import Shell from "@/components/Shell";
import { prisma } from "@/lib/db/client";
import { ageOf, displayOverall } from "@/components/overall";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

const ATTRS: [string, string][] = [
  ["passing", "Passing"],
  ["shooting", "Shooting"],
  ["tackling", "Tackling"],
  ["dribbling", "Dribbling"],
  ["heading", "Heading"],
  ["pace", "Pace"],
  ["stamina", "Stamina"],
  ["strength", "Strength"],
  ["decisions", "Decisions"],
  ["composure", "Composure"],
  ["workRate", "Work rate"],
  ["goalkeeping", "Goalkeeping"],
];

export default async function PlayerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const player = await prisma.player.findUnique({
    where: { id },
    include: { club: true },
  });
  if (!player) notFound();

  const values = player as unknown as Record<string, number>;

  return (
    <Shell
      title={player.name}
      subtitle={`${player.position}${player.secondaryPosition ? ` / ${player.secondaryPosition}` : ""} · ${ageOf(player.dateOfBirth)} yrs · ${player.nationality ?? "—"} · ${player.club?.name ?? "Free agent"}`}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
            Attributes (overall {displayOverall(player)})
          </h2>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2">
            {ATTRS.filter(
              ([key]) => key !== "goalkeeping" || player.position === "GK",
            ).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-2">
                <span className="text-sm text-gray-300">{label}</span>
                <span
                  className={`font-mono font-bold text-sm ${
                    values[key] >= 12
                      ? "text-maverick-gold"
                      : values[key] >= 8
                        ? "text-gray-100"
                        : "text-gray-500"
                  }`}
                >
                  {values[key]}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
            Status
          </h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-400">Fitness</dt>
              <dd>{player.fitness}%</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-400">Morale</dt>
              <dd>{player.morale}/100</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-400">Form (rolling)</dt>
              <dd>{player.form.toFixed(2)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-400">Contract wage</dt>
              <dd>£{(player.contractWage ?? 0).toLocaleString()}/wk</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-400">Contract expires</dt>
              <dd>
                {player.contractExpiry
                  ? player.contractExpiry.toLocaleDateString("en-GB", {
                      month: "short",
                      year: "numeric",
                    })
                  : "—"}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </Shell>
  );
}
