import { useEffect, useState, useSyncExternalStore } from "react";
import { CLOWN_MAX_HP, MAX_HP, PUNCH_DAMAGE } from "../../../game/room1/combat";
import { room1 } from "../../../game/room1/store";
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

export default function Room1Hud({
  active,
  onExit,
}: {
  active: boolean;
  onExit: () => void;
}) {
  const { status, hp, hits, popped, line, clownHp, clownHits, inReach } =
    useRoom1();
  const locked = usePointerLocked();
  const over = status === "gameover";
  const won = status === "victory";
  const boss = status === "intro" || status === "fighting" || won;

  return (
    <>
      {hits > 0 && <div key={hits} className={styles.damage} />}
      {hp > 0 && hp <= 36 && <div className={styles.critical} />}

      {active && locked && !over && (
        <div
          className={
            inReach ? `${styles.crosshair} ${styles.reach}` : styles.crosshair
          }
        />
      )}

      {boss && (
        <div className={styles.boss}>
          <div className={styles.row}>
            <span>The Clown</span>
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
      {clownHits > 0 && !over && (
        <div key={clownHits} className={styles.hitmark}>
          −{PUNCH_DAMAGE}
        </div>
      )}
      {inReach && active && locked && (
        <div className={styles.reachHint}>Right click or Q to punch</div>
      )}
      {won && (
        <div className={styles.victory}>
          <h2 className={styles.victoryTitle}>Clown Defeated</h2>
          

        </div>
      )}
      {!over && (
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

      {line && <div className={styles.subtitle}>“{line}”</div>}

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
            <button type="button" onClick={() => room1.reset()}>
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
