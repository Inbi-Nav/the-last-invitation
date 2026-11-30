import { useEffect, useMemo, useRef, useState } from "react";
import { sound } from "../../../audio/SoundEngine";
import { RIDDLE, RIDDLE_OPTIONS, solves } from "../../../game/progress/riddle";
import { progress } from "../../../game/progress/store";
import styles from "./RiddlePaper.module.css";

const LETTERS = ["A", "B", "C", "D", "E", "F"];
const WORD_DELAY = 0.9; // seconds before the first word is written
const WORD_STEP = 0.05; // seconds between words

function shuffled<T>(list: T[]) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The riddle, written on an unrolling parchment, answered by picking an option. */
export default function RiddlePaper() {
  const options = useMemo(() => shuffled(RIDDLE_OPTIONS), []);
  const [struck, setStruck] = useState<string[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const words = RIDDLE.text.split(" ");
  const textEnd = WORD_DELAY + words.length * WORD_STEP;
  const solved = picked !== null;

  const choose = (option: string) => {
    if (solved || struck.includes(option)) return;
    if (solves(option)) {
      setPicked(option);
      sound.solved();
      // let the paper glow for a moment, then record the answer
      timer.current = window.setTimeout(
        () => progress.mark("riddleSolved"),
        1300,
      );
    } else {
      setStruck((list) => [...list, option]);
      setShaking(true);
      sound.doorLocked();
    }
  };

  return (
    <div
      className={`${styles.unroll} ${solved ? styles.burn : ""}`}
      aria-live="polite"
    >
      <div className={styles.scroll}>
        <div
          className={`${styles.paper} ${shaking ? styles.shake : ""} ${solved ? styles.glow : ""}`}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) setShaking(false);
          }}
        >
          <p className={styles.text}>
            {words.map((word, i) => (
              <span
                key={i}
                className={styles.word}
                style={{ animationDelay: `${WORD_DELAY + i * WORD_STEP}s` }}
              >
                {word}{" "}
              </span>
            ))}
          </p>

          <ul
            className={styles.options}
            role="group"
            aria-label="Riddle answers"
          >
            {options.map((option, i) => {
              const wrong = struck.includes(option);
              const right = picked === option;
              return (
                <li
                  key={option}
                  style={{ animationDelay: `${textEnd + 0.15 + i * 0.12}s` }}
                >
                  <button
                    type="button"
                    className={`${wrong ? styles.wrong : ""} ${right ? styles.right : ""}`}
                    disabled={wrong || solved}
                    onClick={() => choose(option)}
                  >
                    <b>{LETTERS[i]}</b>
                    <span>{option}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          {struck.length > 0 && !solved && (
            <small key={struck.length} className={styles.note}>
              The ink bleeds. That is not it.
              {struck.length >= 2 ? ` ${RIDDLE.hint}` : ""}
            </small>
          )}

          <span className={styles.seal} aria-hidden>
            <svg
              viewBox="0 0 24 24"
              width="55%"
              height="55%"
              fill="none"
              stroke="#f1c9c9"
              strokeWidth="1.4"
              strokeLinejoin="round"
            >
              <path d="M12 3c2 3 1 5 0 7 1 1 3 1 5-1 0 3-2 5-5 6 2 .3 3 2 1.5 3.8L12 20l-1.5-1.2C9 17 10 15.3 12 16c-3-1-5-3-5-6 2 2 4 2 5 1-1-2-2-4 0-8z" />
            </svg>
          </span>
        </div>
      </div>
    </div>
  );
}
