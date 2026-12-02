import { MAX_R, MIN_R } from "./track";

export type Vec = [number, number, number];
export interface CarPose { x: number; z: number; yaw: number }
export interface View { eye: Vec; look: Vec }
export interface Keyframe extends View { t: number }
export type Side = 1 | -1;

export const SEAT: Vec = [0.1, 1.55, -0.55];
export const AHEAD: Vec = [0.1, 1.2, 5];
export const standing = (side: Side): Vec => [side * 1.75, 1.6, -0.55];

export function toWorld(car: CarPose, [x, y, z]: Vec): Vec {
  const c = Math.cos(car.yaw), s = Math.sin(car.yaw);
  return [car.x + x * c + z * s, y, car.z - x * s + z * c];
}

export function toLocal(car: CarPose, [x, y, z]: Vec): Vec {
  const c = Math.cos(car.yaw), s = Math.sin(car.yaw);
  const dx = x - car.x, dz = z - car.z;
  return [dx * c - dz * s, y, dx * s + dz * c];
}

const inArena = ([x, , z]: Vec) => {
  const r = Math.hypot(x, z);
  return r >= MIN_R - 0.3 && r <= MAX_R + 0.4;
};

export const exitSide = (car: CarPose): Side =>
  inArena(toWorld(car, standing(1))) ? 1 : -1;

export function boardingSide(car: CarPose, eye: Vec, reach = 1.5): Side | null {
  const local = toLocal(car, eye);
  const side: Side = local[0] >= 0 ? 1 : -1;
  const door = standing(side);
  return Math.hypot(local[0] - door[0], local[2] - door[2]) <= reach ? side : null;
}

const world = (car: CarPose, t: number, eye: Vec, look: Vec): Keyframe => ({
  t, eye: toWorld(car, eye), look: toWorld(car, look),
});

export function enterPath(car: CarPose, from: View, side: Side): Keyframe[] {
  return [
    { t: 0, ...from },
    world(car, 0.8, [side * 1.55, 1.6, -0.55], [0, 0.95, -0.4]),
    world(car, 1.6, [side * 0.9, 1.88, -0.55], [-side * 0.2, 0.85, 0.2]),
    world(car, 2.4, [side * 0.35, 1.68, -0.6], [0.1, 1.0, 1.4]),
    world(car, 3.2, SEAT, AHEAD),
  ];
}

export function exitPath(car: CarPose, from: View, side: Side): Keyframe[] {
  return [
    { t: 0, ...from },
    world(car, 0.7, [side * 0.2, 1.78, -0.55], [side * 3, 1.2, 0.8]),
    world(car, 1.5, [side * 0.95, 1.92, -0.55], [side * 2.6, 0.5, 0]),
    world(car, 2.5, standing(side), [side * 2.2, 1.45, 3]),
  ];
}

const spline = (a: number, b: number, c: number, d: number, u: number) =>
  0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);

export const duration = (path: Keyframe[]) => path[path.length - 1].t;

/** Smooth view at time `time`; starts and ends exactly on the first and last keys. */
export function samplePath(path: Keyframe[], time: number): View {
  const total = duration(path);
  const clamped = Math.min(1, Math.max(0, time / total));
  // Ease in and out over the whole movement.
  const t = clamped * clamped * (3 - 2 * clamped) * total;
  let i = 0;
  while (i < path.length - 2 && t > path[i + 1].t) i++;
  const u = Math.min(1, Math.max(0, (t - path[i].t) / (path[i + 1].t - path[i].t)));
  const at = (k: number) => path[Math.min(path.length - 1, Math.max(0, k))];
  const blend = (key: "eye" | "look"): Vec =>
    [0, 1, 2].map((n) =>
      spline(at(i - 1)[key][n], at(i)[key][n], at(i + 1)[key][n], at(i + 2)[key][n], u),
    ) as Vec;
  return { eye: blend("eye"), look: blend("look") };
}
