import Shell from "@/components/Shell";
import { prisma } from "@/lib/db/client";
import { getCareerOrNull } from "@/lib/db/queries";
import { signFreeAgentAction } from "@/app/actions";
import { ageOf, displayOverall } from "@/components/overall";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  unavailable: "That player is no longer available.",
  squadfull: "Your squad is at the 25-player registration cap.",
  wagebudget: "That wage would take you over your wage budget.",
};

export default async function FreeAgentsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; signed?: string }>;
}) {
  const { error, signed } = await searchParams;
  const career = await getCareerOrNull();
  if (!career?.userClubId || !career.userClub) {
    return (
      <Shell title="Free Agents">
        <p className="text-sm text-gray-400">Start a career first.</p>
      </Shell>
    );
  }

  const [pool, squad] = await Promise.all([
    prisma.player.findMany({ where: { clubId: null } }),
    prisma.player.findMany({
      where: { clubId: career.userClubId },
      select: { contractWage: true },
    }),
  ]);
  pool.sort((a, b) => displayOverall(b) - displayOverall(a));

  const wageBill = squad.reduce((s, p) => s + (p.contractWage ?? 0), 0);
  const wageRoom = career.userClub.wageBudget - wageBill;

  return (
    <Shell
      title="Free Agents & Trialists"
      subtitle={`Squad ${squad.length}/25 · wage room £${wageRoom.toLocaleString()}/wk · you need 11+ players to start the season (16+ recommended)`}
    >
      {error && (
        <div className="card border-red-800 bg-red-950/40 p-3 mb-4 text-sm text-red-300">
          {ERRORS[error] ?? "Something went wrong."}
        </div>
      )}
      {signed && (
        <div className="card border-green-800 bg-green-950/40 p-3 mb-4 text-sm text-green-300">
          Signed. Welcome to the Foundry.
        </div>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px]">
          <thead className="border-b border-maverick-line">
            <tr>
              <th className="th">Pos</th>
              <th className="th">Name</th>
              <th className="th">Age</th>
              <th className="th">Ovr</th>
              <th className="th">Nationality</th>
              <th className="th">Wage demand</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {pool.map((p) => {
              const affordable = (p.contractWage ?? 0) <= wageRoom;
              return (
                <tr key={p.id} className="border-b border-maverick-line/50">
                  <td className="td font-mono text-gray-400">
                    {p.position}
                    {p.secondaryPosition ? `/${p.secondaryPosition}` : ""}
                  </td>
                  <td className="td font-medium">{p.name}</td>
                  <td className="td">{ageOf(p.dateOfBirth)}</td>
                  <td className="td font-bold text-maverick-gold">{displayOverall(p)}</td>
                  <td className="td text-gray-400">{p.nationality}</td>
                  <td className="td">£{(p.contractWage ?? 0).toLocaleString()}/wk</td>
                  <td className="td">
                    <form action={signFreeAgentAction}>
                      <input type="hidden" name="playerId" value={p.id} />
                      <button
                        type="submit"
                        className={
                          affordable
                            ? "btn-primary !min-h-[36px] !py-1.5"
                            : "btn-secondary !min-h-[36px] !py-1.5 opacity-40 pointer-events-none"
                        }
                      >
                        Sign
                      </button>
                    </form>
                  </td>
                </tr>
              );
            })}
            {pool.length === 0 && (
              <tr>
                <td className="td text-gray-500" colSpan={7}>
                  The free-agent pool is empty.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}
