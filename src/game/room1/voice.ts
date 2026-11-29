import { sound, type SampleHandle } from "../../audio/SoundEngine";
import { LINES, type LineId } from "./lines";
import { room1 } from "./store";

export const PRIORITY = { taunt: 1, story: 2, final: 3 } as const;

let current: SampleHandle | null = null;
let priority = 0;
let busyUntil = 0;
let subtitleTimer = 0;

export function say(id: LineId | "laugh1" | "laugh2", level: number = PRIORITY.taunt) {
  const now = performance.now();
  if (now < busyUntil && level < priority) return 0;
  current?.stop();
  current = sound.play(id, { gain: 0.95 });

  const text = id in LINES ? LINES[id as LineId] : "";
  const seconds = current?.duration ?? (text ? 1.2 + text.length * 0.06 : 2.5);
  priority = level;
  busyUntil = now + seconds * 1000;
  sound.duck(seconds);

  window.clearTimeout(subtitleTimer);
  room1.say(text);
  if (text) subtitleTimer = window.setTimeout(() => room1.say(""), seconds * 1000 + 400);
  return seconds;
}

export function hush() {
  current?.stop(0.12);
  current = null;
  priority = 0;
  busyUntil = 0;
  window.clearTimeout(subtitleTimer);
  room1.say("");
}

export const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
