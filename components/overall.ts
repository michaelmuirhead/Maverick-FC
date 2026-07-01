// UI-side helper: compute the display "overall" for a player row using the
// same TUNING_VALUES formula as the sim.
import { overallRating } from "@/lib/sim/strength";
import type { PositionGroup, SimPlayer } from "@/types";

export function displayOverall(p: {
  position: string;
  secondaryPosition: string | null;
  passing: number; shooting: number; tackling: number; dribbling: number;
  heading: number; pace: number; stamina: number; strength: number;
  decisions: number; composure: number; workRate: number; goalkeeping: number;
}): number {
  const sim: SimPlayer = {
    id: "", name: "", morale: 50, fitness: 100, form: 0,
    position: p.position,
    secondaryPosition: p.secondaryPosition,
    passing: p.passing, shooting: p.shooting, tackling: p.tackling,
    dribbling: p.dribbling, heading: p.heading, pace: p.pace,
    stamina: p.stamina, strength: p.strength, decisions: p.decisions,
    composure: p.composure, workRate: p.workRate, goalkeeping: p.goalkeeping,
  };
  return Math.round(overallRating(sim, p.position as PositionGroup));
}

export function ageOf(dob: Date): number {
  return Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 3600 * 1000));
}
