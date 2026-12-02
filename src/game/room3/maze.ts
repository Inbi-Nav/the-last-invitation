import { MAZE_ROWS } from "./mazeGrid";

export const MAZE_SCALE = 22;
export const MAZE_FLOOR = 0.06;
export const GRID = MAZE_ROWS.length;
export const HALF = 0.96 * MAZE_SCALE;
export const CELL = (HALF * 2) / GRID;

export interface Point { x: number; z: number }

export const cellOf = (v: number) => Math.floor((v + HALF) / CELL);
export const centreOf = (i: number) => -HALF + (i + 0.5) * CELL;
export const wall = (col: number, row: number) =>
  col < 0 || row < 0 || col >= GRID || row >= GRID || MAZE_ROWS[row][col] === "#";

export function isFree(x: number, z: number, radius: number) {
  for (let row = cellOf(z - radius); row <= cellOf(z + radius); row++)
    for (let col = cellOf(x - radius); col <= cellOf(x + radius); col++) {
      if (!wall(col, row)) continue;
      const left = -HALF + col * CELL, top = -HALF + row * CELL;
      const dx = x - Math.min(left + CELL, Math.max(left, x));
      const dz = z - Math.min(top + CELL, Math.max(top, z));
      if (dx * dx + dz * dz < radius * radius) return false;
    }
  return true;
}

export function slide(from: Point, to: Point, radius: number): Point {
  if (isFree(to.x, to.z, radius)) return { x: to.x, z: to.z };
  if (isFree(to.x, from.z, radius)) return { x: to.x, z: from.z };
  if (isFree(from.x, to.z, radius)) return { x: from.x, z: to.z };
  return { x: from.x, z: from.z };
}

export function lineOfSight(a: Point, b: Point) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const steps = Math.ceil(Math.hypot(dx, dz) / (CELL * 0.5));
  for (let i = 1; i < steps; i++)
    if (wall(cellOf(a.x + (dx * i) / steps), cellOf(a.z + (dz * i) / steps))) return false;
  return true;
}

export const BODY = 0.34;
let open: Uint8Array | null = null;
function walkable() {
  if (!open) {
    open = new Uint8Array(GRID * GRID);
    for (let row = 0; row < GRID; row++)
      for (let col = 0; col < GRID; col++)
        open[row * GRID + col] = isFree(centreOf(col), centreOf(row), BODY) ? 1 : 0;
  }
  return open;
}

export function nearestWalkable(p: Point): Point {
  const cells = walkable();
  const c0 = cellOf(p.x), r0 = cellOf(p.z);
  for (let ring = 0; ring < GRID; ring++) {
    let best: Point | null = null, bd = Infinity;
    for (let row = r0 - ring; row <= r0 + ring; row++)
      for (let col = c0 - ring; col <= c0 + ring; col++) {
        if (Math.max(Math.abs(row - r0), Math.abs(col - c0)) !== ring) continue;
        if (row < 0 || col < 0 || row >= GRID || col >= GRID || !cells[row * GRID + col]) continue;
        const q = { x: centreOf(col), z: centreOf(row) };
        const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
        if (d < bd) { bd = d; best = q; }
      }
    if (best) return best;
  }
  return p;
}

const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

export function distanceField(target: Point): Int32Array {
  const cells = walkable();
  const field = new Int32Array(GRID * GRID).fill(-1);
  const goal = nearestWalkable(target);
  const queue = new Int32Array(GRID * GRID);
  let head = 0, tail = 0;
  queue[tail++] = cellOf(goal.z) * GRID + cellOf(goal.x);
  field[queue[0]] = 0;
  while (head < tail) {
    const at = queue[head++];
    const row = Math.floor(at / GRID), col = at % GRID;
    for (const [dc, dr] of STEPS) {
      const c = col + dc, r = row + dr;
      if (c < 0 || r < 0 || c >= GRID || r >= GRID) continue;
      const next = r * GRID + c;
      if (field[next] >= 0 || !cells[next]) continue;
      if (dc && dr && (!cells[row * GRID + c] || !cells[r * GRID + col])) continue;
      field[next] = field[at] + 1;
      queue[tail++] = next;
    }
  }
  return field;
}

export function route(field: Int32Array, from: Point, limit = 400): Point[] {
  const start = nearestWalkable(from);
  let col = cellOf(start.x), row = cellOf(start.z);
  const points: Point[] = [start];
  for (let i = 0; i < limit; i++) {
    const here = field[row * GRID + col];
    if (here <= 0) break;
    let best = here, bc = col, br = row;
    for (const [dc, dr] of STEPS) {
      const c = col + dc, r = row + dr;
      if (c < 0 || r < 0 || c >= GRID || r >= GRID) continue;
      const v = field[r * GRID + c];
      if (v >= 0 && v < best) { best = v; bc = c; br = r; }
    }
    if (best === here) break;
    col = bc; row = br;
    points.push({ x: centreOf(col), z: centreOf(row) });
  }
  return points;
}

export function waypoint(field: Int32Array, from: Point): Point {
  const points = route(field, from, 8);
  for (let i = points.length - 1; i > 0; i--) {
    const p = points[i];
    const clear = [0.25, 0.5, 0.75, 1].every((t) =>
      isFree(from.x + (p.x - from.x) * t, from.z + (p.z - from.z) * t, BODY - 0.02),
    );
    if (clear) return p;
  }
  return points[1] ?? points[0];
}
