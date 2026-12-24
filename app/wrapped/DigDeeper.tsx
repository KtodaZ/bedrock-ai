"use client";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { MONTH_NAMES, plural, shortDay } from "../../lib/wrapped";
import type { AoStats } from "../../lib/wrappedAo";
import type { DeepStats } from "../../lib/wrappedDeep";
import { edge, path, seeded } from "./art";
import { Icon } from "./Deck";
import { BLACK, Press, artURL, num, on } from "./parts";
import styles from "./wrapped.module.css";

const weekday = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
const day = (date: string) => `${weekday(date)}, ${shortDay(date)}`;
/** With the year, when it was not this one. */
const since = (date: string) => shortDay(date) + (date.startsWith("2026") ? "" : `, ${date.slice(0, 4)}`);

/** Opens the rows behind a card. */
export function DigButton({ onClick }: { onClick: () => void }) {
  const mask = `url(${artURL("pickaxe")})`;
  return (
    <button type="button" className={styles.digButton} aria-haspopup="dialog" onClick={onClick}>
      <i aria-hidden="true" style={{ maskImage: mask, WebkitMaskImage: mask }} />Dig deeper
    </button>
  );
}

/**
 * A sheet over the paused story. Opening it adds a history entry, so the phone's Back
 * closes it; every other way out goes back through that entry too.
 */
export function Sheet({ title, children }: { title: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const leaving = useRef(false);
  useLayoutEffect(() => {
    const el = dialog.current!;
    if (!el.open) el.showModal();
    // Closed before it is removed, so focus returns to the button that opened it.
    return () => el.close();
  }, []);
  const close = () => {
    if (leaving.current) return;
    leaving.current = true;
    history.back();
  };
  return (
    <dialog ref={dialog} className={styles.sheet} style={on(BLACK)} aria-label={title} onCancel={(e) => { e.preventDefault(); close(); }} onClose={close} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <svg className={styles.sheetEdge} viewBox="0 0 390 24" preserveAspectRatio="none" aria-hidden="true">
        <path d={path([...edge(seeded(title), 390, 12, 18), [390, 25], [0, 25]])} fill={BLACK.bg} />
      </svg>
      <div className={styles.sheetBody}>
        <header>
          <Press as="h2" box={280} max={56} height={100}>{title}</Press>
          <button type="button" onClick={close} aria-label="Close"><Icon d="m6 6 12 12M18 6 6 18" /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

function Row({ title, value, notes = [], mark }: { title: string; value?: string; notes?: (string | false | undefined)[]; mark?: string }) {
  return (
    <li>
      <span>{title}{mark && <mark>{mark}</mark>}</span>
      {value && <b>{value}</b>}
      {notes.filter(Boolean).map((note) => <small key={note as string}>{note}</small>)}
    </li>
  );
}
const Fold = ({ title, value, open, children }: { title: string; value: string; open?: boolean; children: ReactNode }) => (
  <details open={open}>
    <summary><span>{title}</span><b>{value}</b></summary>
    <ul>{children}</ul>
  </details>
);

export function PostsSheet({ log }: Pick<DeepStats, "log">) {
  const row = (p: DeepStats["log"][number]) => (
    <Row key={p.date + p.site} title={day(p.date)} value={p.site || "Unnamed site"} mark={p.q && "Q"} notes={[p.men && `With ${p.men.join(", ")}${p.more ? ` and ${p.more} more` : ""}`]} />
  );
  if (log.some((p) => p.men) || log.length < 6) return <ul>{log.map(row)}</ul>;
  const months = [...new Set(log.map((p) => p.date.slice(5, 7)))];
  return months.map((m, i) => {
    const posts = log.filter((p) => p.date.slice(5, 7) === m);
    return <Fold key={m} title={MONTH_NAMES[Number(m) - 1]} value={num(posts.length)} open={!i}>{posts.map(row)}</Fold>;
  });
}
export function CrewSheet({ mates }: Pick<DeepStats, "mates">) {
  return mates.map((m, i) => (
    <Fold key={m.name} title={m.name} value={plural(m.posts, "post")} open={!i}>
      <Row title="First on record" value={since(m.first.date)} notes={[m.first.site]} />
      {m.sites.map((x) => <Row key={x.site} title={x.site || "Unnamed site"} value={num(x.posts)} />)}
    </Fold>
  ));
}
export function AosSheet({ aos }: Pick<DeepStats, "aos">) {
  return <ul>{aos.map((a) => <Row key={a.site} title={a.site || "Unnamed site"} value={plural(a.posts, "post")} mark={a.event && "Event"} notes={[`First on record ${since(a.first)}`]} />)}</ul>;
}
export function QsSheet({ qs }: Pick<DeepStats, "qs">) {
  const most = Math.max(...qs.map((q) => q.men));
  return <ul>{qs.map((q) => <Row key={q.date + q.site} title={day(q.date)} value={plural(q.men, "man", "men")} mark={q.men === most ? "Biggest" : undefined} notes={[[q.site, q.fngs > 0 && plural(q.fngs, "FNG")].filter(Boolean).join(", ")]} />)}</ul>;
}
export function EhSheet({ eh }: Pick<DeepStats, "eh">) {
  return <ul>{eh.map((m) => <Row key={m.name} title={m.name} value={plural(m.posts, "post")} notes={[`First post ${since(m.since)}`, m.brought.length > 0 && `Brought out ${m.brought.join(", ")}`]} />)}</ul>;
}
export function TurnoutSheet({ top }: Pick<AoStats, "top">) {
  return <ul>{top.map((t) => <Row key={t.date} title={day(t.date)} value={plural(t.men, "man", "men")} notes={[t.qs.length > 0 && `Q: ${t.qs.join(", ")}`]} />)}</ul>;
}
