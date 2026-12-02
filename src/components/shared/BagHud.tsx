import { useEffect, useRef, useState } from "react";
import { sound } from "../../audio/SoundEngine";
import { MAX_HP, progress } from "../../game/progress/store";
import { useProgress } from "./useProgress";
import styles from "./BagHud.module.css";

export default function BagHud({
  canDrink,
  open,
  onToggle,
}: {
  canDrink: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const { bag } = useProgress();
  const [message, setMessage] = useState("");
  const timer = useRef(0);
  const count =
    bag.potions +
    Number(bag.roomKey) +
    Number(bag.note) +
    Number(bag.specialKey);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!canDrink) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "KeyH" || e.repeat || e.target instanceof HTMLInputElement)
        return;
      const { bag, hp } = progress.get();
      const drank = progress.drinkPotion();
      if (drank) sound.drink();
      setMessage(
        drank
          ? "Health restored"
          : bag.potions < 1
            ? "No potions"
            : hp >= MAX_HP
              ? "Health is full"
              : "",
      );
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMessage(""), 1800);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canDrink]);

  return (
    <div className={styles.bag}>
      <button
        type="button"
        className={open ? `${styles.pack} ${styles.open}` : styles.pack}
        aria-label={open ? "Close backpack" : "Open backpack"}
        aria-expanded={open}
        title="Backpack (B). Press Esc first to free the cursor."
        onClick={(e) => {
          e.stopPropagation();
          e.nativeEvent.stopImmediatePropagation();
          e.currentTarget.blur();
          onToggle();
        }}
      >
        <svg
          viewBox="0 0 24 24"
          width="30"
          height="30"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M9 6V5a3 3 0 0 1 6 0v1" />
          <path d="M5 11a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" />
          <path d="M8 14h8v4H8zM12 14v2M5 12H3v6h2M19 12h2v6h-2" />
        </svg>
        {count > 0 && <b>{count}</b>}
      </button>
      <span>B · Bag</span>
      {bag.potions > 0 && <em>Potion ×{bag.potions} [H]</em>}
      {message && <i>{message}</i>}
    </div>
  );
}
