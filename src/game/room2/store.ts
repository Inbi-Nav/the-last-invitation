import { takeHit } from "../room1/combat";
import { progress } from "../progress/store";

export type Room2Status =
  | "loading" | "approach" | "entering" | "ready" | "driving" | "gameover"
  | "victory" | "exiting" | "onfoot" | "leaving";
export type Room2Focus = "enter" | "leave" | "potions" | "specialKey" | "door" | null;

export interface Room2State {
  status: Room2Status;
  wave: number;
  progress: number;
  speed: number;
  hits: number;
  protectedUntil: number;
  banner: string;
  focus: Room2Focus;
  note: string;
  run: number;
  chaseView: boolean;
}

const initial = (run: number): Room2State => ({
  status: "loading", wave: 0, progress: 0, speed: 0, hits: 0, protectedUntil: 0,
  banner: "", focus: null, note: "", run, chaseView: false,
});

let state = initial(0);
const listeners = new Set<() => void>();

function set(patch: Partial<Room2State>) {
  const changed = (Object.keys(patch) as Array<keyof Room2State>).some((k) => state[k] !== patch[k]);
  if (!changed) return;
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const room2 = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  reset() {
    state = initial(state.run + 1);
    listeners.forEach((l) => l());
  },
  ready() {
    if (state.status === "loading") set({ status: "approach" });
  },
  retry() {
    if (state.status === "loading") set({ status: "ready" });
  },
  board() {
    if (state.status === "approach") set({ status: "entering", focus: null });
  },
  seated() {
    if (state.status === "entering") set({ status: "ready" });
  },
  toggleView() {
    set({ chaseView: !state.chaseView });
  },
  start() {
    if (state.status === "ready") set({ status: "driving" });
  },
  dash(wave: number, done: number, speed: number) {
    set({ wave, progress: Math.round(done * 100) / 100, speed: Math.round(Math.abs(speed) * 6) });
  },
  hit(now: number, damage: number): boolean {
    if (state.status !== "driving") return false;
    const next = takeHit({ hp: progress.get().hp, protectedUntil: state.protectedUntil }, now, damage);
    if (!next.took) return false;
    progress.setHp(next.hp);
    set({
      protectedUntil: next.protectedUntil,
      hits: state.hits + 1,
      status: next.hp <= 0 ? "gameover" : "driving",
    });
    return true;
  },
  win() {
    if (state.status === "driving") set({ status: "victory", banner: "" });
  },
  leaveCar() {
    if (state.status === "victory") set({ status: "exiting", focus: null });
  },
  stoodUp() {
    if (state.status === "exiting") set({ status: "onfoot" });
  },
  leaveRoom() {
    if (state.status === "onfoot") set({ status: "leaving", focus: null });
  },
  banner(banner: string) {
    set({ banner });
  },
  look(focus: Room2Focus) {
    set({ focus });
  },
  note(note: string) {
    set({ note });
  },
};
