import { useEffect, useSyncExternalStore } from "react";
import { MAX_HP, progress } from "../../../game/progress/store";
import { room2, type Room2Focus } from "../../../game/room2/store";
import { WAVES } from "../../../game/room2/waves";
import { useProgress } from "../../shared/useProgress";
import screen from "../GameScreen.module.css";
import shared from "../room1/Room1Hud.module.css";
import styles from "./Room2Hud.module.css";

export const useRoom2 = () => useSyncExternalStore(room2.subscribe, room2.get);

const PROMPTS: Record<Exclude<Room2Focus, null>, string> = {
  leave: "Leave the car",
  potions: "Take the potions",
  specialKey: "Take the Special Key",
  gate: "Continue onward",
};

export default function Room2Hud({
  active,
  onExit,
}: {
  active: boolean;
  onExit: () => void;
}) {
  const {
    status,
    wave,
    progress: done,
    speed,
    hits,
    banner,
    focus,
    note,
  } = useRoom2();
  const { hp } = useProgress();
  const over = status === "gameover";
  const chasing = status === "ready" || status === "driving";

  useEffect(() => {
    if (!note) return;
    const id = window.setTimeout(() => room2.note(""), 3800);
    return () => window.clearTimeout(id);
  }, [note]);

  return (
    <>
      {hits > 0 && <div key={hits} className={shared.damage} />}
      {hp > 0 && hp <= 36 && <div className={shared.critical} />}

      {status === "driving" && (
        <div className={styles.course}>
          <div className={shared.row}>
            <span>
              Wave {wave + 1} / {WAVES.length}
            </span>
            <b>{speed} km/h</b>
          </div>
          <div className={styles.meter}>
            <div style={{ width: `${done * 100}%` }} />
          </div>
        </div>
      )}
      {banner && status === "driving" && (
        <div key={banner} className={styles.banner}>
          {banner}
        </div>
      )}
      {status === "loading" && (
        <div className={shared.notice}>The track is waking…</div>
      )}
      {status === "ready" && active && (
        <div className={shared.notice}>
          Press W or ↑ to start · A D steer · S reverse · Space brake
        </div>
      )}

      {status === "victory" && (
        <div className={styles.complete}>
        </div>
      )}
      {focus && active && !chasing && (
        <div className={screen.prompt}>
          <span>Press</span>
          <b>E</b>
          <span>
            to{" "}
            {PROMPTS[focus].charAt(0).toLowerCase() + PROMPTS[focus].slice(1)}
          </span>
        </div>
      )}
      {note && <div className={shared.subtitle}>{note}</div>}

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
            <button
              type="button"
              onClick={() => {
                progress.restoreHealth();
                room2.reset();
                room2.ready();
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
