// Shared domain types used by the sim engine and UI without leaking Prisma
// types into components (REPO_CHECKLIST.md Section 4).

export type PositionGroup =
  | "GK"
  | "CB"
  | "FB"
  | "DM"
  | "CM"
  | "AM"
  | "W"
  | "ST";

export type Mentality = "Defensive" | "Balanced" | "Attacking";

export type TrainingFocus = "Fitness" | "Attacking" | "Defending" | "SetPieces";

export interface Instructions {
  tempo: "Slow" | "Standard" | "Fast";
  pressing: "Low" | "Standard" | "High";
  width: "Narrow" | "Standard" | "Wide";
}

export interface LineupSlot {
  slot: number;
  pos: PositionGroup;
  playerId: string;
}

export interface PlayerAttributes {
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
}

export interface SimPlayer extends PlayerAttributes {
  id: string;
  name: string;
  position: string;
  secondaryPosition: string | null;
  morale: number;
  fitness: number;
  form: number;
}

export type MatchEventType =
  | "kickoff"
  | "chance"
  | "goal"
  | "save"
  | "miss"
  | "yellow"
  | "red"
  | "halftime"
  | "fulltime";

export interface MatchEvent {
  minute: number;
  type: MatchEventType;
  side: "home" | "away" | "none";
  playerName?: string;
  text: string;
}

export interface MatchResult {
  homeScore: number;
  awayScore: number;
  events: MatchEvent[];
  ratings: Record<string, number>; // playerId -> match rating
  motmPlayerId: string | null;
  scorers: { side: "home" | "away"; playerName: string; minute: number }[];
}
