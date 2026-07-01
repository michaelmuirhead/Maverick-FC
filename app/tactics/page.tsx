import Shell from "@/components/Shell";
import { prisma } from "@/lib/db/client";
import { getCareerOrNull } from "@/lib/db/queries";
import { setTacticsAction } from "@/app/actions";
import { FORMATIONS } from "@/lib/sim/strength";
import { displayOverall } from "@/components/overall";
import type { LineupSlot } from "@/types";

export const dynamic = "force-dynamic";

export default async function TacticsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const { saved } = await searchParams;
  const career = await getCareerOrNull();
  if (!career?.userClubId) {
    return (
      <Shell title="Tactics">
        <p className="text-sm text-gray-400">Start a career first.</p>
      </Shell>
    );
  }

  const players = await prisma.player.findMany({
    where: { clubId: career.userClubId },
  });
  players.sort((a, b) => displayOverall(b) - displayOverall(a));

  const slots = FORMATIONS[career.formation] ?? FORMATIONS["4-4-2"];
  const lineup = (career.lineup as unknown as LineupSlot[] | null) ?? [];
  const selectedFor = (i: number) =>
    lineup.find((s) => s.slot === i)?.playerId ?? "";
  const instructions =
    (career.instructions as { tempo?: string; pressing?: string; width?: string } | null) ?? {};

  return (
    <Shell
      title="Tactics"
      subtitle="Formation, mentality, instructions, and your starting XI. Leave slots empty to auto-pick the best available XI."
    >
      {saved === "1" && (
        <div className="card border-green-800 bg-green-950/40 p-3 mb-4 text-sm text-green-300">
          Tactics saved.
        </div>
      )}
      {saved === "partial" && (
        <div className="card border-amber-800 bg-amber-950/40 p-3 mb-4 text-sm text-amber-300">
          Settings saved. The lineup was incomplete or had duplicates, so match-day
          auto-pick will choose your XI.
        </div>
      )}

      <form action={setTacticsAction} className="space-y-6">
        <div className="card p-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="block">
            <span className="text-xs text-gray-400 uppercase tracking-wider">Formation</span>
            <select name="formation" defaultValue={career.formation} className="input mt-1">
              {Object.keys(FORMATIONS).map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
            <span className="text-[11px] text-gray-500">
              Changing formation? Save first — slots below follow the saved formation.
            </span>
          </label>
          <label className="block">
            <span className="text-xs text-gray-400 uppercase tracking-wider">Mentality</span>
            <select name="mentality" defaultValue={career.mentality} className="input mt-1">
              <option>Defensive</option>
              <option>Balanced</option>
              <option>Attacking</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-gray-400 uppercase tracking-wider">Tempo</span>
            <select name="tempo" defaultValue={instructions.tempo ?? "Standard"} className="input mt-1">
              <option>Slow</option>
              <option>Standard</option>
              <option>Fast</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-gray-400 uppercase tracking-wider">Pressing</span>
            <select name="pressing" defaultValue={instructions.pressing ?? "Standard"} className="input mt-1">
              <option>Low</option>
              <option>Standard</option>
              <option>High</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-gray-400 uppercase tracking-wider">Width</span>
            <select name="width" defaultValue={instructions.width ?? "Standard"} className="input mt-1">
              <option>Narrow</option>
              <option>Standard</option>
              <option>Wide</option>
            </select>
          </label>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
            Starting XI ({career.formation})
          </h2>
          {players.length < 11 && (
            <p className="text-sm text-amber-400 mb-4">
              You have {players.length} players — sign more before setting a full XI.
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {slots.map((pos, i) => (
              <label key={i} className="block">
                <span className="text-xs text-gray-400 font-mono">
                  {i + 1}. {pos}
                </span>
                <select name={`slot${i}`} defaultValue={selectedFor(i)} className="input mt-1">
                  <option value="">— auto-pick —</option>
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.position}, {displayOverall(p)}, fit {p.fitness}%)
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </div>

        <button type="submit" className="btn-primary">Save tactics</button>
      </form>
    </Shell>
  );
}
