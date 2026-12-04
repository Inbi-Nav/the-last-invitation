import { sound, type SampleHandle } from "../../../audio/SoundEngine";
export const FINAL_RECORDINGS: {
  applause: string | null;
  cheering: string | null;
  voices: string | null;
  welcome: string | null;
} = { applause: null, cheering: null, voices: null, welcome: null };
let handles: SampleHandle[] = [];
export function startCorridorAudio() {
  stopFinalAudio();
  sound.setAmbience("interior");
}
export function openFinalDoorAudio() {
  sound.unlock();
  sound.doorCreak();
  sound.setAmbience("victory");
}
export function startBallroomAudio() {
  sound.setAmbience("victory");
}
export function celebrateAudio() {
  sound.balloonPop();
  sound.cheer();
  for (const name of [
    FINAL_RECORDINGS.applause,
    FINAL_RECORDINGS.cheering,
    FINAL_RECORDINGS.welcome,
  ]) {
    if (!name) continue;
    const handle = sound.play(name, { gain: 0.55, bus: "sfx" });
    if (handle) handles.push(handle);
  }
}
export async function preloadFinalAudio() {
  const files = Object.values(FINAL_RECORDINGS).filter((s): s is string => typeof s === "string");
  if (files.length) await sound.preload(files);
}
export function fadeFinalAudio() {
  sound.cheerStop();
  handles.forEach((h) => h.stop(2));
  handles = [];
  sound.setAmbience("none");
}
export function stopFinalAudio() {
  sound.cheerStop();
  handles.forEach((h) => h.stop(0.3));
  handles = [];
  sound.setAmbience("none");
}
