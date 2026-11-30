import { progress } from "../progress/store";
import { CLOWN_MAX_HP, PUNCH_DAMAGE, takeHit } from "./combat";
export type Room1Status =
  | "loading"
  | "waiting"
  | "intro"
  | "fighting"
  | "gameover"
  | "victory";

export interface Room1State {
  status: Room1Status;
  protectedUntil: number;
  hits: number;
  clownHp: number;
  clownHits: number;
  popped: number;
  line: string;
  inReach: boolean;
  run: number;
}

const initial = (run: number): Room1State => ({
  status: "loading",
  protectedUntil: 0,
  hits: 0,
  clownHp: CLOWN_MAX_HP,
  clownHits: 0,
  popped: 0,
  line: "",
  inReach: false,
  run,
});

let state = initial(0);
const listeners = new Set<() => void>();

function set(patch: Partial<Room1State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const room1 = {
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
    if (state.status === "loading") set({ status: "waiting" });
  },
  reveal() {
    if (state.status === "waiting") set({ status: "intro" });
  },
  engage() {
    if (state.status === "intro") set({ status: "fighting" });
  },
  hit(now: number): boolean {
    if (state.status !== "fighting") return false;
    const next = takeHit(
      { hp: progress.get().hp, protectedUntil: state.protectedUntil },
      now,
    );
    if (!next.took) return false;
    progress.setHp(next.hp);
    set({
      protectedUntil: next.protectedUntil,
      hits: state.hits + 1,
      status: next.hp <= 0 ? "gameover" : "fighting",
      inReach: next.hp > 0 && state.inReach,
    });
    return true;
  },
  punchClown(damage = PUNCH_DAMAGE): boolean {
    if (state.status !== "fighting") return false;
    const clownHp = Math.max(0, state.clownHp - damage);
    set({
      clownHp,
      clownHits: state.clownHits + 1,
      status: clownHp === 0 ? "victory" : "fighting",
      inReach: clownHp > 0 && state.inReach,
    });
    return true;
  },
  reach(inReach: boolean) {
    if (state.inReach !== inReach) set({ inReach });
  },
  pop() {
    set({ popped: state.popped + 1 });
  },
  say(line: string) {
    if (state.line !== line) set({ line });
  },
};
