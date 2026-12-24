import type { CSSProperties, ReactNode } from "react";
import { MONTH_NAMES, plural, shortDay } from "../../lib/wrapped";
import type { AoCardKey, AoStats } from "../../lib/wrappedAo";
import { INK } from "./art";
import { BLACK, CHALK, GOLD, Line, Press, Scene, Shafts, num, type Ground } from "./parts";
import styles from "./wrapped.module.css";

export const AO_GROUNDS: Record<AoCardKey, Ground> = { ao: BLACK, turnout: CHALK, regulars: GOLD };
export const aoLabel = (card: AoCardKey, s: AoStats) =>
  ({ ao: `Your site, ${s.site}`, turnout: `Turnout at ${s.site}`, regulars: `Regulars at ${s.site}` })[card];

/** The extra chapter for the man who runs an AO. */
export function AoCard({ card, s, verdict, dig }: { card: AoCardKey; s: AoStats; verdict: ReactNode; dig: ReactNode }) {
  const best = Math.max(...s.months);
  if (card === "ao")
    return (
      <div className={styles.card}>
        <Line big>{s.with.length ? `Foreman, with ${s.with.join(" and ")}` : "And you’re the foreman of"}</Line>
        <Press as="h2" struck max={120} height={200} color={INK.gold}>{s.site}</Press>
        <div className={styles.lines}>
          <Line big>{plural(s.posts, "post")} from {plural(s.men, "man", "men")}</Line>
          <Line>{plural(s.workouts, "workout")} in 2026{s.his > 0 && `, and you were at ${s.his}`}</Line>
        </div>
        <Scene art="foreman" />
      </div>
    );
  if (card === "turnout")
    return (
      <div className={styles.card}>
        <Line big>{s.site} averaged</Line>
        <div className={styles.beside}>
          <Press as="h2" struck max={170} height={170} box={200}>{String(s.average)}</Press>
          <Line big>men a<br />workout</Line>
        </div>
        <div className={styles.lines}>
          <Line big>Biggest crew: {s.biggest.men} on {shortDay(s.biggest.date)}</Line>
          <Line>Posts by month</Line>
        </div>
        {dig}
        <Shafts values={s.months} labels={MONTH_NAMES.map((m) => m[0])} names={MONTH_NAMES} best={(i) => s.months[i] === best} ink={INK.black} hit={INK.gold} />
      </div>
    );
  const facts: [number, string][] = [
    [s.firstPosts, s.firstPosts === 1 ? "man’s first post ever" : "men’s first post ever"],
    [s.qs, s.qs === 1 ? "man led it" : "different men led it"],
    [s.firstQs, s.firstQs === 1 ? "man led for the first time on record" : "men led for the first time on record"],
  ];
  return (
    <div className={styles.card}>
      {verdict}
      <Line big>Your regulars at {s.site}</Line>
      <ol className={styles.roll}>
        {s.regulars.map((man, i) => (
          <li key={man.name} style={{ "--i": i } as CSSProperties}>
            <Press box={236} max={70} height={66}>{man.name}</Press>
            <Line>{plural(man.posts, "post")}</Line>
          </li>
        ))}
      </ol>
      <ul className={styles.facts}>
        {facts.filter(([n]) => n > 0).map(([n, what]) => <li key={what}><Press box={96} max={74} height={74}>{num(n)}</Press><Line big>{what}</Line></li>)}
      </ul>
    </div>
  );
}
