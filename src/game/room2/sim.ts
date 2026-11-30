/** The obstacle course: car, hazards and waves. No rendering in here. */
import { newCar, stepCar, type Car, type Input } from "./drive";
import { LANES, MAX_R, MIN_R, START_ANGLE, clamp, heading, spot } from "./track";
import { WAVES, planRow, type HazardKind } from "./waves";

export const SPAWN_AHEAD = 2.1;
export const REMOVE_BEHIND = 1.1;
export const BREATHER = 2.6;
export const FALL_FROM = 9;
export const FALL_TIME = 0.8;
const FALL_TRIGGER = 1.35;
const CAR_CIRCLE = 0.62;
const CAR_OFFSET = 0.72;
export const ARM = 1.15;

export interface Hazard {
  id: number;
  kind: HazardKind;
  angle: number;
  r: number;
  home: number;
  /** Height above the floor (falling hazards). */
  y: number;
  /** Seconds since it appeared. */
  age: number;
  /** Seconds since a falling hazard started to drop, or -1. */
  fall: number;
  /** Rotation of the turnstile arms. */
  turn: number;
  /** Seconds since the car struck it, or -1. */
  struck: number;
}

export interface Sim {
  car: Car;
  hazards: Hazard[];
  wave: number;
  waveStart: number;
  /** Furthest angle reached; reversing never counts twice. */
  best: number;
  nextRow: number;
  free: number;
  breather: number;
  started: boolean;
  done: boolean;
  nextId: number;
}

export type SimEvent =
  | { type: "hit"; kind: HazardKind; id: number }
  | { type: "wave"; wave: number }
  | { type: "falling" }
  | { type: "landed" }
  | { type: "ghost" }
  | { type: "victory" };

export function newSim(): Sim {
  return {
    car: newCar(START_ANGLE), hazards: [], wave: 0, waveStart: START_ANGLE, best: START_ANGLE,
    nextRow: START_ANGLE + 2.4, free: 1, breather: 0, started: false, done: false, nextId: 1,
  };
}

export const waveEnd = (sim: Sim) => sim.waveStart + WAVES[sim.wave].laps * Math.PI * 2;
export const waveProgress = (sim: Sim) =>
  clamp((sim.best - sim.waveStart) / (waveEnd(sim) - sim.waveStart), 0, 1);

const pointToSegment = (px: number, pz: number, ax: number, az: number, bx: number, bz: number) => {
  const dx = bx - ax, dz = bz - az;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
};

const SIZE: Record<HazardKind, number> = {
  barrel: 0.6, crates: 0.7, barricade: 0.75, junk: 0.7, spikes: 0.7,
  ghost: 0.55, roller: 0.6, falling: 0.7, turnstile: 0.25,
};

export function touches(car: Car, hazard: Hazard) {
  if (hazard.kind === "falling" && (hazard.fall < 0 || hazard.y > 1.5)) return false;
  const centre = spot(car.angle, car.r);
  const forward = heading(car.angle, car.offset);
  const at = spot(hazard.angle, hazard.r);
  return [-CAR_OFFSET, CAR_OFFSET].some((along) => {
    const x = centre.x + forward.x * along, z = centre.z + forward.z * along;
    if (hazard.kind === "turnstile") {
      const ax = Math.cos(hazard.turn) * ARM, az = Math.sin(hazard.turn) * ARM;
      return (
        pointToSegment(x, z, at.x - ax, at.z - az, at.x + ax, at.z + az) < CAR_CIRCLE + SIZE.turnstile
      );
    }
    return Math.hypot(x - at.x, z - at.z) < CAR_CIRCLE + SIZE[hazard.kind];
  });
}

function spawnRows(sim: Sim, random: () => number) {
  const wave = WAVES[sim.wave];
  while (sim.nextRow - sim.car.angle < SPAWN_AHEAD && sim.nextRow < waveEnd(sim)) {
    const row = planRow(wave, sim.free, random);
    sim.free = row.free;
    for (const { kind, lane } of row.hazards) {
      sim.hazards.push({
        id: sim.nextId++, kind, angle: sim.nextRow, r: LANES[lane], home: LANES[lane],
        y: kind === "falling" ? FALL_FROM : 0, age: 0, fall: -1, turn: random() * Math.PI, struck: -1,
      });
    }
    sim.nextRow += wave.gap;
  }
}

/** Advances the course. `sim` is updated in place. */
export function stepSim(sim: Sim, input: Input, dt: number, random: () => number = Math.random) {
  const events: SimEvent[] = [];
  if (sim.done) {
    sim.car = stepCar(sim.car, { throttle: 0, steer: 0, brake: true }, dt, 0);
    return events;
  }
  const wave = WAVES[sim.wave];
  sim.car = stepCar(sim.car, input, dt, wave.maxSpeed);
  // The course begins with the first press of the accelerator.
  if (!sim.started) {
    if (sim.car.speed <= 0.5) return events;
    sim.started = true;
    events.push({ type: "wave", wave: 0 });
  }
  sim.best = Math.max(sim.best, sim.car.angle);

  if (sim.breather > 0) {
    sim.breather = Math.max(0, sim.breather - dt);
    if (sim.breather === 0) {
      sim.waveStart = sim.best;
      sim.nextRow = sim.car.angle + 2;
      events.push({ type: "wave", wave: sim.wave });
    }
  } else if (sim.best >= waveEnd(sim)) {
    sim.hazards = [];
    if (sim.wave === WAVES.length - 1) {
      sim.done = true;
      events.push({ type: "victory" });
      return events;
    }
    sim.wave++;
    sim.waveStart = sim.best;
    sim.breather = BREATHER;
  } else {
    spawnRows(sim, random);
  }

  for (const hazard of sim.hazards) {
    hazard.age += dt;
    if (hazard.struck >= 0) {
      hazard.struck += dt;
      continue;
    }
    const gap = hazard.angle - sim.car.angle;
    if (hazard.kind === "ghost") {
      const before = Math.sin((hazard.age - dt) * 2.2 + hazard.id);
      const sway = Math.sin(hazard.age * 2.2 + hazard.id);
      hazard.r = clamp(hazard.home + sway * 1.3, MIN_R, MAX_R);
      if (gap > 0 && gap < 0.8 && before < 0 && sway >= 0) events.push({ type: "ghost" });
    } else if (hazard.kind === "roller") {
      hazard.angle -= 0.2 * dt;
    } else if (hazard.kind === "turnstile") {
      hazard.turn += 2.1 * dt;
    } else if (hazard.kind === "falling") {
      if (hazard.fall < 0 && gap < FALL_TRIGGER) {
        hazard.fall = 0;
        events.push({ type: "falling" });
      } else if (hazard.fall >= 0 && hazard.y > 0) {
        hazard.fall += dt;
        hazard.y = Math.max(0, FALL_FROM * (1 - (hazard.fall / FALL_TIME) ** 2));
        if (hazard.y === 0) events.push({ type: "landed" });
      }
    }
    if (touches(sim.car, hazard)) {
      hazard.struck = 0;
      sim.car = { ...sim.car, speed: sim.car.speed * 0.4 };
      events.push({ type: "hit", kind: hazard.kind, id: hazard.id });
    }
  }
  sim.hazards = sim.hazards.filter(
    (h) => sim.car.angle - h.angle < REMOVE_BEHIND && h.struck < 0.7,
  );
  return events;
}
