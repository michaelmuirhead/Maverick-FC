// Event-based match simulation (GDD Section 6.4). This is the cheap batch
// path used for every fixture in milestone 2 — the stateful, resumable
// simulator for live-managed Maverick FC matches arrives in milestone 6 and
// will reuse these same event functions minute-by-minute.
//
// Pure: (teams, tactic, rng) -> MatchResult. No DB, no React.

import type { MatchEvent, MatchResult, Mentality, PositionGroup, SimPlayer } from "@/types";
import { clamp, type Rng } from "@/lib/data/rng";
import { teamStrength, type TeamStrength } from "./strength";

export interface SimTeam {
  name: string;
  xi: { player: SimPlayer; pos: PositionGroup }[];
  mentality: Mentality;
}

interface SideState {
  team: SimTeam;
  strength: TeamStrength;
  score: number;
  ratings: Map<string, number>;
}

const ATTACKING_POS: PositionGroup[] = ["ST", "W", "AM", "CM"];

function pickShooter(rng: Rng, side: SideState): { player: SimPlayer; pos: PositionGroup } {
  // Attackers weighted by shooting quality; midfielders occasionally chip in.
  const candidates = side.team.xi.filter((s) => ATTACKING_POS.includes(s.pos));
  const pool = candidates.length > 0 ? candidates : side.team.xi.slice(1);
  const weights = pool.map(
    (s) => s.player.shooting * (s.pos === "ST" ? 2.2 : s.pos === "W" || s.pos === "AM" ? 1.3 : 0.5),
  );
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

function keeperOf(side: SideState): SimPlayer | undefined {
  return side.team.xi.find((s) => s.pos === "GK")?.player;
}

function bumpRating(side: SideState, playerId: string, delta: number) {
  const cur = side.ratings.get(playerId) ?? 6.5;
  side.ratings.set(playerId, clamp(Math.round((cur + delta) * 10) / 10, 3, 10));
}

export function simulateMatch(home: SimTeam, away: SimTeam, rng: Rng): MatchResult {
  const h: SideState = {
    team: home,
    strength: teamStrength(home.xi, home.mentality, true),
    score: 0,
    ratings: new Map(home.xi.map((s) => [s.player.id, 6.5])),
  };
  const a: SideState = {
    team: away,
    strength: teamStrength(away.xi, away.mentality, false),
    score: 0,
    ratings: new Map(away.xi.map((s) => [s.player.id, 6.5])),
  };

  const events: MatchEvent[] = [
    { minute: 1, type: "kickoff", side: "none", text: `${home.name} v ${away.name} is under way.` },
  ];
  const scorers: MatchResult["scorers"] = [];

  // Possession share drives chance creation (Section 6.4 step 2).
  const midTotal = h.strength.midfield + a.strength.midfield;
  const homeShare = midTotal > 0 ? h.strength.midfield / midTotal : 0.5;

  // ~24 total chance events per match, split by midfield control.
  const CHANCE_PER_MIN = 20 / 90;

  for (let minute = 1; minute <= 90; minute++) {
    if (minute === 46) {
      events.push({
        minute: 45,
        type: "halftime",
        side: "none",
        text: `Half-time: ${home.name} ${h.score}-${a.score} ${away.name}.`,
      });
    }

    if (rng() >= CHANCE_PER_MIN) {
      // Occasional card on non-chance minutes
      if (rng() < 0.028) {
        const side = rng() < 0.5 ? h : a;
        const tackler = side.team.xi[Math.floor(rng() * side.team.xi.length)];
        const isRed = rng() < 0.045;
        events.push({
          minute,
          type: isRed ? "red" : "yellow",
          side: side === h ? "home" : "away",
          playerName: tackler.player.name,
          text: isRed
            ? `${tackler.player.name} is shown a straight red card! ${side.team.name} are down to ten.`
            : `${tackler.player.name} goes into the book for a late challenge.`,
        });
        bumpRating(side, tackler.player.id, isRed ? -1.5 : -0.3);
      }
      continue;
    }

    const attacking = rng() < homeShare ? h : a;
    const defending = attacking === h ? a : h;
    const sideLabel: "home" | "away" = attacking === h ? "home" : "away";

    const shooter = pickShooter(rng, attacking);
    const keeper = keeperOf(defending);

    // Goal probability: attack quality vs defense quality, centered ~11%.
    const ratio =
      attacking.strength.attack /
      (attacking.strength.attack + defending.strength.defense * 1.35);
    const shotQuality = (shooter.player.shooting + shooter.player.composure) / 40;
    const pGoal = clamp(0.3 * ratio * (0.7 + 0.6 * shotQuality), 0.02, 0.45);

    const roll = rng();
    if (roll < pGoal) {
      attacking.score++;
      scorers.push({ side: sideLabel, playerName: shooter.player.name, minute });
      events.push({
        minute,
        type: "goal",
        side: sideLabel,
        playerName: shooter.player.name,
        text: `GOAL! ${shooter.player.name} scores for ${attacking.team.name}! ${home.name} ${h.score}-${a.score} ${away.name}.`,
      });
      bumpRating(attacking, shooter.player.id, 1.0);
      if (keeper) bumpRating(defending, keeper.id, -0.4);
    } else if (roll < pGoal + 0.35) {
      events.push({
        minute,
        type: "save",
        side: sideLabel,
        playerName: shooter.player.name,
        text: keeper
          ? `${shooter.player.name} forces a save out of ${keeper.name}.`
          : `${shooter.player.name}'s effort is blocked.`,
      });
      if (keeper) bumpRating(defending, keeper.id, 0.25);
      bumpRating(attacking, shooter.player.id, 0.1);
    } else {
      events.push({
        minute,
        type: "miss",
        side: sideLabel,
        playerName: shooter.player.name,
        text: `${shooter.player.name} drags the chance wide of the post.`,
      });
      bumpRating(attacking, shooter.player.id, -0.1);
    }
  }

  events.push({
    minute: 90,
    type: "fulltime",
    side: "none",
    text: `Full-time: ${home.name} ${h.score}-${a.score} ${away.name}.`,
  });

  // Result-based rating adjustments for defenders/keepers
  const adjustDefense = (side: SideState, conceded: number) => {
    if (conceded === 0) {
      for (const s of side.team.xi) {
        if (["GK", "CB", "FB"].includes(s.pos)) bumpRating(side, s.player.id, 0.5);
      }
    }
  };
  adjustDefense(h, a.score);
  adjustDefense(a, h.score);

  const ratings: Record<string, number> = {};
  for (const [id, r] of h.ratings) ratings[id] = r;
  for (const [id, r] of a.ratings) ratings[id] = r;

  let motmPlayerId: string | null = null;
  let best = -1;
  for (const [id, r] of Object.entries(ratings)) {
    if (r > best) {
      best = r;
      motmPlayerId = id;
    }
  }

  return { homeScore: h.score, awayScore: a.score, events, ratings, motmPlayerId, scorers };
}
