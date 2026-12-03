export interface GameDebug {
  snapshot: () => unknown;
  position: () => { x: number; y: number; z: number };
  walk: (seconds: number) => void;
  sim: (seconds: number) => void;
  openDoor: () => void;
  ending: () => unknown;
}
declare global {
  interface Window {
    __game?: GameDebug;
  }
}
