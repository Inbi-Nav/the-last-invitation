export const MAX_HP = 100;
export const BALLOON_DAMAGE = 12;
export const HIT_PROTECTION = 1.2;
export const REVEAL_DELAY = 3;
export const RELEASE_AT = 0.75;
export const ATTACK_DURATION = 1.4;
export const RAMP_SECONDS = 100;
export const CLOWN_MAX_HP = 100;
export const PUNCH_DAMAGE = 10;
export const PUNCH_COOLDOWN = 0.55;
export const PUNCH_IMPACT = 0.13;
export const PUNCH_RANGE = 2;
export const PUNCH_HALF_ANGLE = 35;
export const CLOWN_RADIUS = 0.8;
export const RETREAT_EVERY = 3;

export interface Difficulty {
  interval: number;
  speed: number;
  doubleChance: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function difficultyAt(elapsed: number): Difficulty {
  const k = clamp01(elapsed / RAMP_SECONDS);
  return {
    interval: lerp(3.4, 2, k),
    speed: lerp(1.6, 2.8, k),
    doubleChance: clamp01((k - 0.4) / 0.6) * 0.35,
  };
}

export function punchLands(
  px: number,
  pz: number,
  facingX: number,
  facingZ: number,
  cx: number,
  cz: number,
) {
  const dx = cx - px;
  const dz = cz - pz;
  const distance = Math.hypot(dx, dz);
  const facing = Math.hypot(facingX, facingZ);
  if (distance > PUNCH_RANGE || facing < 1e-6) return false;
  if (distance < 1e-6) return true;
  const cos = (dx * facingX + dz * facingZ) / (distance * facing);
  return cos >= Math.cos((PUNCH_HALF_ANGLE * Math.PI) / 180);
}

export function pushOut(x: number, z: number, cx: number, cz: number, radius = CLOWN_RADIUS) {
  const dx = x - cx;
  const dz = z - cz;
  const d = Math.hypot(dx, dz);
  if (d >= radius) return { x, z };
  if (d < 1e-6) return { x: cx, z: cz + radius };
  return { x: cx + (dx / d) * radius, z: cz + (dz / d) * radius };
}

export interface Vitals {
  hp: number;
  protectedUntil: number;
}

export function takeHit(v: Vitals, now: number, damage = BALLOON_DAMAGE) {
  if (v.hp <= 0 || now < v.protectedUntil) return { ...v, took: false };
  return {
    hp: Math.max(0, v.hp - damage),
    protectedUntil: now + HIT_PROTECTION,
    took: true,
  };
}