// Tier-calibrated player generation (SEED_PLAN.md step 2, GDD Section 6.5).
// Deterministic: same club name + tier always yields the same squad.

import { FIRST_NAMES, LAST_NAMES, NATIONALITIES_WEIGHTED } from "./names";
import { hashString, mulberry32, pick, randInt, clamp, type Rng } from "./rng";

// Tier attribute ranges (SEED_PLAN.md's calibration sketch).
export const TIER_ATTRIBUTE_RANGE: Record<number, [number, number]> = {
  1: [11, 20],
  2: [9, 18],
  3: [7, 16],
  4: [5, 14],
  5: [3, 12],
};

// Which attributes matter most per position group — biased upward on
// generation so a striker's shooting isn't a uniform draw.
const KEY_ATTRIBUTES: Record<string, string[]> = {
  GK: ["goalkeeping", "decisions", "composure"],
  CB: ["tackling", "heading", "strength", "decisions"],
  FB: ["tackling", "pace", "stamina", "passing"],
  DM: ["tackling", "decisions", "passing", "strength"],
  CM: ["passing", "decisions", "stamina", "workRate"],
  AM: ["passing", "dribbling", "decisions", "composure"],
  W: ["pace", "dribbling", "passing", "shooting"],
  ST: ["shooting", "pace", "composure", "dribbling"],
};

const ALL_ATTRS = [
  "passing", "shooting", "tackling", "dribbling", "heading", "pace",
  "stamina", "strength", "decisions", "composure", "workRate",
];

// Realistic ~23-player squad template (GDD Section 6.1).
const SQUAD_TEMPLATE: [string, number][] = [
  ["GK", 3], ["CB", 4], ["FB", 4], ["DM", 2], ["CM", 3],
  ["AM", 2], ["W", 2], ["ST", 3],
];

export interface GeneratedPlayer {
  name: string;
  position: string;
  secondaryPosition: string | null;
  dateOfBirth: Date;
  nationality: string;
  passing: number;
  shooting: number;
  tackling: number;
  dribbling: number;
  heading: number;
  pace: number;
  stamina: number;
  strength: number;
  decisions: number;
  composure: number;
  workRate: number;
  goalkeeping: number;
  potential: number;
  durability: number;
  contractWage: number;
  contractExpiry: Date;
}

const SECONDARIES: Record<string, string[]> = {
  GK: [], CB: ["DM", "FB"], FB: ["W", "CB"], DM: ["CB", "CM"],
  CM: ["DM", "AM"], AM: ["CM", "W"], W: ["AM", "ST", "FB"], ST: ["W", "AM"],
};

function weightedNationality(rng: Rng): string {
  const total = NATIONALITIES_WEIGHTED.reduce((s, [, w]) => s + w, 0);
  let roll = rng() * total;
  for (const [nat, w] of NATIONALITIES_WEIGHTED) {
    roll -= w;
    if (roll <= 0) return nat;
  }
  return "England";
}

function genAttribute(rng: Rng, lo: number, hi: number, isKey: boolean): number {
  // Two draws averaged for a bell-ish curve; key attributes take the better
  // of two rolls to bias upward.
  const a = lo + rng() * (hi - lo);
  const b = lo + rng() * (hi - lo);
  const v = isKey ? Math.max(a, b) : (a + b) / 2;
  return clamp(Math.round(v), 1, 20);
}

