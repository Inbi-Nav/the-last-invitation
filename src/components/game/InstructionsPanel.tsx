import { Divider, GothicPanel, PlateButton } from "../ui/Gothic";
import styles from "./InstructionsPanel.module.css";
import { useEffect } from "react";

interface Row {
  keys: string[];
  text: string;
}

const SECTIONS: { title: string; rows: Row[] }[] = [
  {
    title: "Wandering the Dark",
    rows: [
      { keys: ["W", "A", "S", "D"], text: "Walk (arrow keys also work)" },
      { keys: ["Mouse"], text: "Look around" },
      { keys: ["Shift"], text: "Run" },
      { keys: ["E"], text: "Open, take, speak, break" },
      { keys: ["F"], text: "Flashlight (it goes dark in every new room)" },
      { keys: ["B"], text: "Open your backpack" },
      { keys: ["Esc"], text: "Free the cursor" },
    ],
  },
  {
    title: "Facing the Horrors",
    rows: [
      {
        keys: ["Left click"],
        text: "Pop balloons · hurl a soul orb in the maze",
      },
      { keys: ["Right click", "Q"], text: "Punch when the clown is close" },
      { keys: ["H"], text: "Drink a saved health potion" },
    ],
  },
  {
    title: "The Midnight Drive",
    rows: [
      { keys: ["W", "A", "S", "D"], text: "Steer, accelerate and brake" },
      { keys: ["Space"], text: "Brake hard" },
      { keys: ["C"], text: "Change the camera" },
    ],
  },
];

export default function InstructionsPanel({
  onStart,
}: {
  onStart: () => void;
}) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Escape" || event.code === "Enter") {
        event.preventDefault();
        onStart();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onStart]);
  return (
    <div className={styles.backdrop} role="presentation">
      <GothicPanel className={styles.panel}>
        <div className={styles.inner} role="dialog" aria-label="How to play">
          <p className={styles.kicker}>Guest’s Etiquette</p>
          <h2 className={styles.title}>The Last Invitation</h2>
          <Divider className={styles.divider} />
          <div className={styles.sections}>
            {SECTIONS.map((section) => (
              <section key={section.title} className={styles.section}>
                <h3>{section.title}</h3>
                <ul className={styles.list}>
                  {section.rows.map((row) => (
                    <li key={row.keys.join("+") + row.text}>
                      <span className={styles.keys}>
                        {row.keys.map((k) => (
                          <kbd key={k}>{k}</kbd>
                        ))}
                      </span>
                      <span className={styles.text}>{row.text}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <Divider className={styles.divider} />
          <div className={styles.actions}>
            <PlateButton onClick={onStart}>start exploring</PlateButton>
            <small className={styles.hint}>Press Enter or Esc to begin</small>
          </div>
        </div>
      </GothicPanel>
    </div>
  );
}
