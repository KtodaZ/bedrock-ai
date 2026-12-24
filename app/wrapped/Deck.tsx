"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { edge, path, seeded } from "./art";
import { on, type Ground } from "./parts";
import { useAudible, useBeat, type Depth } from "./sound";
import styles from "./wrapped.module.css";

const HOLD_MS = 240;
const SWIPE = 44;
const reduced = "(prefers-reduced-motion: reduce)";
const useReducedMotion = () =>
  useSyncExternalStore(
    (change) => {
      const query = matchMedia(reduced);
      query.addEventListener("change", change);
      return () => query.removeEventListener("change", change);
    },
    () => matchMedia(reduced).matches,
    () => false,
  );

export function Icon({ d }: { d: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="square" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** The broken edge of a card on its way in or out. */
const lip = (seed: string) => edge(seeded(seed), 390, 13, 20);

export interface DeckCard {
  key: string;
  label: string;
  /** Cards of one chapter share a stretch of the progress bar. */
  chapter: string;
  /** How far the beat has opened up here. */
  depth: Depth;
  ground: Ground;
  /** A question is open: it waits, and the first step forward shows the answer instead of moving on. */
  ask?: { label: string; skip: () => void };
  render: (still: boolean) => ReactNode;
}
/**
 * A tap-through story. Tap right or swipe left or up to go deeper, tap left or swipe
 * right or down to go back, hold to pause. With reduced motion nothing advances alone.
 */
export default function Deck({ cards, heading, seed, start, exit, sheet }: { cards: DeckCard[]; heading: string; seed: string; start?: string; exit: ReactNode; /** Open over the story, which waits for it. */ sheet?: ReactNode }) {
  const [at, setAt] = useState(() => ({ index: Math.max(0, cards.findIndex((c) => c.key === start)), from: -1 }));
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const still = useReducedMotion();
  const press = useRef<{ x: number; y: number; at: number; control: boolean } | null>(null);
  const swiped = useRef(false);
  const last = cards.length - 1;

  const card = cards[at.index];
  const skip = card.ask?.skip;
  const [audible, toggleSound] = useAudible();
  useBeat(card.depth);
  const go = useCallback((by: 1 | -1) => {
    if (by > 0 && skip) return skip();
    setAt((now) => {
      const next = now.index + by;
      return next < 0 || next > last ? now : { index: next, from: now.index };
    });
  }, [last, skip]);
  useEffect(() => {
    if (at.from < 0) return;
    const done = setTimeout(() => setAt((now) => ({ ...now, from: -1 })), 560);
    return () => clearTimeout(done);
  }, [at.index, at.from]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open],[role=dialog]")) return;
      const control = (e.target as HTMLElement).closest?.("a,button");
      if (e.key === "ArrowRight" || e.key === "ArrowDown") go(1);
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(-1);
      else if (e.key === " " && !control) setPaused((p) => !p);
      else return;
      e.preventDefault();
    };
    const onHide = () => setHeld(document.hidden);
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [go]);

  const down = (e: PointerEvent) => {
    swiped.current = false;
    if (!e.isPrimary || e.button || (e.target as HTMLElement).closest("[role=dialog]")) return;
    const control = !!(e.target as HTMLElement).closest("a,button");
    press.current = { x: e.clientX, y: e.clientY, at: e.timeStamp, control };
    setHeld(true);
  };
  const up = (e: PointerEvent) => {
    const from = press.current;
    press.current = null;
    setHeld(false);
    if (!from || e.type === "pointercancel") return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > SWIPE) {
      swiped.current = true;
      return go((Math.abs(dx) > Math.abs(dy) ? dx : dy) < 0 ? 1 : -1);
    }
    if (from.control || e.timeStamp - from.at > HOLD_MS) return;
    const box = e.currentTarget.getBoundingClientRect();
    go(e.clientX - box.left < box.width * 0.32 ? -1 : 1);
  };

  const { ground } = card;
  const forward = at.from < at.index;
  const running = !still && !skip && at.index < last;
  // Both cards stay mounted through a move; the upper one travels.
  const shown = at.from < 0 || still ? [at.index] : [at.from, at.index];
  return (
    <main className={styles.story} style={{ color: ground.ink, background: ground.bg }}>
      <h1 className={styles.quiet}>{heading}</h1>
      <div className={styles.stage} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onClickCapture={(e) => { if (swiped.current) { swiped.current = false; e.preventDefault(); e.stopPropagation(); } }} onContextMenu={(e) => { if (!(e.target as HTMLElement).closest("dialog,[role=dialog]")) e.preventDefault(); }}>
        {shown.map((index) => {
          const { key, label, ask, ground: g, render } = cards[index];
          const moving = shown.length > 1 && (forward ? index === at.index : index === at.from);
          return (
            <section
              key={key}
              className={`${styles.panel} ${moving ? (forward ? styles.sink : styles.lift) : ""}`}
              style={on(g, { zIndex: moving ? 2 : 1 })}
              aria-hidden={index !== at.index}
              aria-roledescription="card"
              aria-label={`${ask?.label ?? label}, ${index + 1} of ${cards.length}`}
            >
              {moving && (
                <svg className={styles.lip} viewBox="0 0 390 26" preserveAspectRatio="none" aria-hidden="true">
                  <path d={path([...lip(seed + index), [390, 27], [0, 27]])} fill={g.bg} />
                  <path d={path(lip(seed + index)).slice(0, -1)} fill="none" stroke={g.ink} strokeWidth="2" vectorEffect="non-scaling-stroke" />
                </svg>
              )}
              <div className={styles.frame}>{render(still)}</div>
            </section>
          );
        })}
      </div>

      <div className={styles.chrome}>
        <div className={styles.progress} aria-hidden="true">
          {cards.map(({ key, chapter }, i) => (
            <span key={key} className={i && chapter !== cards[i - 1].chapter ? styles.chapter : ""}>
              <i
                key={i !== at.index ? "idle" : skip ? "asking" : "now"}
                className={i === at.index && running ? styles.filling : ""}
                style={{ transform: i > at.index || (i === at.index && skip) ? "scaleX(0)" : undefined, animationPlayState: paused || held || sheet ? "paused" : "running" } as CSSProperties}
                onAnimationEnd={() => go(1)}
              />
            </span>
          ))}
        </div>
        <div className={styles.bar}>
          <span>{card.chapter}</span>
          {running && (
            <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Play" : "Pause"}>
              <Icon d={paused ? "M8 5v14l10-7z" : "M8 6v12M16 6v12"} />
            </button>
          )}
          <button type="button" data-sound onClick={toggleSound} aria-label={audible ? "Mute" : "Turn sound on"}>
            <Icon d={`M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z ${audible ? "M15.5 9a4.5 4.5 0 0 1 0 6M18 6a8.5 8.5 0 0 1 0 12" : "M16 9.5l5 5M21 9.5l-5 5"}`} />
          </button>
          {exit}
        </div>
      </div>
      <button type="button" className={`${styles.step} ${styles.back}`} onClick={() => go(-1)} disabled={!at.index} aria-label="Previous card"><Icon d="M15 5l-7 7 7 7" /></button>
      <button type="button" className={`${styles.step} ${styles.next}`} onClick={() => go(1)} disabled={at.index === last} aria-label="Next card"><Icon d="M9 5l7 7-7 7" /></button>
      <p className={styles.quiet} aria-live="polite">{card.ask?.label ?? card.label}</p>
      {sheet}
    </main>
  );
}
