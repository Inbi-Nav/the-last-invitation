import type { MoveLimits } from "../fpsControls";

export const ROOM = { w: 11, d: 11, h: 3.6 };
export const SPAWN = {
  x: 0,
  z: 3.8,
  lookAt: [0, 1.4, -3] as [number, number, number],
};

export const BOUNDS: MoveLimits = {
  minX: -ROOM.w / 2 + 0.45,
  maxX: ROOM.w / 2 - 0.45,
  minZ: -ROOM.d / 2 + 0.7,
  maxZ: ROOM.d / 2 - 0.45,
  blockers: [
    { x1: -5.5, x2: -4.35, z1: 0.2, z2: 2.4 }, 
    { x1: 3.1, x2: 4.7, z1: 0.4, z2: 1.9 }, 
    { x1: 3.6, x2: 5.5, z1: 3.4, z2: 4.5 }, 
    { x1: 2.0, x2: 2.8, z1: -4.2, z2: -3.4 }, 
  ],
};

type V3 = [number, number, number];

export const SKELETONS: ReadonlyArray<{ position: V3; rotation: V3; headTilt?: number }> = [
  { position: [-4.3, 0, -ROOM.d / 2 + 0.35], rotation: [0, 0.5, 0] },
  { position: [ROOM.w / 2 - 0.35, 0, -3.1], rotation: [0, -Math.PI / 2 - 0.2, 0], headTilt: -0.6 },
  { position: [-ROOM.w / 2 + 0.35, 0, 3.6], rotation: [0, Math.PI / 2 + 0.3, 0], headTilt: 0.8 },
];
export const SKELETON_COUNT = SKELETONS.length;
