import { nearestWalkable, type Point } from "./maze";

const at = (x: number, z: number): Point => nearestWalkable({ x, z });

export const START = at(0, 13.6);
export const EXIT_DOOR: Point = { x: 0, z: -18.9 };
export const EXIT_FRONT = at(0, -17.6);

export const BARRICADES: Point[] = [{ x: -9.55, z: 1 }, { x: 9.35, z: 3.3 }];
export const BARRICADE_RADIUS = 1.1;
export const AXE_SPOT = at(0, -3.4);

export const ORB_SPOTS: Point[] = [at(0, 11.2), at(3.8, 2.4), at(-9.4, 8), at(-6.5, -6), at(2, -14)];
export const POTION_SPOTS: Point[] = [at(-5.8, 12.6), at(-4.6, 1.5), at(-4, -16)];
export const SPIKE_SPOTS: Point[] = [at(-5, 9.5), at(-6.5, -9), at(-1.8, -15)];
export const PATROLS: [Point, Point][] = [
  [at(-9.4, 7), at(-9.4, 12.4)],
  [at(-5, 3), at(5, 3)],
  [at(-6.5, -5), at(-6.5, -11)],
  [at(-4, -17), at(5, -17)],
];
export const CLOWN_SPOTS: Point[] = [at(0, 2.8), at(-4, -16), at(9.6, 8), at(5, -17)];
