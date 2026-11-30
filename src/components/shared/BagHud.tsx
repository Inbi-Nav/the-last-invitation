import { useEffect, useRef, useState } from "react";
import { sound } from "../../audio/SoundEngine";
import { MAX_HP, progress } from "../../game/progress/store";
import { useProgress } from "./useProgress";
import styles from "./BagHud.module.css";

export default function BagHud({ canDrink }: { canDrink: boolean }) {
  const { bag, hp } = useProgress();
  const [message, setMessage] = useState("");
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!canDrink) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "KeyH" || e.repeat || e.target instanceof HTMLInputElement) return;
      const { bag, hp } = progress.get();
      const drank = progress.drinkPotion();
      if (drank) sound.drink();
      setMessage(drank ? "Health restored" : bag.potions < 1 ? "No potions" : hp >= MAX_HP ? "Health is full" : "");
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMessage(""), 1800);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canDrink]);

  if (!bag.potions && !bag.roomKey && !bag.note && !bag.specialKey) return null;

  return (
    <div className={styles.bag}>
      <span>Bag</span>
      {bag.potions > 0 && (
        <b>
          Potion ×{bag.potions} <em>{hp < MAX_HP ? "[H] drink" : "[H]"}</em>
        </b>
      )}
      {bag.roomKey && <b>Ornate Key</b>}
      {bag.note && <b>Note</b>}
      {bag.specialKey && <b>Special Key</b>}
      {message && <i>{message}</i>}
    </div>
  );
}
