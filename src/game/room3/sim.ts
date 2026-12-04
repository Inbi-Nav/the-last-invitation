import { HIT_PROTECTION } from "../room1/combat";
import { CLOWN_SPOTS, ORB_SPOTS, SPIKE_SPOTS, START } from "./layout";
import { distanceField, lineOfSight, slide, wall, cellOf, waypoint, type Point } from "./maze";

export const PLAYER_RADIUS = 0.26;
export const ORB_SPEED = 18;
export const ORB_LIFE = 1.3;
export const ORB_COOLDOWN = 0.55;
export const START_ORBS = 6;
export const ORBS_PER_PICKUP = 5;
export const MAX_ORBS = 20;
export const ORB_RESPAWN = 15;
export const CLOWN_HP = 8;
export const CLOWN_SPEED = 2.8;
export const GHOST_STRIKE_RANGE = 2.1;
export const WINDUP = 0.8;
const AIM = 0.8;
const RECOVER = 1.8;
const STUN = 1.3;
const STUN_GUARD = 2;
const WAKE_AFTER = 15;
const RESPAWN_GRACE = 10;
const THROW_SPEED = 8;
const THROW_EVERY = 7;
export const SPIKE_PERIOD = 4;
export const SPIKE_WARN = 2.2;
export const SPIKE_UP = 3.1;
export const CLOWN_RESPAWN = 24;
const RESPAWN_WAKE = 3;
const RESPAWN_MIN_DISTANCE = 11;
export const DAMAGE = { claw: 14, crate: 8, spikes: 10 } as const;
export type Source = keyof typeof DAMAGE;

export type GhostState = "dormant" | "hunt" | "windup" | "aim" | "recover" | "stunned" | "defeated";

export interface Ghost extends Point {
  yaw: number;
  state: GhostState;
  hp: number;
  timer: number;
  guard: number;
  throwIn: number;
  repath: number;
  respawn: number;
  field: Int32Array | null;
}
export interface Orb extends Point { y: number; vx: number; vy: number; vz: number; life: number; id: number }
export interface Thrown extends Point { vx: number; vz: number; life: number; id: number }
export interface Sim {
  time: number;
  ghost: Ghost;
  clownBeaten: boolean;
  orbs: Orb[];
  thrown: Thrown[];
  ammo: number;
  throwReady: number;
  orbReady: number[];
  axe: boolean;
  broken: boolean[];
  protectedUntil: number;
  checkpoint: Point;
  nextId: number;
}

export type SimEvent =
  | { type: "hurt"; source: Source; damage: number }
  | { type: "wake" | "windup" | "strike" | "throw" | "hit" | "defeated" | "respawn" | "spikes" | "smash" };

export function newSim(): Sim {
  return {
    time: 0,
    ghost: {
      ...CLOWN_SPOTS[0], yaw: 0, state: "dormant", hp: CLOWN_HP, timer: WAKE_AFTER,
      guard: 0, throwIn: 4, repath: 0, respawn: 0, field: null,
    },
    clownBeaten: false,
    orbs: [],
    thrown: [],
    ammo: START_ORBS,
    throwReady: 0,
    orbReady: ORB_SPOTS.map(() => 0),
    axe: false,
    broken: [false, false],
    protectedUntil: 0,
    checkpoint: START,
    nextId: 1,
  };
}

export const mazeCleared = (sim: Sim) => sim.clownBeaten;

export function throwOrb(
  sim: Sim,
  eye: { x: number; y: number; z: number },
  facing: { x: number; y: number; z: number },
): boolean {
  if (sim.ammo < 1 || sim.time < sim.throwReady) return false;
  sim.ammo--;
  sim.throwReady = sim.time + ORB_COOLDOWN;
  sim.orbs.push({
    id: sim.nextId++, x: eye.x, y: eye.y - 0.2, z: eye.z, life: ORB_LIFE,
    vx: facing.x * ORB_SPEED, vy: facing.y * ORB_SPEED, vz: facing.z * ORB_SPEED,
  });
  return true;
}

