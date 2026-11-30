/** Health and equipment bag shared by every room. The bag is kept in localStorage. */
export const MAX_HP = 100;
const KEY = "tli-progress";

export interface Bag {
  potions: number;
  roomKey: boolean;
  note: boolean;
  specialKey: boolean;
}

/** One-time rewards. A claimed reward can never be collected again. */
export type Claim =
  | "chestOpened"
  | "potion"
  | "key"
  | "note"
  | "riddleSolved"
  | "room2Potions"
  | "specialKey"
  | "room2Cleared";

export interface Progress {
  hp: number;
  bag: Bag;
  claimed: Partial<Record<Claim, boolean>>;
}

const emptyBag = (): Bag => ({ potions: 0, roomKey: false, note: false, specialKey: false });

export function parseProgress(raw: string | null): Progress {
  const fresh: Progress = { hp: MAX_HP, bag: emptyBag(), claimed: {} };
  if (!raw) return fresh;
  try {
    const data = JSON.parse(raw) as { bag?: Partial<Bag>; claimed?: Progress["claimed"] };
    const potions = Number(data.bag?.potions);
    return {
      hp: MAX_HP,
      bag: {
        potions: Number.isFinite(potions) ? Math.max(0, Math.floor(potions)) : 0,
        roomKey: data.bag?.roomKey === true,
        note: data.bag?.note === true,
        specialKey: data.bag?.specialKey === true,
      },
      claimed: typeof data.claimed === "object" && data.claimed ? { ...data.claimed } : {},
    };
  } catch {
    return fresh;
  }
}

function load() {
  try {
    return parseProgress(localStorage.getItem(KEY));
  } catch {
    return parseProgress(null);
  }
}

let state = load();
const listeners = new Set<() => void>();

function set(patch: Partial<Progress>) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify({ bag: state.bag, claimed: state.claimed }));
  } catch {}
  listeners.forEach((l) => l());
}

const claim = (name: Claim) => ({ ...state.claimed, [name]: true });

export const progress = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  setHp(hp: number) {
    const next = Math.min(MAX_HP, Math.max(0, Math.round(hp)));
    if (next !== state.hp) set({ hp: next });
  },
  restoreHealth() {
    progress.setHp(MAX_HP);
  },
  /** The potion in the Room 1 chest: drink it at once or put it in the bag. */
  takePotion(drinkNow: boolean): boolean {
    if (state.claimed.potion) return false;
    set({
      hp: drinkNow ? MAX_HP : state.hp,
      bag: drinkNow ? state.bag : { ...state.bag, potions: state.bag.potions + 1 },
      claimed: claim("potion"),
    });
    return true;
  },
  takeKey(): boolean {
    if (state.claimed.key) return false;
    set({ bag: { ...state.bag, roomKey: true }, claimed: claim("key") });
    return true;
  },
  takeNote(): boolean {
    if (state.claimed.note) return false;
    set({ bag: { ...state.bag, note: true }, claimed: claim("note") });
    return true;
  },
  mark(name: "chestOpened" | "riddleSolved" | "room2Cleared") {
    if (!state.claimed[name]) set({ claimed: claim(name) });
  },
  takeRoom2Potions(count: number): boolean {
    if (state.claimed.room2Potions) return false;
    set({
      bag: { ...state.bag, potions: state.bag.potions + count },
      claimed: claim("room2Potions"),
    });
    return true;
  },
  /** Reserved for a future level: nothing reads it to unlock anything yet. */
  takeSpecialKey(): boolean {
    if (state.claimed.specialKey) return false;
    set({ bag: { ...state.bag, specialKey: true }, claimed: claim("specialKey") });
    return true;
  },
  drinkPotion(): boolean {
    if (state.bag.potions < 1 || state.hp >= MAX_HP || state.hp <= 0) return false;
    set({ hp: MAX_HP, bag: { ...state.bag, potions: state.bag.potions - 1 } });
    return true;
  },
  /** Forget every collected item and reward. */
  wipe() {
    set(parseProgress(null));
  },
};

export const room2Unlocked = (p: Progress) => Boolean(p.bag.roomKey && p.claimed.riddleSolved);