export function generatePlayer(
  rng: Rng,
  posGroup: string,
  tierLevel: number,
  strengthOffset: number,
  seasonStart: Date,
): GeneratedPlayer {
  const [baseLo, baseHi] = TIER_ATTRIBUTE_RANGE[tierLevel];
  const lo = clamp(baseLo + strengthOffset, 1, 18);
  const hi = clamp(baseHi + strengthOffset, lo + 2, 20);

  const keys = KEY_ATTRIBUTES[posGroup] ?? [];
  const attrs: Record<string, number> = {};
  for (const attr of ALL_ATTRS) {
    attrs[attr] = genAttribute(rng, lo, hi, keys.includes(attr));
  }
  // Goalkeeping: real value for GKs, floor value for outfielders
  attrs.goalkeeping =
    posGroup === "GK" ? genAttribute(rng, lo, hi, true) : randInt(rng, 1, 3);
  // GKs shouldn't have striker-grade outfield stats
  if (posGroup === "GK") {
    attrs.shooting = randInt(rng, 1, Math.max(2, lo));
    attrs.dribbling = randInt(rng, 1, Math.max(3, lo + 1));
    attrs.tackling = randInt(rng, 1, Math.max(3, lo + 1));
  }

  // Age curve: mostly 19-33, weighted toward mid-20s
  const age = clamp(Math.round(19 + rng() * 7 + rng() * 8), 17, 35);
  const dob = new Date(seasonStart);
  dob.setFullYear(dob.getFullYear() - age);
  dob.setDate(dob.getDate() - randInt(rng, 0, 364));

  const currentBest = Math.max(...Object.values(attrs));
  const headroom = age < 23 ? randInt(rng, 2, 5) : age < 27 ? randInt(rng, 0, 2) : 0;
  const potential = clamp(currentBest + headroom, currentBest, 20);

  // Rough tier-appropriate weekly wage (GDD 6.9 tier scaling; SEED_PLAN notes
  // fine-tuning is a Section 11 open item, not a blocker).
  const avg = Object.values(attrs).reduce((s, v) => s + v, 0) / 12;
  const wageBase = tierLevel === 5 ? 55 : 160;
  const contractWage = Math.round((wageBase * avg * (0.8 + rng() * 0.4)) / 5) * 5;

  const expiry = new Date(seasonStart);
  expiry.setMonth(5, 30); // 30 June
  expiry.setFullYear(seasonStart.getFullYear() + randInt(rng, 1, 3));

  const secondaryPool = SECONDARIES[posGroup];
  const secondaryPosition =
    secondaryPool.length > 0 && rng() < 0.45 ? pick(rng, secondaryPool) : null;

  return {
    name: `${pick(rng, [...FIRST_NAMES])} ${pick(rng, [...LAST_NAMES])}`,
    position: posGroup,
    secondaryPosition,
    dateOfBirth: dob,
    nationality: weightedNationality(rng),
    passing: attrs.passing,
    shooting: attrs.shooting,
    tackling: attrs.tackling,
    dribbling: attrs.dribbling,
    heading: attrs.heading,
    pace: attrs.pace,
    stamina: attrs.stamina,
    strength: attrs.strength,
    decisions: attrs.decisions,
    composure: attrs.composure,
    workRate: attrs.workRate,
    goalkeeping: attrs.goalkeeping,
    potential,
    durability: randInt(rng, 5, 16),
    contractWage,
    contractExpiry: expiry,
  };
}

export function generateSquad(
  clubName: string,
  tierLevel: number,
  strengthOffset: number,
  seasonStart: Date,
): GeneratedPlayer[] {
  const rng = mulberry32(hashString(`${clubName}::t${tierLevel}::mfc-v1`));
  const squad: GeneratedPlayer[] = [];
  for (const [pos, count] of SQUAD_TEMPLATE) {
    for (let i = 0; i < count; i++) {
      squad.push(generatePlayer(rng, pos, tierLevel, strengthOffset, seasonStart));
    }
  }
  return squad;
}

// Free-agent / trialist pool for Maverick FC's opening squad build
// (GDD Section 6.1a, SEED_PLAN.md step 4). National League quality, slightly
// below the tier's average club, cheap wage demands.
export function generateFreeAgents(seasonStart: Date): GeneratedPlayer[] {
  const rng = mulberry32(hashString("free-agent-pool::mfc-v1"));
  const pool: GeneratedPlayer[] = [];
  const TEMPLATE: [string, number][] = [
    ["GK", 5], ["CB", 6], ["FB", 6], ["DM", 3], ["CM", 5],
    ["AM", 3], ["W", 4], ["ST", 6],
  ];
  for (const [pos, count] of TEMPLATE) {
    for (let i = 0; i < count; i++) {
      const p = generatePlayer(rng, pos, 5, -1, seasonStart);
      p.contractWage = Math.round((p.contractWage * 0.85) / 5) * 5;
      pool.push(p);
    }
  }
  return pool;
}
