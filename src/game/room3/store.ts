import { progress } from "../progress/store";
import { CLOWN_HP, START_ORBS } from "./sim";

export type Room3Status =
  | "loading" | "playing" | "gameover"
  | "locked" 
  | "inserting" | "opening";
export const LOCKS = ["blocks", "runes", "sudoku"] as const;
export type Room3Panel = (typeof LOCKS)[number] | "chest";

export type Room3Focus = "axe" | "barricade" | "door" | "key" | null;

export interface Room3Tally {
  ammo: number;
  axe: boolean;
  ghosts: number;
  clownHp: number;
  awake: boolean;
}

export interface Room3State extends Room3Tally {
  status: Room3Status;
  lockSolved: boolean;
  panel: Room3Panel | null;
  stage: number;
  chestOpen: boolean;
  focus: Room3Focus;
  note: string;
  banner: string;
  hits: number;
  retry: number;
}

const initial = (): Room3State => ({
  status: "loading", lockSolved: false, panel: null, stage: 0, chestOpen: false,
  focus: null, note: "", banner: "",
  hits: 0, retry: 0, ammo: START_ORBS, axe: false, ghosts: 0, clownHp: CLOWN_HP, awake: false,
});

let state = initial();
const listeners = new Set<() => void>();

function set(patch: Partial<Room3State>) {
  const changed = (Object.keys(patch) as Array<keyof Room3State>).some((k) => state[k] !== patch[k]);
  if (!changed) return;
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const room3 = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  reset() {
    state = initial();
    listeners.forEach((l) => l());
  },
  ready() {
    if (state.status === "loading") set({ status: "playing" });
  },
  hurt(damage: number) {
    if (state.status !== "playing" && state.status !== "locked") return;
    progress.setHp(progress.get().hp - damage);
    const dead = progress.get().hp <= 0;
    set({ hits: state.hits + 1, ...(dead ? { status: "gameover", panel: null, focus: null } : {}) });
  },
  retry() {
    if (state.status !== "gameover") return;
    progress.restoreHealth();
    set({ status: state.lockSolved ? "locked" : "playing", retry: state.retry + 1, hits: 0, note: "", banner: "" });
  },
  tally(tally: Room3Tally) {
    set(tally);
  },
  open() {
    if (state.status === "playing") set({ panel: LOCKS[state.stage], focus: null });
  },
  openChest() {
    if (state.status === "playing" && !state.chestOpen) set({ panel: "chest", focus: null });
  },
  solveChest() {
    if (state.panel === "chest") set({ chestOpen: true, panel: null });
  },
  passLock() {
    if (state.status !== "playing" || state.stage >= LOCKS.length - 1) return;
    set({ stage: state.stage + 1, panel: LOCKS[state.stage + 1] });
  },
  close() {
    set({ panel: null });
  },
  solveLock() {
    if (state.status === "playing") set({ lockSolved: true, stage: LOCKS.length, status: "locked", panel: null });
  },
  insertKey(): boolean {
    if (state.status !== "locked" || !progress.get().bag.specialKey) return false;
    set({ status: "inserting", focus: null });
    return true;
  },
  openDoor() {
    if (state.status === "inserting") set({ status: "opening" });
  },
  look(focus: Room3Focus) {
    set({ focus });
  },
  note(note: string) {
    set({ note });
  },
  banner(banner: string) {
    set({ banner });
  },
};
