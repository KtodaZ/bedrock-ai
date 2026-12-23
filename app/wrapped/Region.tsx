import Link from "next/link";
import type { CSSProperties } from "react";
import { MONTH_NAMES, plural, type WrappedStats } from "../../lib/wrapped";
import { aoFact, guesses, type RegionCardKey, type RegionStats } from "../../lib/wrappedRegion";
import { INK, rockOf } from "./art";
import { BLACK, CHALK, GOLD, Line, Lineup, Ore, Press, Scene, Shafts, Slab, num, on, type Ground } from "./parts";
import styles from "./wrapped.module.css";

export const REGION_LABEL: Record<RegionCardKey, string> = {
  bedrock: "All of Bedrock",
  total: "What Bedrock posted",
  fngs: "First-timers",
  aos: "Every AO",
  leaders: "Men who led",
  connected: "Connected AOs",
  yours: "Now see yours",
};
export const REGION_GROUNDS: Record<RegionCardKey, Ground> = {
  bedrock: BLACK,
  total: GOLD,
  fngs: BLACK,
  aos: BLACK,
  leaders: CHALK,
  connected: BLACK,
  yours: BLACK,
};
export type Guess = number | null | undefined;

/** Bedrock's year. With `me`, each card also says which part of it was his. */
export function RegionCard({ card, s, me, guess, onGuess }: { card: RegionCardKey; s: RegionStats; me?: WrappedStats; guess: Guess; onGuess: (n: number) => void }) {
  switch (card) {
    case "bedrock":
      return (
        <div className={styles.card}>
          <Line big>{me ? "You weren’t digging alone" : `Bedrock’s ${s.year}`}</Line>
          <Press as="h2" struck max={104} height={280}>Look what we did together</Press>
          <div className={styles.lines}><Line big>{plural(s.men, "man", "men")}, {s.aos.length} AOs, {plural(s.workouts, "workout")}</Line></div>
          <Scene art="crew" wide />
        </div>
      );
    case "total": {
      const ask = guesses(s.posts);
      if (guess === undefined)
        return (
          <div className={`${styles.card} ${styles.flush}`}>
            <div className={styles.inset}><Press as="h2" max={92} height={290}>How many times did we post?</Press></div>
            <Lineup over="gold" options={ask.options.map((n) => ({ label: num(n), pick: () => onGuess(n) }))} />
          </div>
        );
      const most = Math.max(...s.months);
      return (
        <div className={styles.card}>
          <Line big>{guess === ask.right ? "You called it. We posted" : "We posted"}</Line>
          <Press as="h2" struck max={200} height={190}>{num(s.posts)}</Press>
          <div className={styles.lines}>
            <Line big>times in {s.year}{me && `, and ${me.posts === 1 ? "one was" : `${num(me.posts)} were`} yours`}</Line>
            <Line>Posts by month</Line>
          </div>
          <Shafts values={s.months} labels={MONTH_NAMES.map((m) => m[0])} names={MONTH_NAMES} best={(i) => s.months[i] === most} ink={INK.black} hit={INK.chalk} />
        </div>
      );
    }
    case "fngs": {
      const { count, back, five, ten } = s.fngs;
      const steps: [number, string, string][] = [[ten, "made it to ten posts", INK.gold], [five - ten, "made it to five", INK.chalk], [back - five, "came back", INK.dust], [count - back, "still owe us a second", INK.iron]];
      const mine = me?.fng ? "You were one of them" : me?.eh ? `You brought ${num(me.eh.count)} of them` : "";
      return (
        <div className={styles.card}>
          <Line big>New men on the crew</Line>
          <Press as="h2" struck max={180} height={180} color={INK.gold}>{num(count)}</Press>
          {mine && <div className={styles.lines}><Line big>{mine}</Line></div>}
          <ul className={styles.key}>
            {steps.filter(([n]) => n > 0).map(([n, what, fill]) => <li key={what}><i style={{ background: fill }} /><b>{num(n)}</b> {what}</li>)}
          </ul>
          <Ore count={count} fill={(i) => (i < ten ? INK.gold : i < five ? INK.chalk : i < back ? INK.dust : INK.iron)} cut={INK.black} />
        </div>
      );
    }
    case "aos":
      return (
        <div className={`${styles.card} ${styles.flush}`}>
          <div className={styles.inset}>
            <Press as="h2" max={64} height={120}>{`${s.aos.length} shafts, one mine`}</Press>
            {me && me.aos.visited > 0 && <div className={styles.lines}><Line>Your gold vein: {me.home.join(", ")}</Line></div>}
          </div>
          <ul className={`${styles.bands} ${styles.aos}`}>
            {s.aos.map((ao, i) => {
              const { fill, ink } = rockOf(ao.site, me?.home.includes(ao.site));
              return (
                <li key={ao.site} style={on({ bg: fill, ink }, { "--i": i, background: "none" })}>
                  <Slab fill={fill} seed={ao.site} />
                  <Press box={188} max={38} height={38}>{ao.site.replace(/ /g, "\u00a0")}</Press>
                  <p><b>{plural(ao.posts, "post")}</b>{aoFact(ao)}</p>
                </li>
              );
            })}
          </ul>
        </div>
      );
    case "leaders": {
      const { count, first } = s.leaders;
      return (
        <div className={styles.card}>
          <Line big>Everybody gets a turn up front</Line>
          <Press as="h2" struck max={190} height={180}>{num(count)}</Press>
          <div className={styles.lines}>
            <Line big>different men led a workout</Line>
            {first > 0 && <Line big><mark>{num(first)}</mark> for the first time on record</Line>}
            {me?.q && <Line big>You were one of them</Line>}
          </div>
          <Ore count={count} fill={(i) => (i < first ? INK.gold : INK.black)} cut={INK.chalk} />
        </div>
      );
    }
    case "connected": {
      const { twoPlus, all, pairs } = s.connected;
      const visited = me?.aos.visited ?? 0;
      const top = pairs.slice(0, 5);
      return (
        <div className={styles.card}>
          <Line big>The tunnels all connect</Line>
          <div className={styles.beside}>
            <Press as="h2" struck max={150} height={150} box={205} color={INK.gold}>{num(twoPlus)}</Press>
            <Line big>men at two<br />or more AOs</Line>
          </div>
          <div className={styles.lines}>
            {all > 0 && <Line big>{num(all)} worked all {s.aos.length}{visited === s.aos.length ? ", including you" : ""}</Line>}
            {visited > 0 && visited < s.aos.length && <Line>You worked {visited}</Line>}
          </div>
          <ul className={styles.tunnels} aria-label="Men who posted at both">
            {top.map((p, i) => (
              <li key={p.a + p.b} style={{ "--i": i } as CSSProperties}>
                <span>{p.a}</span><span>{p.b}</span>
                <i style={{ height: `calc(${(8 + (p.men / top[0].men) ** 3 * 22).toFixed(1)} * var(--u))` }}>{p.men} men</i>
              </li>
            ))}
          </ul>
        </div>
      );
    }
    case "yours":
      return (
        <div className={styles.card}>
          <Line big>That was our year</Line>
          <Press as="h2" struck max={150} height={260}>Now see yours</Press>
          <Link className={`${styles.primary} ${styles.cta}`} href="/wrapped">Enter your name</Link>
          <Scene art="strike" />
        </div>
      );
  }
}
