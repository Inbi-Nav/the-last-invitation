import { useEffect, useState, useSyncExternalStore } from "react";
import { CLOWN_MAX_HP, PUNCH_DAMAGE } from "../../../game/room1/combat";
import { MAX_HP, progress } from "../../../game/progress/store";
import { useProgress } from "../../shared/useProgress";
import { room1 } from "../../../game/room1/store";
import { loot } from "../../../game/room1/loot";
import screen from "../GameScreen.module.css";
import RewardPanel from "./RewardPanel";
import styles from "./Room1Hud.module.css";

export const useRoom1 = () => useSyncExternalStore(room1.subscribe, room1.get);

export function usePointerLocked() {
  const [locked, setLocked] = useState(() =>
    Boolean(document.pointerLockElement),
  );
  useEffect(() => {
    const update = () => setLocked(Boolean(document.pointerLockElement));
    update();
    document.addEventListener("pointerlockchange", update);
    return () => document.removeEventListener("pointerlockchange", update);
  }, []);
  return locked;
}

const VICTORY_MS = 4500;

export default function Room1Hud({
  active,
  onExit,
}: {
  active: boolean;
  onExit: () => void;
}) {
  const { hp } = useProgress();
  const { focus, panel } = useSyncExternalStore(loot.subscribe, loot.get);
  const { status, hits, popped, line, clownHp, clownHits, inReach } =
    useRoom1();
  const locked = usePointerLocked();
  const over = status === "gameover";
  const won = status === "victory";
  const boss = status === "intro" || status === "fighting";
  const [dismissed, setDismissed] = useState(false);
  const celebrating = won && !dismissed;

  useEffect(() => {
    if (!won) return;
    const id = window.setTimeout(() => setDismissed(true), VICTORY_MS);
    return () => {
      window.clearTimeout(id);
      setDismissed(false);
    };
  }, [won]);

  return (
    <>
      {hits > 0 && !won && <div key={hits} className={styles.damage} />}
      {hp > 0 && hp <= 36 && !celebrating && (
        <div className={styles.critical} />
      )}

      {active && locked && !over && !celebrating && (
        <div
          className={
            inReach ? `${styles.crosshair} ${styles.reach}` : styles.crosshair
          }
        />
      )}

      {boss && (
        <div className={styles.boss}>
          <div className={styles.row}>
            <span>Enemy's Health</span>
            <b>{clownHp}</b>
          </div>
          <div
            key={clownHits}
            className={
              clownHits ? `${styles.track} ${styles.struck}` : styles.track
            }
            role="meter"
            aria-label="Clown health"
            aria-valuemin={0}
            aria-valuemax={CLOWN_MAX_HP}
            aria-valuenow={clownHp}
          >
            <div
              className={styles.fill}
              style={{ width: `${(clownHp / CLOWN_MAX_HP) * 100}%` }}
            />
          </div>
        </div>
      )}
      {clownHits > 0 && !over && !won && (
        <div key={clownHits} className={styles.hitmark}>
          −{PUNCH_DAMAGE}
        </div>
      )}
      {inReach && active && locked && !won && (
        <div className={styles.reachHint}>Right click or Q to punch</div>
      )}
      {celebrating && !panel && (
        <div className={styles.victory}>
          <h2 className={styles.victoryTitle}>Defeated the Clown</h2>
        </div>
      )}
      {!over && !celebrating && (
        <div className={styles.health}>
          <div className={styles.row}>
            <span>Health</span>
            <b>{hp}</b>
          </div>
          <div
            className={styles.track}
            role="meter"
            aria-label="Health"
            aria-valuemin={0}
            aria-valuemax={MAX_HP}
            aria-valuenow={hp}
          >
            <div
              className={styles.fill}
              style={{ width: `${(hp / MAX_HP) * 100}%` }}
            />
          </div>
          <small>Balloons popped: {popped}</small>
        </div>
      )}

      {focus && active && !celebrating && (
        <div className={screen.prompt}>
          <span>Press</span>
          <b>E</b>
          <span>to {focus === "chest" ? "open" : "enter"}</span>
        </div>
      )}
      {panel && <RewardPanel />}

      {line && !won && <div className={styles.subtitle}>“{line}”</div>}

      {status === "loading" && (
        <div className={styles.notice}>Something is stirring…</div>
      )}
      {!over && !won && status !== "loading" && active && !locked && (
        <div className={styles.notice}>
          Left click pops balloons · Right click or Q punches
        </div>
      )}

      {over && (
        <div className={styles.gameover}>
          <h2>Game Over</h2>
          <p>
            Balloons popped: <b>{popped}</b>
          </p>
          <div className={styles.actions}>
            <button
              type="button"
              onClick={() => {
                progress.restoreHealth();
                room1.reset();
              }}
            >
              Try Again
            </button>
            <button type="button" onClick={onExit}>
              Return to Lobby
            </button>
          </div>
        </div>
      )}
    </>
  );
}
