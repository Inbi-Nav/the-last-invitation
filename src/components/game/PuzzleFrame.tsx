import { useEffect, type ReactNode } from "react";
import styles from "./PuzzleFrame.module.css";

export default function PuzzleFrame({
  title,
  clues,
  message,
  onClose,
  children,
}: {
  title: string;
  clues?: string[];
  message?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    document.exitPointerLock?.();
    const onKey = (e: KeyboardEvent) => e.code === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className={styles.backdrop} role="dialog" aria-label={title}>
      <div className={styles.panel}>
        <h2>{title}</h2>
        {clues && (
          <ul>
            {clues.map((clue) => (
              <li key={clue}>{clue}</li>
            ))}
          </ul>
        )}
        {children}
        <p className={styles.message} aria-live="polite">{message}</p>
        <button type="button" className={styles.leave} onClick={onClose}>
          Step back (Esc)
        </button>
      </div>
    </div>
  );
}
