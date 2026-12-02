import { useEffect, useState } from "react";
import { sound } from "../../../audio/SoundEngine";
import {
  BLOCKS, BOARD, MINI_MAZE, RUNES, RUNE_COUNT, SUDOKUS,
  atLatch, blocksSolved, cellsOf, clashes, mazeStep, newSequence, slideBlock, solved,
  type Direction, type Square,
} from "../../../game/room3/puzzles";
import { room3 } from "../../../game/room3/store";
import PuzzleFrame from "../PuzzleFrame";
import frame from "../PuzzleFrame.module.css";
import styles from "./Room3Hud.module.css";

const close = () => room3.close();

const KEYS: Record<string, Direction> = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  KeyW: "up", KeyS: "down", KeyA: "left", KeyD: "right",
};
const ARROWS: Array<[Direction, string]> = [["left", "◀"], ["up", "▲"], ["down", "▼"], ["right", "▶"]];

export function ChestPanel() {
  const [at, setAt] = useState<Square>({ row: 0, col: 0 });

  const move = (direction: Direction) => {
    const next = mazeStep(at, direction);
    if (next === at) return;
    setAt(next);
    if (atLatch(next)) {
      sound.solved();
      room3.solveChest();
    } else sound.click();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const direction = KEYS[e.code];
      if (!direction) return;
      e.preventDefault();
      move(direction);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <PuzzleFrame
      title="The Axe Box"
      clues={["Lead the red spark to the golden latch.", "Use the arrows or W A S D."]}
      onClose={close}
    >
      <div className={styles.minimaze} aria-label={`Spark at row ${at.row + 1}, column ${at.col + 1}`}>
        {MINI_MAZE.flatMap((line, row) =>
          [...line].map((tile, col) => (
            <span
              key={`${row}-${col}`}
              className={
                row === at.row && col === at.col ? styles.spark
                  : tile === "#" ? styles.stone
                    : tile === "G" ? styles.latch : ""
              }
            />
          )),
        )}
      </div>
      <div className={frame.row}>
        {ARROWS.map(([direction, label]) => (
          <button key={direction} type="button" aria-label={direction} onClick={() => move(direction)}>
            {label}
          </button>
        ))}
      </div>
    </PuzzleFrame>
  );
}

const place = (row: number, col: number, rows = 1, cols = 1) => ({
  gridRow: `${row + 1} / span ${rows}`,
  gridColumn: `${col + 1} / span ${cols}`,
});

export function BlocksPanel() {
  const [blocks, setBlocks] = useState(() => [...BLOCKS]);
  const [chosen, setChosen] = useState(0);

  const slideTo = (cell: number) => {
    const next = slideBlock(blocks, chosen, cell);
    if (!next) return sound.doorLocked();
    setBlocks(next);
    if (blocksSolved(next)) {
      sound.solved();
      room3.passLock();
    } else sound.click();
  };

  const taken = new Set(blocks.flatMap(cellsOf));

  return (
    <PuzzleFrame
      title="Lock 1 of 3 · The Blocks"
      clues={["Get the red block out through the right side.", "Click a block, then a free square in its line."]}
      onClose={close}
    >
      <div className={styles.blocks}>
        {Array.from({ length: BOARD * BOARD }, (_, cell) => (
          <button
            key={cell}
            type="button"
            disabled={taken.has(cell)}
            aria-label={`Free square, row ${Math.floor(cell / BOARD) + 1}, column ${(cell % BOARD) + 1}`}
            style={place(Math.floor(cell / BOARD), cell % BOARD)}
            onClick={() => slideTo(cell)}
          />
        ))}
        {blocks.map((b, i) => (
          <button
            key={`block-${i}`}
            type="button"
            aria-label={`${i === 0 ? "Red block" : `Block ${i}`}, ${b.across ? "slides sideways" : "slides up and down"}`}
            aria-pressed={chosen === i}
            className={[styles.block, i === 0 ? styles.red : "", chosen === i ? styles.chosen : ""].join(" ")}
            style={place(b.row, b.col, b.across ? 1 : b.length, b.across ? b.length : 1)}
            onClick={() => setChosen(i)}
          >
            {b.across ? "↔" : "↕"}
          </button>
        ))}
        <span className={styles.exit} style={{ gridRow: BLOCKS[0].row + 1, gridColumn: BOARD + 1 }}>➜</span>
      </div>
      <p>
        <button type="button" className={frame.leave} onClick={() => setBlocks([...BLOCKS])}>
          Start again
        </button>
      </p>
    </PuzzleFrame>
  );
}

