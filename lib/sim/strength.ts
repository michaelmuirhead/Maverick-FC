// Team strength calculation (GDD Section 6.4 step 1). Pure functions —
// no React, no Prisma (Section 9's testability requirement).

import type { Mentality, PositionGroup, SimPlayer } from "@/types";

// Per-position attribute weights from TUNING_VALUES.md Section 2.
export const POSITION_WEIGHTS: Record<PositionGroup, Partial<Record<keyof SimPlayer, number>>> = {
  GK: { goalkeeping: 0.5, decisions: 0.15, composure: 0.15, strength: 0.1, passing: 0.1 },
  CB: { tackling: 0.25, heading: 0.2, strength: 0.15, decisions: 0.15, composure: 0.1, passing: 0.1, pace: 0.05 },
  FB: { tackling: 0.2, pace: 0.2, stamina: 0.15, passing: 0.15, dribbling: 0.1, decisions: 0.1, workRate: 0.1 },
  DM: { tackling: 0.25, decisions: 0.2, passing: 0.15, strength: 0.15, stamina: 0.15, composure: 0.1 },
  CM: { passing: 0.2, decisions: 0.2, stamina: 0.15, tackling: 0.15, dribbling: 0.1, workRate: 0.1, composure: 0.1 },
  AM: { passing: 0.2, dribbling: 0.2, decisions: 0.15, shooting: 0.15, composure: 0.15, pace: 0.15 },
  W: { pace: 0.25, dribbling: 0.25, passing: 0.15, shooting: 0.15, stamina: 0.1, workRate: 0.1 },
  ST: { shooting: 0.3, pace: 0.2, composure: 0.15, dribbling: 0.15, decisions: 0.1, strength: 0.1 },
};

export const FORMATIONS: Record<string, PositionGroup[]> = {
  "4-4-2": ["GK", "FB", "CB", "CB", "FB", "W", "CM", "CM", "W", "ST", "ST"],
  "4-3-3": ["GK", "FB", "CB", "CB", "FB", "CM", "CM", "CM", "W", "ST", "W"],
  "3-5-2": ["GK", "CB", "CB", "CB", "W", "CM", "CM", "CM", "W", "ST", "ST"],
  "4-2-3-1": ["GK", "FB", "CB", "CB", "FB", "DM", "DM", "AM", "W", "W", "ST"],
  "4-5-1": ["GK", "FB", "CB", "CB", "FB", "W", "CM", "CM", "CM", "W", "ST"],
  "5-3-2": ["GK", "FB", "CB", "CB", "CB", "FB", "CM", "CM", "CM", "ST", "ST"],
  "4-1-4-1": ["GK", "FB", "CB", "CB", "FB", "DM", "W", "CM", "CM", "W", "ST"],
  "3-4-3": ["GK", "CB", "CB", "CB", "W", "CM", "CM", "W", "W", "ST", "W"],
};

/** Overall 1-20 rating for a player in a given position group. */
export function overallRating(player: SimPlayer, posGroup: PositionGroup): number {
  const weights = POSITION_WEIGHTS[posGroup];
  let sum = 0;
  for (const [attr, w] of Object.entries(weights)) {
    sum += (player[attr as keyof SimPlayer] as number) * (w as number);
  }
  // Out-of-position penalty: none for primary/secondary position,
  // 15% otherwise (TUNING_VALUES.md Section 2 — secondaries reuse the formula)
  const natural =
    player.position === posGroup || player.secondaryPosition === posGroup;
  return Math.round((natural ? sum : sum * 0.85) * 10) / 10;
}

/** Match-day effective rating including morale/fitness/form (GDD 6.4). */
export function effectiveRating(player: SimPlayer, posGroup: PositionGroup): number {
  const base = overallRating(player, posGroup);
  const fitnessMod = 0.8 + 0.2 * (player.fitness / 100); // 0.8..1.0
  const moraleMod = 0.94 + 0.12 * (player.morale / 100); // 0.94..1.06
  const formMod = 1 + Math.max(-0.05, Math.min(0.05, player.form * 0.03));
  return base * fitnessMod * moraleMod * formMod;
}

export interface TeamStrength {
  attack: number;
  midfield: number;
  defense: number;
}

const DEFENSE_GROUPS: PositionGroup[] = ["GK", "CB", "FB", "DM"];
const MIDFIELD_GROUPS: PositionGroup[] = ["DM", "CM", "AM", "W", "FB"];
const ATTACK_GROUPS: PositionGroup[] = ["AM", "W", "ST", "CM"];

export function teamStrength(
  xi: { player: SimPlayer; pos: PositionGroup }[],
  mentality: Mentality,
  isHome: boolean,
): TeamStrength {
  const lineAvg = (groups: PositionGroup[]) => {
    const members = xi.filter((s) => groups.includes(s.pos));
    if (members.length === 0) return 4;
    return (
      members.reduce((sum, s) => sum + effectiveRating(s.player, s.pos), 0) /
      members.length
    );
  };

  let attack = lineAvg(ATTACK_GROUPS);
  let midfield = lineAvg(MIDFIELD_GROUPS);
  let defense = lineAvg(DEFENSE_GROUPS);

  if (mentality === "Attacking") {
    attack *= 1.1;
    defense *= 0.92;
  } else if (mentality === "Defensive") {
    attack *= 0.92;
    defense *= 1.1;
  }

  if (isHome) {
    attack *= 1.06;
    midfield *= 1.06;
    defense *= 1.06;
  }

  return { attack, midfield, defense };
}

/** Greedy best-XI picker used for AI clubs and as the user's auto-pick. */
export function pickBestXI(
  squad: SimPlayer[],
  formation: string,
): { player: SimPlayer; pos: PositionGroup }[] {
  const slots = FORMATIONS[formation] ?? FORMATIONS["4-4-2"];
  const available = [...squad].filter((p) => p.fitness > 30);
  const pool = available.length >= 11 ? available : [...squad];
  const xi: { player: SimPlayer; pos: PositionGroup }[] = [];
  const used = new Set<string>();

  for (const pos of slots) {
    let best: SimPlayer | null = null;
    let bestScore = -1;
    for (const p of pool) {
      if (used.has(p.id)) continue;
      const score = effectiveRating(p, pos);
      if (score > bestScore) {
        best = p;
        bestScore = score;
      }
    }
    if (best) {
      used.add(best.id);
      xi.push({ player: best, pos });
    }
  }
  return xi;
}
