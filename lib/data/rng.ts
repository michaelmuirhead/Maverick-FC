// Small deterministic PRNG (mulberry32). SEED_PLAN.md wanted generated player
// data committed as static JSON; a fixed-seed deterministic generator gets the
// same property (identical world every fresh career) without a megabyte of
// JSON in the repo — and individual players can still be hand-corrected in
// the DB once you're playing (GDD Section 6.5).

export type Rng = () => number;

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const randInt = (rng: Rng, min: number, max: number) =>
  Math.floor(rng() * (max - min + 1)) + min;

export const pick = <T>(rng: Rng, arr: T[]): T =>
  arr[Math.floor(rng() * arr.length)];

export const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
