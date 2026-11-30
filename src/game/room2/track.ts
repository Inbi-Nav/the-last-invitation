export const ARENA_SCALE = 30;
export const ARENA_FLOOR = 0.0323;

export const LANES = [8.8, 10.9, 13] as const;
export const MIN_R = 8.15;
export const MAX_R = 13.5;
export const MID_R = LANES[1];

export const START_ANGLE = Math.PI / 2;
export const CAR_LENGTH = 2.7;

export const spot = (angle: number, r: number) => ({ x: Math.cos(angle) * r, z: -Math.sin(angle) * r });

export function heading(angle: number, offset: number) {
  const tx = -Math.sin(angle), tz = -Math.cos(angle);
  const rx = -Math.cos(angle), rz = Math.sin(angle);
  const c = Math.cos(offset), s = Math.sin(offset);
  return { x: tx * c + rx * s, z: tz * c + rz * s };
}

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export const nearestLane = (r: number) =>
  LANES.reduce((best, lane) => (Math.abs(lane - r) < Math.abs(best - r) ? lane : best), LANES[0]);
