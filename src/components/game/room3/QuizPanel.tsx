import { useEffect, useMemo, useRef, useState } from "react";
import { sound } from "../../../audio/SoundEngine";
import { QUIZ, isRight } from "../../../game/room3/quiz";
import { room3 } from "../../../game/room3/store";
import styles from "./QuizPanel.module.css";

const LETTERS = ["A", "B", "C", "D"];

function shuffled<T>(list: T[]) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export default function QuizPanel() {
  const [step, setStep] = useState(0);
  const [struck, setStruck] = useState<string[]>([]);
  const [right, setRight] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const timer = useRef(0);
  const done = step >= QUIZ.length;
  const question = QUIZ[Math.min(step, QUIZ.length - 1)];
  const options = useMemo(() => shuffled(question.options), [question]);

  useEffect(() => {
    document.exitPointerLock?.();
    return () => window.clearTimeout(timer.current);
  }, []);

  const choose = (option: string) => {
    if (right || struck.includes(option)) return;
    if (isRight(question, option)) {
      setRight(option);
      sound.solved();
      timer.current = window.setTimeout(() => {
        setRight(null);
        setStruck([]);
        setStep((n) => n + 1);
      }, 1000);
    } else {
      setStruck((list) => [...list, option]);
      setShaking(true);
      sound.doorLocked();
    }
  };

  const take = () => {
    sound.chestOpen();
    room3.passQuiz();
    const canvas = document.querySelector("canvas");
    try {
      void (
        canvas?.requestPointerLock() as unknown as Promise<void> | undefined
      )?.catch(() => {});
    } catch {
    }
  };

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-label="The maze's questions"
    >
      <div
        className={`${styles.paper} ${shaking ? styles.shake : ""}`}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) setShaking(false);
        }}
      >
        <p className={styles.kicker}>The maze remembers</p>
        <h2>
          {done ? "The Axe Is Yours" : `Question ${step + 1} of ${QUIZ.length}`}
        </h2>
        <div className={styles.dots} aria-hidden>
          {QUIZ.map((q, i) => (
            <i
              key={q.id}
              className={
                i < step
                  ? styles.filled
                  : i === step && !done
                    ? styles.current
                    : ""
              }
            />
          ))}
        </div>
        {done ? (
          <>
            <p className={styles.text}>
              The ink dries. The seal breaks. Something heavy waits in your
              hand.
            </p>
            <button type="button" className={styles.take} onClick={take}>
              Take the axe
            </button>
          </>
        ) : (
          <>
            <small className={styles.room}>{question.room}</small>
            <p className={styles.text}>{question.prompt}</p>
            <ul className={styles.options} role="group" aria-label="Answers">
              {options.map((option, i) => {
                const wrong = struck.includes(option);
                const ok = right === option;
                return (
                  <li key={option}>
                    <button
                      type="button"
                      className={`${wrong ? styles.wrong : ""} ${ok ? styles.right : ""}`}
                      disabled={wrong || right !== null}
                      onClick={() => choose(option)}
                    >
                      <b>{LETTERS[i]}</b>
                      <span>{option}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <small className={styles.note} aria-live="polite">
              {right
                ? "The ink glows. Correct."
                : struck.length
                  ? "The ink bleeds. That is not it."
                  : "\u00a0"}
            </small>
          </>
        )}
      </div>
    </div>
  );
}
