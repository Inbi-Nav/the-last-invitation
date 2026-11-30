import { LANES } from "./track";

export type HazardKind =
  | "barrel"
  | "crates"
  | "barricade"
  | "junk"
  | "spikes"
  | "ghost"
  | "roller"
  | "falling"
  | "turnstile";

export interface Wave {
  laps: number;
  maxSpeed: number;
  /** Angle between rows of hazards. */
  gap: number;
  /** Chance that a row closes two of the three lanes. */
  double: number;
  kinds: HazardKind[];
}

export const WAVES: Wave[] = [
  { laps: 2.5, maxSpeed: 11, gap: 1.25, double: 0, kinds: ["barrel", "crates", "barricade"] },
  { laps: 3, maxSpeed: 13, gap: 1.1, double: 0.35, kinds: ["barricade", "junk", "spikes", "ghost", "ghost", "falling"] },
  { laps: 3.5, maxSpeed: 15, gap: 1, double: 0.55, kinds: ["crates", "spikes", "ghost", "ghost", "falling", "roller", "turnstile"] },
];

export const DAMAGE: Record<HazardKind, number> = {
  barrel: 10, crates: 12, barricade: 12, junk: 10, spikes: 18,
  ghost: 14, roller: 15, falling: 18, turnstile: 15,
};

const MOVING: HazardKind[] = ["ghost", "roller", "turnstile"];

export interface Placement {
  kind: HazardKind;
  lane: number;
}

/**
 * One row of hazards. There is always a free lane, never more than one lane
 * away from the previous row's free lane.
 */
export function planRow(wave: Wave, previousFree: number, random: () => number) {
  const pick = <T,>(list: T[]) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];
  const lanes = LANES.map((_, i) => i);
  const free = pick(lanes.filter((i) => Math.abs(i - previousFree) <= 1));
  const others = lanes.filter((i) => i !== free);
  const double = random() < wave.double;
  const blocked = double ? others : [pick(others)];
  const hazards: Placement[] = blocked.map((lane) => {
    let kind = pick(wave.kinds);
    // Moving hazards stray from their lane, so they only appear on their own,
    // and a rolling barrel never comes down the lane that was just safe.
    if (MOVING.includes(kind) && (double || (kind === "roller" && lane === previousFree)))
      kind = wave.kinds.find((k) => !MOVING.includes(k))!;
    return { kind, lane };
  });
  return { free, hazards };
}