const SHOW_MS = 700;

export function RunesPanel() {
  const [sequence] = useState(() => newSequence());
  const [showing, setShowing] = useState(-1);
  const [typed, setTyped] = useState(0);
  const [message, setMessage] = useState("Watch the runes.");
  const watching = showing < RUNE_COUNT;

  useEffect(() => {
    if (!watching) return;
    const id = window.setTimeout(() => {
      setShowing((step) => step + 1);
      if (showing + 1 === RUNE_COUNT) setMessage("Now repeat them.");
    }, SHOW_MS);
    return () => window.clearTimeout(id);
  }, [showing, watching]);

  const replay = (text: string) => {
    setTyped(0);
    setShowing(-1);
    setMessage(text);
  };

  const press = (rune: number) => {
    if (rune !== sequence[typed]) {
      sound.doorLocked();
      replay("Wrong. Watch again.");
      return;
    }
    if (typed + 1 === RUNE_COUNT) {
      sound.solved();
      room3.passLock();
      return;
    }
    sound.click();
    setTyped(typed + 1);
    setMessage(`${typed + 1} of ${RUNE_COUNT}`);
  };

  return (
    <PuzzleFrame
      title="Lock 2 of 3 · The Runes"
      clues={[`${RUNE_COUNT} runes light up. Press them in the same order.`]}
      message={message}
      onClose={close}
    >
      <p className={styles.shown} aria-live="assertive">
        {watching && showing >= 0 ? <span key={showing}>{RUNES[sequence[showing]]}</span> : "·"}
      </p>
      <div className={frame.row}>
        {RUNES.map((rune, i) => (
          <button key={rune} type="button" className={styles.rune} disabled={watching} onClick={() => press(i)}>
            {rune}
          </button>
        ))}
      </div>
      <p>
        <button type="button" className={frame.leave} disabled={watching} onClick={() => replay("Watch the runes.")}>
          Show again
        </button>
      </p>
    </PuzzleFrame>
  );
}

export function SudokuPanel() {
  const [puzzle] = useState(() => SUDOKUS[Math.floor(Math.random() * SUDOKUS.length)]);
  const [cells, setCells] = useState(() => [...puzzle.given]);
  const wrong = clashes(cells);

  const turn = (index: number) => {
    const next = cells.map((v, i) => (i === index ? (v + 1) % 5 : v));
    setCells(next);
    if (solved(next)) {
      sound.solved();
      room3.solveLock();
      room3.note("The last lock gives way. Now it wants its key.");
    } else sound.click();
  };

  return (
    <PuzzleFrame
      title="Lock 3 of 3 · The Numbers"
      clues={["Each row, column and box needs 1, 2, 3 and 4 once.", "Click an empty square to change its number."]}
      message={wrong.size ? "A number is repeated." : ""}
      onClose={close}
    >
      <div className={styles.sudoku}>
        {cells.map((value, i) => (
          <button
            key={i}
            type="button"
            disabled={puzzle.given[i] !== 0}
            aria-label={`Row ${Math.floor(i / 4) + 1}, column ${(i % 4) + 1}: ${value || "empty"}`}
            className={[wrong.has(i) ? styles.wrong : "", puzzle.given[i] ? styles.given : ""].join(" ")}
            onClick={() => turn(i)}
          >
            {value || ""}
          </button>
        ))}
      </div>
      <p>
        <button type="button" className={frame.leave} onClick={() => setCells([...puzzle.given])}>
          Clear
        </button>
      </p>
    </PuzzleFrame>
  );
}
