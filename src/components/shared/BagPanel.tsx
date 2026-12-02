import { Suspense, useEffect } from "react";
import { RIDDLE } from "../../game/progress/riddle";
import { Items } from "../inventory/InventoryScreen";
import inventory from "../inventory/InventoryScreen.module.css";
import AssetBoundary from "./AssetBoundary";
import { useProgress } from "./useProgress";
import styles from "./BagPanel.module.css";

export default function BagPanel({ onClose }: { onClose: () => void }) {
  const { bag } = useProgress();
  const empty = !bag.potions && !bag.roomKey && !bag.note && !bag.specialKey;

  useEffect(() => {
    document.exitPointerLock?.();
    const onKey = (e: KeyboardEvent) => e.code === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const list = [
    bag.potions > 0 && `Health potion ×${bag.potions}`,
    bag.roomKey && "Ornate Key",
    bag.note && "Note",
    bag.specialKey && "Mysterious Key",
  ].filter(Boolean) as string[];

  return (
    <div className={styles.overlay} role="dialog" aria-label="Backpack">
      <button type="button" className={styles.close} onClick={onClose}>
        Close (B)
      </button>
      {!empty && (
        <AssetBoundary
          label="inventory"
          fallback={
            <ul className={styles.plain}>
              {list.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          }
        >
          <Suspense
            fallback={
              <div className={inventory.loading}>Opening the trunk…</div>
            }
          >
            <Items inGame />
          </Suspense>
        </AssetBoundary>
      )}
      {empty && <p className={styles.plain}>Your backpack is empty.</p>}
      {bag.note && (
        <div className={styles.footer}>
          <p>The note reads: “{RIDDLE.text}”</p>
        </div>
      )}
    </div>
  );
}
