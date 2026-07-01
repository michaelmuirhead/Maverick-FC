import Link from "next/link";
import Shell from "@/components/Shell";
import { prisma } from "@/lib/db/client";
import { getCareerOrNull } from "@/lib/db/queries";
import { ageOf, displayOverall } from "@/components/overall";

export const dynamic = "force-dynamic";

const POS_ORDER = ["GK", "CB", "FB", "DM", "CM", "AM", "W", "ST"];

export default async function SquadPage() {
  const career = await getCareerOrNull();
  if (!career?.userClubId) {
    return (
      <Shell title="Squad">
        <p className="text-sm text-gray-400">Start a career first.</p>
      </Shell>
    );
  }

  const players = await prisma.player.findMany({
    where: { clubId: career.userClubId },
  });
  players.sort(
    (a, b) =>
      POS_ORDER.indexOf(a.position) - POS_ORDER.indexOf(b.position) ||
      displayOverall(b) - displayOverall(a),
  );

  const wageBill = players.reduce((s, p) => s + (p.contractWage ?? 0), 0);

  return (
    <Shell
      title="Squad"
      subtitle={`${players.length}/25 players · wage bill £${wageBill.toLocaleString()}/wk of £${career.userClub?.wageBudget.toLocaleString()}/wk`}
    >
      {players.length === 0 ? (
        <div className="card p-6">
          <p className="text-sm text-gray-300">
            The squad is empty — Maverick FC starts from nothing.{" "}
            <Link href="/free-agents" className="text-maverick-gold underline">
              Sign free agents
            </Link>{" "}
            to field a matchday XI.
          </p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-maverick-line">
              <tr>
                <th className="th">Pos</th>
                <th className="th">Name</th>
                <th className="th">Age</th>
                <th className="th">Ovr</th>
                <th className="th">Fit</th>
                <th className="th">Morale</th>
                <th className="th">Form</th>
                <th className="th">Wage</th>
              </tr>
            </thead>
            <tbody>
              {players.map((p) => (
                <tr
                  key={p.id}
                  className="border-b border-maverick-line/50 hover:bg-maverick-dark/50"
                >
                  <td className="td font-mono text-gray-400">
                    {p.position}
                    {p.secondaryPosition ? `/${p.secondaryPosition}` : ""}
                  </td>
                  <td className="td">
                    <Link
                      href={`/squad/${p.id}`}
                      className="font-medium hover:text-maverick-gold"
                    >
                      {p.name}
                    </Link>
                  </td>
                  <td className="td">{ageOf(p.dateOfBirth)}</td>
                  <td className="td font-bold text-maverick-gold">
                    {displayOverall(p)}
                  </td>
                  <td className="td">{p.fitness}%</td>
                  <td className="td">{p.morale}</td>
                  <td className="td">
                    {p.form > 0.3 ? "▲" : p.form < -0.3 ? "▼" : "—"}
                  </td>
                  <td className="td text-gray-400">
                    £{(p.contractWage ?? 0).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Shell>
  );
}
