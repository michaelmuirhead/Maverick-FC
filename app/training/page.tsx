import Shell from "@/components/Shell";
import { getCareerOrNull } from "@/lib/db/queries";
import { setTrainingAction } from "@/app/actions";

export const dynamic = "force-dynamic";

const FOCUSES: { value: string; label: string; blurb: string }[] = [
  { value: "Fitness", label: "Fitness", blurb: "Stamina, strength, and pace development." },
  { value: "Attacking", label: "Attacking", blurb: "Shooting, dribbling, and passing development." },
  { value: "Defending", label: "Defending", blurb: "Tackling, heading, and decision-making development." },
  { value: "SetPieces", label: "Set Pieces", blurb: "Heading, composure, and delivery development." },
];

export default async function TrainingPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const { saved } = await searchParams;
  const career = await getCareerOrNull();
  if (!career) {
    return (
      <Shell title="Training">
        <p className="text-sm text-gray-400">Start a career first.</p>
      </Shell>
    );
  }

  return (
    <Shell
      title="Training"
      subtitle="Weekly squad-wide focus (GDD 6.7). Younger players with potential develop faster. An assistant coach hire will boost this — staff arrive in milestone 5."
    >
      {saved && (
        <div className="card border-green-800 bg-green-950/40 p-3 mb-4 text-sm text-green-300">
          Training focus saved.
        </div>
      )}
      <form action={setTrainingAction} className="space-y-3 max-w-xl">
        {FOCUSES.map((f) => (
          <label
            key={f.value}
            className={`card p-4 flex items-start gap-3 cursor-pointer ${
              career.trainingFocus === f.value ? "border-maverick-gold" : ""
            }`}
          >
            <input
              type="radio"
              name="focus"
              value={f.value}
              defaultChecked={career.trainingFocus === f.value}
              className="mt-1"
            />
            <span>
              <span className="font-semibold text-sm">{f.label}</span>
              <span className="block text-sm text-gray-400">{f.blurb}</span>
            </span>
          </label>
        ))}
        <button type="submit" className="btn-primary">Save focus</button>
      </form>
    </Shell>
  );
}
