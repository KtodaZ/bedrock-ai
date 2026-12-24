import Link from "next/link";
import type { ReactNode } from "react";
import { MONTH_NAMES, plural, type WrappedStats } from "../../lib/wrapped";
import type { RegionCardKey, RegionStats } from "../../lib/wrappedRegion";
import { INK, rockOf } from "./art";
import { BLACK, CHALK, GOLD, Line, Ore, Press, Scene, Shafts, Slab, num, on, type Ground } from "./parts";
import styles from "./wrapped.module.css";

export const REGION_LABEL: Record<RegionCardKey, string> = {
  bedrock: "All of Bedrock",
  total: "What Bedrock posted",
  fngs: "First-timers",
  aos: "Every AO",
  leaders: "Men who led",
  yours: "Now see yours",
};
export const REGION_GROUNDS: Record<RegionCardKey, Ground> = {
  bedrock: BLACK,
  total: GOLD,
  fngs: BLACK,
  aos: BLACK,
  leaders: CHALK,
  yours: BLACK,
};

/** Bedrock's year. With `me`, each card also says which part of it was his. */
export function RegionCard({ card, s, me, verdict }: { card: RegionCardKey; s: RegionStats; me?: WrappedStats; verdict: ReactNode }) {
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
      const most = Math.max(...s.months);
      return (
        <div className={styles.card}>
          {verdict}
          <Line big>We posted</Line>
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
      const steps: [number, string, string][] = [[ten, "hit 10 or more posts", INK.gold], [five - ten, "hit 5 to 9", INK.chalk], [back - five, "hit 2 to 4", INK.dust], [count - back, "posted once", INK.slate]];
      const mine = me?.fng ? "You were one of them" : me?.eh ? `You brought ${num(me.eh.count)} of them` : "";
      return (
        <div className={styles.card}>
          <Line big>New men on the crew</Line>
          <Press as="h2" struck max={180} height={180} color={INK.gold}>{num(count)}</Press>
          {mine && <div className={styles.lines}><Line big>{mine}</Line></div>}
          <ul className={styles.key}>
            {steps.filter(([n]) => n > 0).map(([n, what, fill]) => <li key={what}><i style={{ background: fill }} /><b>{num(n)}</b> {what}</li>)}
          </ul>
          <Ore count={count} fill={(i) => (i < ten ? INK.gold : i < five ? INK.chalk : i < back ? INK.dust : INK.slate)} cut={INK.black} />
        </div>
      );
    }
    case "aos":
      return (
        <div className={`${styles.card} ${styles.flush}`}>
          <div className={styles.inset}>
            <Press as="h2" max={64} height={120}>{`${s.aos.length} AOs, one crew`}</Press>
            {me && me.aos.visited > 0 && <div className={styles.lines}><Line>Your home AO, in gold: {me.home.join(", ")}</Line></div>}
          </div>
          <ul className={`${styles.bands} ${styles.aos}`}>
            {s.aos.map((ao, i) => {
              const { fill, ink } = rockOf(ao.site, me?.home.includes(ao.site));
              return (
                <li key={ao.site} style={on({ bg: fill, ink }, { "--i": i, background: "none" })}>
                  <Slab fill={fill} seed={ao.site} />
                  <Press box={188} max={38} height={38}>{ao.site.replace(/ /g, "\u00a0")}</Press>
                  <p><b>{plural(ao.posts, "post")}</b> {plural(ao.men, "man", "men")}</p>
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
            {me?.q && <Line big>You were one of the {num(me.q.first ? first : count)}</Line>}
          </div>
          <Ore count={count} fill={(i) => (i < first ? INK.gold : INK.black)} cut={INK.chalk} />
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
