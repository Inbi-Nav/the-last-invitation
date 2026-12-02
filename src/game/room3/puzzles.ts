export interface Sudoku {
  given: readonly number[];
}

export const SUDOKUS: Sudoku[] = [
  { given: [1, 2, 0, 4, 0, 4, 1, 0, 0, 1, 4, 0, 4, 0, 0, 1] },
  { given: [0, 2, 0, 4, 3, 0, 1, 0, 0, 1, 0, 3, 4, 0, 2, 0] },
  { given: [3, 0, 4, 0, 0, 1, 0, 2, 2, 0, 1, 0, 0, 4, 0, 3] },
];

const GROUPS: number[][] = [0, 1, 2, 3].flatMap((i) => {
  const corner = (i < 2 ? 0 : 8) + (i % 2) * 2;
  return [
    [0, 1, 2, 3].map((n) => i * 4 + n),
    [0, 1, 2, 3].map((n) => n * 4 + i),
    [corner, corner + 1, corner + 4, corner + 5],
  ];
});

export function clashes(cells: readonly number[]): Set<number> {
  const bad = new Set<number>();
  for (const group of GROUPS)
    for (const a of group)
      for (const b of group)
        if (a !== b && cells[a] && cells[a] === cells[b]) bad.add(a);
  return bad;
}

export const solved = (cells: readonly number[]) =>
  cells.every((v) => v >= 1 && v <= 4) && clashes(cells).size === 0;


export const MINI_MAZE = [
  "S..#.....",
  "##.#.###.",
  "...#...#.",
  ".#####.#.",
  ".#.....#.",
  ".#.###.#.",
  "...#...#.",
  ".###.#.#.",
  ".....#..G",
];

export interface Square { row: number; col: number }
export type Direction = "up" | "down" | "left" | "right";

const TURNS: Record<Direction, readonly [number, number]> = {
  up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1],
};

export function mazeStep(from: Square, direction: Direction): Square {
  const [dr, dc] = TURNS[direction];
  const row = from.row + dr, col = from.col + dc;
  const tile = MINI_MAZE[row]?.[col];
  return tile && tile !== "#" ? { row, col } : from;
}

export const atLatch = ({ row, col }: Square) => MINI_MAZE[row][col] === "G";
export const BOARD = 6;
export interface Block { row: number; col: number; length: number; across: boolean }

export const BLOCKS: readonly Block[] = [
  { row: 2, col: 1, length: 2, across: true },
  { row: 0, col: 3, length: 3, across: false },
  { row: 3, col: 2, length: 3, across: true },
  { row: 1, col: 5, length: 3, across: false },
  { row: 3, col: 0, length: 2, across: false },
  { row: 5, col: 0, length: 2, across: true },
  { row: 0, col: 0, length: 2, across: true },
];

export const cellsOf = (b: Block) =>
  Array.from({ length: b.length }, (_, i) =>
    b.across ? b.row * BOARD + b.col + i : (b.row + i) * BOARD + b.col,
  );

export function slideBlock(blocks: readonly Block[], index: number, cell: number): Block[] | null {
  const block = blocks[index];
  const row = Math.floor(cell / BOARD), col = cell % BOARD;
  if (block.across ? row !== block.row : col !== block.col) return null;
  const target = block.across ? col : row;
  const start = block.across ? block.col : block.row;
  const end = start + block.length - 1;
  if (target >= start && target <= end) return null;
  const next = target < start ? target : target - block.length + 1;
  const taken = new Set(blocks.flatMap((b, i) => (i === index ? [] : cellsOf(b))));
  for (let at = Math.min(start, next); at <= Math.max(start, next); at++) {
    const moved = block.across ? { ...block, col: at } : { ...block, row: at };
    if (cellsOf(moved).some((c) => taken.has(c))) return null;
  }
  return blocks.map((b, i) =>
    i === index ? (b.across ? { ...b, col: next } : { ...b, row: next }) : b,
  );
}

export const blocksSolved = (blocks: readonly Block[]) => blocks[0].col + blocks[0].length === BOARD;


export const RUNES = ["☽", "✦", "☠", "♜"] as const;
export const RUNE_COUNT = 4;

export const newSequence = (random: () => number = Math.random) =>
  Array.from({ length: RUNE_COUNT }, () => Math.floor(random() * RUNES.length));
