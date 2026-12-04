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
  enter: "get into the car",
  leave: "get out of the car",
  potions: "take the potions",
  specialKey: "take the Mysterious Key",
  door: "open the door",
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
  const { hp, claimed } = useProgress();
  const over = status === "gameover";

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
      {status === "victory" && (
        <div className={styles.cinema} aria-hidden>
          <i className={styles.barTop} />
          <i className={styles.barBottom} />
          <i className={styles.wash} />
        </div>
      )}
      {status === "loading" && (
        <div className={shared.notice}>The track is waking…</div>
      )}
      {status === "approach" && active && !focus && (
        <div className={shared.notice}>Walk to the car and get in</div>
      )}
      {status === "ready" && active && (
        <div className={shared.notice}>
          W or ↑ to start · A D steer · S reverse · Space brake · C camera
        </div>
      )}
      {status === "onfoot" && active && !focus && !note && (
        <div className={styles.objective}>
          {claimed.specialKey && claimed.room2Potions
            ? "Go through the door in the outer wall"
            : `Collect the loot ${Number(claimed.specialKey ?? false) + Number(claimed.room2Potions ?? false)}/2`}
        </div>
      )}
      {focus && active && (
        <div className={screen.prompt}>
          <span>Press</span>
          <b>E</b>
          <span>to {PROMPTS[focus]}</span>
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
                room2.retry();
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