export function takeOrbs(sim: Sim, index: number): boolean {
  if (sim.time < sim.orbReady[index] || sim.ammo >= MAX_ORBS) return false;
  sim.ammo = Math.min(MAX_ORBS, sim.ammo + ORBS_PER_PICKUP);
  sim.orbReady[index] = sim.time + ORB_RESPAWN;
  return true;
}

export function breakBarricade(sim: Sim, index: number): boolean {
  if (!sim.axe || sim.broken[index]) return false;
  sim.broken[index] = true;
  return true;
}

export const spikePhase = (time: number, i: number) => (time + i * 1.3) % SPIKE_PERIOD;

export function respawn(sim: Sim) {
  if (sim.ghost.state !== "defeated") {
    const away = (p: Point) => Math.hypot(p.x - sim.checkpoint.x, p.z - sim.checkpoint.z);
    const far = CLOWN_SPOTS.reduce((best, p) => (away(p) > away(best) ? p : best));
    Object.assign(sim.ghost, far, { state: "dormant", timer: RESPAWN_GRACE, field: null, repath: 0, guard: 0, respawn: 0 });
  }
  sim.orbs = [];
  sim.thrown = [];
  sim.ammo = Math.max(sim.ammo, START_ORBS);
  sim.protectedUntil = sim.time + 3;
}

function hurt(sim: Sim, source: Source, events: SimEvent[]) {
  if (sim.time < sim.protectedUntil) return;
  sim.protectedUntil = sim.time + HIT_PROTECTION;
  events.push({ type: "hurt", source, damage: DAMAGE[source] });
}

function reviveClown(sim: Sim, player: Point, events: SimEvent[]) {
  const away = (p: Point) => Math.hypot(p.x - player.x, p.z - player.z);
  const spots = CLOWN_SPOTS.filter((p) => away(p) >= RESPAWN_MIN_DISTANCE);
  const pool = spots.length ? spots : CLOWN_SPOTS;
  const spot = pool.reduce((best, p) => (away(p) > away(best) ? p : best));
  Object.assign(sim.ghost, spot, {
    hp: CLOWN_HP, state: "dormant", timer: RESPAWN_WAKE, guard: 0,
    throwIn: 4, repath: 0, respawn: 0, field: null,
  });
  events.push({ type: "respawn" });
}

function stepGhost(sim: Sim, player: Point, dt: number, events: SimEvent[]) {
  const g = sim.ghost;
  if (g.state === "defeated") {
    g.respawn -= dt;
    if (g.respawn <= 0) reviveClown(sim, player, events);
    return;
  }
  const distance = Math.hypot(player.x - g.x, player.z - g.z);
  const sees = lineOfSight(g, player);
  g.guard = Math.max(0, g.guard - dt);
  g.timer = Math.max(0, g.timer - dt);
  const face = () => { g.yaw = Math.atan2(player.x - g.x, player.z - g.z); };

  if (g.state === "dormant" || g.state === "stunned" || g.state === "recover") {
    if (g.timer === 0) {
      if (g.state === "dormant") events.push({ type: "wake" });
      if (g.state === "stunned") g.guard = STUN_GUARD;
      g.state = "hunt";
    }
    return;
  }
  if (g.state === "windup") {
    face();
    if (g.timer > 0) return;
    events.push({ type: "strike" });
    if (distance <= GHOST_STRIKE_RANGE + 0.2 && sees) hurt(sim, "claw", events);
    g.state = "recover";
    g.timer = RECOVER;
    return;
  }
  if (g.state === "aim") {
    face();
    if (g.timer > 0) return;
    const d = distance || 1;
    sim.thrown.push({
      id: sim.nextId++, x: g.x, z: g.z, life: 2.5,
      vx: ((player.x - g.x) / d) * THROW_SPEED, vz: ((player.z - g.z) / d) * THROW_SPEED,
    });
    events.push({ type: "throw" });
    g.state = "hunt";
    g.throwIn = THROW_EVERY;
    return;
  }

  g.throwIn -= dt;
  if (distance <= GHOST_STRIKE_RANGE && sees) {
    g.state = "windup";
    g.timer = WINDUP;
    events.push({ type: "windup" });
    return;
  }
  if (g.throwIn <= 0 && sees && distance > 4 && distance < 14) {
    g.state = "aim";
    g.timer = AIM;
    events.push({ type: "windup" });
    return;
  }
  g.repath -= dt;
  if (!g.field || g.repath <= 0) {
    g.field = distanceField(player);
    g.repath = 0.4;
  }
  const target = distance < 3 && sees ? player : waypoint(g.field, g);
  const dx = target.x - g.x, dz = target.z - g.z;
  const length = Math.hypot(dx, dz);
  if (length < 0.02) return;
  const step = Math.min(length, CLOWN_SPEED * dt);
  const next = slide(g, { x: g.x + (dx / length) * step, z: g.z + (dz / length) * step }, 0.28);
  g.x = next.x;
  g.z = next.z;
  g.yaw = Math.atan2(dx, dz);
}

