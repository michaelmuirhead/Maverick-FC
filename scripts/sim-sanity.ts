import { generateSquad, generateFreeAgents } from "@/lib/data/generate";
import { generateFixtures } from "@/lib/data/fixtures";
import { pickBestXI } from "@/lib/sim/strength";
import { simulateMatch } from "@/lib/sim/engine";
import { mulberry32 } from "@/lib/data/rng";

const start = new Date("2026-08-08");
const fx = generateFixtures(24, start);
console.log("fixtures:", fx.length, "rounds:", Math.max(...fx.map(f=>f.round)), "weeks:", Math.max(...fx.map(f=>f.week)), "midweek:", fx.filter(f=>f.isMidweek).length);
// each club plays 46
const counts: Record<number, number> = {};
for (const f of fx) { counts[f.homeIdx]=(counts[f.homeIdx]??0)+1; counts[f.awayIdx]=(counts[f.awayIdx]??0)+1; }
console.log("apps per club uniq:", [...new Set(Object.values(counts))]);

const nlSquad = generateSquad("Carlisle United", 5, 3, start);
const l2Squad = generateSquad("Rotherham United", 4, 3, start);
const weakNL = generateSquad("Worthing", 5, -2, start);
const fa = generateFreeAgents(start);
console.log("squad sizes:", nlSquad.length, l2Squad.length, "free agents:", fa.length);

const toSim = (p: any, i: number) => ({ id: "p"+i+p.name, ...p, morale: 60, fitness: 95, form: 0 });
let hg=0, ag=0, draws=0, hw=0, aw=0, goals=0;
const N=300;
for (let i=0;i<N;i++){
  const rng = mulberry32(i*7+1);
  const home = { name:"Strong", xi: pickBestXI(l2Squad.map(toSim), "4-4-2"), mentality:"Balanced" as const };
  const away = { name:"Weak", xi: pickBestXI(weakNL.map(toSim), "4-4-2"), mentality:"Balanced" as const };
  const r = simulateMatch(home, away, rng);
  goals += r.homeScore + r.awayScore;
  if (r.homeScore>r.awayScore) hw++; else if (r.awayScore>r.homeScore) aw++; else draws++;
  hg+=r.homeScore; ag+=r.awayScore;
}
console.log(`L2-strong home vs NL-weak away over ${N}: W${hw} D${draws} L${aw}, avg goals ${ (goals/N).toFixed(2) }, avg score ${(hg/N).toFixed(2)}-${(ag/N).toFixed(2)}`);

let g2=0,h2=0,d2=0,a2=0;
for (let i=0;i<N;i++){
  const rng = mulberry32(i*13+5);
  const home = { name:"A", xi: pickBestXI(nlSquad.map(toSim), "4-4-2"), mentality:"Balanced" as const };
  const away = { name:"B", xi: pickBestXI(generateSquad("Woking",5,0,start).map(toSim), "4-4-2"), mentality:"Balanced" as const };
  const r = simulateMatch(home, away, rng);
  g2 += r.homeScore + r.awayScore;
  if (r.homeScore>r.awayScore) h2++; else if (r.awayScore>r.homeScore) a2++; else d2++;
}
console.log(`NL evenish over ${N}: home W${h2} D${d2} L${a2}, avg goals ${(g2/N).toFixed(2)}`);

// True even matchup: identical squads
{
  const start2 = new Date("2026-08-08");
  let g=0,h=0,d=0,a=0;
  const N=400;
  const sq = generateSquad("Woking", 5, 0, start2);
  const toSim2 = (p: any, i: number) => ({ id: "q"+i+p.name, ...p, morale: 60, fitness: 95, form: 0 });
  for (let i=0;i<N;i++){
    const rng = mulberry32(i*31+3);
    const r = simulateMatch(
      { name:"H", xi: pickBestXI(sq.map(toSim2), "4-4-2"), mentality:"Balanced" },
      { name:"A", xi: pickBestXI(sq.map(toSim2), "4-4-2"), mentality:"Balanced" },
      rng,
    );
    g += r.homeScore + r.awayScore;
    if (r.homeScore>r.awayScore) h++; else if (r.awayScore>r.homeScore) a++; else d++;
  }
  console.log(`identical squads over ${N}: home W${h} D${d} L${a} (${(100*h/N).toFixed(0)}% home), avg goals ${(g/N).toFixed(2)}`);
}
