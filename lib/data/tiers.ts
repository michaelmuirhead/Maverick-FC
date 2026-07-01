// Tier definitions for the milestone-1/2 two-tier slice (GDD Section 6.8).
// The schema is tier-count-agnostic — adding tiers 1-3 later is data, not code.

export interface TierDef {
  name: string;
  level: number;
  autoPromotionSpots: number;
  playoffSpots: number;
  relegationSpots: number;
}

export const TIERS: TierDef[] = [
  {
    name: "League Two",
    level: 4,
    autoPromotionSpots: 2,
    playoffSpots: 5, // 3rd-7th contest one further spot
    relegationSpots: 2,
  },
  {
    name: "National League",
    level: 5,
    autoPromotionSpots: 1,
    playoffSpots: 6, // 2nd-7th contest one further spot
    relegationSpots: 0, // bottom tier modeled in v1
  },
];