function orbHits(sim: Sim, o: Orb, events: SimEvent[]) {
  if (wall(cellOf(o.x), cellOf(o.z)) || o.y < 0 || o.y > 5) return true;
  const near = (p: Point, r: number) => Math.hypot(p.x - o.x, p.z - o.z) < r && o.y < 2.8;
  const g = sim.ghost;
  if (g.state !== "dormant" && g.state !== "defeated" && near(g, 0.85)) {
    g.hp--;
    if (g.hp <= 0) {
      g.state = "defeated";
      g.respawn = CLOWN_RESPAWN;
      g.field = null;
      sim.clownBeaten = true;
      sim.thrown = [];
      events.push({ type: "defeated" });
    } else {
      if (g.guard === 0 && g.state !== "stunned") {
        g.state = "stunned";
        g.timer = STUN;
      }
      events.push({ type: "hit" });
    }
    return true;
  }
  const crate = sim.thrown.find((t) => Math.hypot(t.x - o.x, t.z - o.z) < 0.7);
  if (crate) {
    crate.life = 0;
    events.push({ type: "smash" });
    return true;
  }
  return false;
}

export function stepSim(sim: Sim, player: Point, dt: number): SimEvent[] {
  const events: SimEvent[] = [];
  const before = sim.time;
  sim.time += dt;
  stepGhost(sim, player, dt, events);

  sim.orbs = sim.orbs.filter((o) => {
    o.life -= dt;
    for (let i = 0; i < 4; i++) {
      o.x += (o.vx * dt) / 4;
      o.y += (o.vy * dt) / 4;
      o.z += (o.vz * dt) / 4;
      if (orbHits(sim, o, events)) return false;
    }
    return o.life > 0;
  });

  sim.thrown = sim.thrown.filter((t) => {
    t.life -= dt;
    t.x += t.vx * dt;
    t.z += t.vz * dt;
    if (t.life <= 0 || wall(cellOf(t.x), cellOf(t.z))) return false;
    if (Math.hypot(t.x - player.x, t.z - player.z) < 0.65) {
      hurt(sim, "crate", events);
      return false;
    }
    return true;
  });

  SPIKE_SPOTS.forEach((spot, i) => {
    const phase = spikePhase(sim.time, i);
    const close = Math.hypot(spot.x - player.x, spot.z - player.z);
    if (phase >= SPIKE_UP && spikePhase(before, i) < SPIKE_UP && close < 9) events.push({ type: "spikes" });
    if (phase >= SPIKE_UP && close < 1) hurt(sim, "spikes", events);
  });

  return events;
}
