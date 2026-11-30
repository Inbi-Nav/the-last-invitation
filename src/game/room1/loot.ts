/** Treasure chest and Room 2 doorway state shared by the 3D room and the HUD. */
export type Focus = "chest" | "door" | null;

export const CHEST_DELAY = 3.2;
export const CHEST_REACH = 2;
export const CHEST_RADIUS = 0.8;
export const DOOR_REACH = 1.9;
export const DOOR_SPOT = { x: -0.4, z: 5.5 };

const CHEST_SPOTS: Array<[number, number]> = [
  [0, -1.2], [-2.2, 1.2], [1.9, -1.9], [0, 1.7],
];

/** A clear patch of floor away from both the fallen clown and the player. */
export function chestSpot(clown: { x: number; z: number } | null, player: { x: number; z: number }) {
  const clearance = ([x, z]: [number, number]) =>
    Math.min(
      clown ? Math.hypot(x - clown.x, z - clown.z) : Infinity,
      Math.hypot(x - player.x, z - player.z),
    );
  return (
    CHEST_SPOTS.find((s) => clearance(s) >= 1.7) ??
    CHEST_SPOTS.reduce((best, s) => (clearance(s) > clearance(best) ? s : best))
  );
}

/** Is the player close enough to the target and roughly facing it? */
export function canUse(
  px: number, pz: number, fx: number, fz: number,
  tx: number, tz: number, reach: number,
) {
  const dx = tx - px, dz = tz - pz;
  const distance = Math.hypot(dx, dz);
  const facing = Math.hypot(fx, fz);
  if (distance > reach || facing < 1e-6) return false;
  return distance < 0.6 || (dx * fx + dz * fz) / (distance * facing) > 0.5;
}

export interface LootState {
  focus: Focus;
  panel: boolean;
}

let state: LootState = { focus: null, panel: false };
const listeners = new Set<() => void>();

function set(patch: Partial<LootState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const loot = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  look(focus: Focus) {
    if (state.focus !== focus) set({ focus });
  },
  open() {
    if (!state.panel) set({ panel: true, focus: null });
  },
  close() {
    if (state.panel) set({ panel: false });
  },
  reset() {
    set({ focus: null, panel: false });
  },
};
