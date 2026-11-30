import { Suspense, useEffect, useState, type FormEvent } from "react";
import { sound } from "../../../audio/SoundEngine";
import { ITEMS } from "../../../data/items";
import { RIDDLE, solves } from "../../../game/progress/riddle";
import { MAX_HP, progress, room2Unlocked } from "../../../game/progress/store";
import { loot } from "../../../game/room1/loot";
import AssetBoundary from "../../shared/AssetBoundary";
import { useProgress } from "../../shared/useProgress";
import { renderThumbnails, useItemPieces } from "../../inventory/itemPieces";
import styles from "./RewardPanel.module.css";

const itemOf = (id: string) => ITEMS.find((item) => item.id === id)!;
const POTION = itemOf("vial");
const KEY = itemOf("key");
const NOTE = itemOf("letter");

const pictures = new Map<string, string>();

function Picture({ id, piece }: { id: string; piece: number }) {
  const pieces = useItemPieces();
  const [src, setSrc] = useState(() => pictures.get(id) ?? null);
  useEffect(() => {
    if (src) return;
    const timer = window.setTimeout(() => {
      const url = renderThumbnails([pieces[piece]], 260)[0];
      pictures.set(id, url);
      setSrc(url);
    }, 30);
    return () => window.clearTimeout(timer);
  }, [src, pieces, piece, id]);
  return src ? (
    <img src={src} alt="" draggable={false} />
  ) : (
    <span className={styles.shimmer} />
  );
}

function Showcase({
  item,
  taken,
}: {
  item: (typeof ITEMS)[number];
  taken: boolean;
}) {
  return (
    <div
      className={`${styles.showcase} ${styles[`rarity${item.rarity}`]} ${taken ? styles.taken : ""}`}
    >
      <span className={styles.glow} />
      <AssetBoundary
        label={`${item.name} picture`}
        fallback={<span className={styles.shimmer} />}
      >
        <Suspense fallback={<span className={styles.shimmer} />}>
          <Picture id={item.id} piece={item.piece} />
        </Suspense>
      </AssetBoundary>
      {taken && <span className={styles.seal}>✓</span>}
    </div>
  );
}

function Heading({ item }: { item: (typeof ITEMS)[number] }) {
  return (
    <header className={styles.heading}>
      <h3>{item.name}</h3>
      <span className={styles.kind}>
        {item.kind}
        <i aria-hidden>{"◆".repeat(item.rarity)}</i>
      </span>
    </header>
  );
}

function resume() {
  loot.close();
  const canvas = document.querySelector("canvas");
  try {
    void (
      canvas?.requestPointerLock() as unknown as Promise<void> | undefined
    )?.catch(() => {});
  } catch {}
}

export default function RewardPanel() {
  const saved = useProgress();
  const { claimed, bag, hp } = saved;
  const [answer, setAnswer] = useState("");
  const [misses, setMisses] = useState(0);
  const unlocked = room2Unlocked(saved);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") loot.close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const collect = (took: boolean) => {
    if (took) sound.pickup();
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!answer.trim()) return;
    if (solves(answer)) {
      progress.mark("riddleSolved");
      sound.solved();
    } else {
      setMisses((n) => n + 1);
      setAnswer("");
      sound.doorLocked();
    }
  };

  return (
    <div className={styles.backdrop}>
      <section
        className={styles.panel}
        role="dialog"
        aria-label="Treasure chest"
      >
        <span className={styles.corner} data-at="tl" />
        <span className={styles.corner} data-at="tr" />
        <span className={styles.corner} data-at="bl" />
        <span className={styles.corner} data-at="br" />
        <h2>The Clown’s Hoard</h2>
        <p className={styles.tagline}>✦ Spoils of the fallen ✦</p>

        <div className={styles.cards}>
          <article
            className={`${styles.card} ${claimed.potion ? styles.cardTaken : ""}`}
          >
            <Showcase item={POTION} taken={Boolean(claimed.potion)} />
            <Heading item={{ ...POTION, name: "Health Potion" }} />
            <p>Restores your health to {MAX_HP}.</p>
            {claimed.potion ? (
              <span className={styles.done}>
                Collected · {bag.potions} in bag
              </span>
            ) : (
              <>
                <button
                  type="button"
                  disabled={hp >= MAX_HP}
                  onClick={() => collect(progress.takePotion(true))}
                >
                  {hp >= MAX_HP ? "Health is full" : "Drink now"}
                </button>
                <button
                  type="button"
                  onClick={() => collect(progress.takePotion(false))}
                >
                  Save for later
                </button>
              </>
            )}
          </article>

          <article
            className={`${styles.card} ${claimed.key ? styles.cardTaken : ""}`}
          >
            <Showcase item={KEY} taken={Boolean(claimed.key)} />
            <Heading item={KEY} />
            <p>Cut for a door that is not there yet.</p>
            {claimed.key ? (
              <span className={styles.done}>In your bag</span>
            ) : (
              <button type="button" onClick={() => collect(progress.takeKey())}>
                Take the key
              </button>
            )}
          </article>

          <article
            className={`${styles.card} ${claimed.note ? styles.cardTaken : ""}`}
          >
            <Showcase item={NOTE} taken={Boolean(claimed.note)} />
            <Heading item={{ ...NOTE, name: "Mysterious Note" }} />
            <p>A sealed letter with your name on it.</p>
            {claimed.note ? (
              <span className={styles.done}>
                {claimed.riddleSolved ? "Riddle solved" : "Opened"}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => collect(progress.takeNote())}
              >
                Take and read
              </button>
            )}
          </article>
        </div>

        {claimed.note && !claimed.riddleSolved && (
          <form className={styles.riddle} onSubmit={submit}>
            <p>“{RIDDLE.text}”</p>
            <div>
              <input
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Type your answer"
                aria-label="Riddle answer"
                autoComplete="off"
                autoFocus
              />
              <button type="submit">Answer</button>
            </div>
            {misses > 0 && (
              <small key={misses}>
                The ink bleeds. That is not it.
                {misses >= 2 ? ` Hint: ${RIDDLE.hint}` : ""}
              </small>
            )}
          </form>
        )}

        {unlocked && (
          <p className={styles.unlocked}>Behind you, a door has appeared.</p>
        )}

        <button type="button" className={styles.close} onClick={resume}>
          Close
        </button>
      </section>
    </div>
  );
}
