export const BALLROOM = {
  halfWidth: 12,
  back: -20,
  front: 18,
  ceiling: 12,
  platformHeight: 4.2,
  stairTopZ: 8,
  stairBottomZ: -2,
  stairHalfWidth: 3.2,
  steps: 28,
} as const;
export const DOOR = { z: -41.8, distance: 4, facing: 0.65, openSeconds: 2.4 } as const;
export const ENDING = { celebrationSeconds: 18, fadeSeconds: 3.5 } as const;
export type EndingPhase = "waiting" | "celebrating" | "fading" | "title";
export interface EndingState {
  phase: EndingPhase;
  elapsed: number;
  descended: boolean;
  triggers: number;
}
export const createEnding = (): EndingState => ({
  phase: "waiting",
  elapsed: 0,
  descended: false,
  triggers: 0,
});
export function ballroomFloor(x: number, z: number): number {
  if (z >= BALLROOM.stairTopZ) return BALLROOM.platformHeight;
  if (Math.abs(x) <= BALLROOM.stairHalfWidth && z > BALLROOM.stairBottomZ) {
    const progress = (z - BALLROOM.stairBottomZ) / (BALLROOM.stairTopZ - BALLROOM.stairBottomZ);
    return (Math.ceil(progress * BALLROOM.steps) * BALLROOM.platformHeight) / BALLROOM.steps;
  }
  return 0;
}
export const BUFFETS = [
  { x1: -11.5, x2: -10.4, z1: -18, z2: -11, alongX: false },
  { x1: -11.5, x2: -10.4, z1: -10, z2: -3, alongX: false },
  { x1: 10.4, x2: 11.5, z1: -18, z2: -11, alongX: false },
  { x1: 10.4, x2: 11.5, z1: -10, z2: -3, alongX: false },
  { x1: -9, x2: -4.5, z1: -19.6, z2: -18.6, alongX: true },
  { x1: 4.5, x2: 9, z1: -19.6, z2: -18.6, alongX: true },
] as const;
export const ballroomBounds = {
  minX: -11.4,
  maxX: 11.4,
  minZ: -19.3,
  maxZ: 17.4,
  blockers: [
    { x1: -11.5, x2: -3.15, z1: -1.95, z2: 8.05 },
    { x1: 3.15, x2: 11.5, z1: -1.95, z2: 8.05 },
    { x1: -1.3, x2: 1.3, z1: -12.2, z2: -9.8 },
    ...BUFFETS.map((b) => ({ x1: b.x1 - 0.3, x2: b.x2 + 0.3, z1: b.z1 - 0.3, z2: b.z2 + 0.3 })),
    ...[-1, 1].flatMap((side) =>
      [-8, -15].map((z) => ({
        x1: side * 8.8 - 1.2,
        x2: side * 8.8 + 1.2,
        z1: z - 1.2,
        z2: z + 1.2,
      })),
    ),
  ],
};
export const ballroomSpawn = { x: 0, z: 15, lookAt: [0, 1.7, -11] as [number, number, number] };
export function canOpenDoor(
  position: { x: number; y: number; z: number },
  direction: { x: number; z: number },
  active: boolean,
  opened: boolean,
): boolean {
  return (
    active &&
    !opened &&
    Math.hypot(position.x, position.y - 1.4, position.z - DOOR.z) <= DOOR.distance &&
    -direction.z > DOOR.facing
  );
}
export function stepEnding(
  state: EndingState,
  position: { x: number; y: number; z: number },
  dt: number,
  active: boolean,
): void {
  if (!active || state.phase === "title") return;
  if (state.phase === "waiting") {
    if (
      position.z > BALLROOM.stairBottomZ ||
      position.y > 1.9 ||
      Math.abs(position.x) > BALLROOM.stairHalfWidth
    )
      return;
    state.descended = true;
    state.triggers += 1;
    state.phase = "celebrating";
    state.elapsed = 0;
    return;
  }
  state.elapsed += Math.max(0, dt);
  if (state.phase === "celebrating" && state.elapsed >= ENDING.celebrationSeconds) {
    state.phase = "fading";
    state.elapsed = 0;
  } else if (state.phase === "fading" && state.elapsed >= ENDING.fadeSeconds) state.phase = "title";
}
