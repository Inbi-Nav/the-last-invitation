import { useEffect } from "react";
import { MAX_HP, progress } from "../../../game/progress/store";
import { CLOWN_HP } from "../../../game/room3/sim";
import { PATROLS } from "../../../game/room3/layout";
import {
  room3,
  type Room3Focus,
  type Room3State,
} from "../../../game/room3/store";
import { useProgress } from "../../shared/useProgress";
import screen from "../GameScreen.module.css";
import shared from "../room1/Room1Hud.module.css";
import { useRoom3 } from "./Room3";
import styles from "./Room3Hud.module.css";
import {
  BlocksPanel,
  ChestPanel,
  RunesPanel,
  SudokuPanel,
} from "./Room3Panels";

const PROMPTS: Record<Exclude<Room3Focus, null>, string> = {
  axe: "open the axe box",
  barricade: "break the barricade",
  door: "examine the last door",
  key: "insert the Mysterious Key",
};

function goal(state: Room3State): [string, string] {
  if (state.status === "locked")
    return ["Open the last door", "Insert the Mysterious Key"];
  const monsters = [
    state.clownHp > 0 ? "the Clown" : "",
    state.ghosts < PATROLS.length
      ? `ghosts ${state.ghosts}/${PATROLS.length}`
      : "",
  ].filter(Boolean);
  if (!monsters.length)
    return ["The maze is clear", "Reach the door at the far, northern end"];
  return ["Find the way north", `Still to destroy: ${monsters.join(" · ")}`];
}

export default function Room3Hud({
  active,
  onExit,
}: {
  active: boolean;
  onExit: () => void;
}) {
  const state = useRoom3();
  const {
    status,
    panel,
    focus,
    note,
    banner,
    hits,
    ammo,
    axe,
    clownHp,
    awake,
  } = state;
  const { hp } = useProgress();
  const over = status === "gameover";
  const live = status === "playing" || status === "locked";
  const [title, detail] = goal(state);

  useEffect(() => {
    if (!note) return;
    const id = window.setTimeout(() => room3.note(""), 4200);
    return () => window.clearTimeout(id);
  }, [note]);

  useEffect(() => {
    if (!banner) return;
    const id = window.setTimeout(() => room3.banner(""), 3200);
    return () => window.clearTimeout(id);
  }, [banner]);

  return (
    <>
      {hits > 0 && <div key={hits} className={shared.damage} />}
      {hp > 0 && hp <= 36 && <div className={shared.critical} />}

      {status === "loading" && (
        <div className={shared.notice}>The maze is shifting…</div>
      )}
      {live && !panel && (
        <div className={styles.objective}>
          {title}
          <small>{detail}</small>
          {awake && clownHp > 0 && (
            <div
              className={styles.boss}
              role="meter"
              aria-label="Clown health"
              aria-valuemin={0}
              aria-valuemax={CLOWN_HP}
              aria-valuenow={clownHp}
            >
              <div style={{ width: `${(clownHp / CLOWN_HP) * 100}%` }} />
            </div>
          )}
        </div>
      )}
      {banner && !over && <div className={styles.banner}>{banner}</div>}
      {live && active && !panel && <div className={shared.crosshair} />}

      {live && (
        <div className={styles.gear}>
          <div className={`${styles.slot} ${ammo ? "" : styles.missing}`}>
            <b>{ammo}</b>
            Soul orbs · Left click
          </div>
          <div className={`${styles.slot} ${axe ? "" : styles.missing}`}>
            <b>{axe ? "✔" : "—"}</b>
            Axe
          </div>
        </div>
      )}

      {panel === "chest" && <ChestPanel />}
      {panel === "blocks" && <BlocksPanel />}
      {panel === "runes" && <RunesPanel />}
      {panel === "sudoku" && <SudokuPanel />}

      {focus && active && !panel && live && (
        <div className={screen.prompt}>
          <span>Press</span>
          <b>E</b>
          <span>to {PROMPTS[focus]}</span>
        </div>
      )}
      {note && !over && <div className={shared.subtitle}>{note}</div>}

      {!over && (
        <div className={shared.health}>
          <div className={shared.row}>
            <span>Health</span>
            <b>{hp}</b>
          </div>
          <div
            className={shared.track}
            role="meter"
            aria-label="Health"
            aria-valuemin={0}
            aria-valuemax={MAX_HP}
            aria-valuenow={hp}
          >
            <div
              className={shared.fill}
              style={{ width: `${(hp / MAX_HP) * 100}%` }}
            />
          </div>
        </div>
      )}

      {over && (
        <div className={shared.gameover}>
          <h2>Game Over</h2>
          <div className={shared.actions}>
            <button type="button" onClick={() => room3.retry()}>
              Retry from checkpoint
            </button>
            <button
              type="button"
              onClick={() => {
                progress.restoreHealth();
                onExit();
              }}
            >
              Return to Lobby
            </button>
          </div>
        </div>
      )}
    </>
  );
}
