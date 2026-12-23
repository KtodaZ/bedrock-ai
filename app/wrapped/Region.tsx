"use client";
import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import { MONTH_NAMES, plural, shortDay } from "../../lib/wrapped";
import { aoFact, guesses, regionCards, type RegionCardKey, type RegionStats } from "../../lib/wrappedRegion";
import { INK, mineralOf } from "./art";
import Deck from "./Deck";
import { COAL, Hexes, Line, Lineup, Press, QUARTZ, Slab, Strata, ground, num, type Ground } from "./parts";
import styles from "./wrapped.module.css";

const GOLD = mineralOf("Rattlesnake Ridge").fill;
const RED = mineralOf("Spartan").fill;
const ORANGE = mineralOf("Excelsior").fill;

function Open({ s, film }: { s: RegionStats; film: string | null }) {
  return (
    <div className={styles.card}>
      <div className={styles.openTop}>
        {film && <video className={styles.film} src={film} controls playsInline preload="metadata" aria-label="The 2026 Bedrock Wrapped film" />}
        <Line big>Bedrock Wrapped {s.year}</Line>
        <Press as="h1" max={104} height={film ? 200 : 300}>Look what we did together</Press>
      </div>
      <Strata scope="o" sites={s.aos.map((x) => x.site)} weights={s.aos.map((x) => x.posts)} height={420} seed="region" className={styles.rise} />
    </div>
  );
}

type Guess = number | null | undefined;
function Ask({ question, options, onGuess }: { question: string; options: number[]; onGuess: (n: number) => void }) {
  return (
    <div className={`${styles.card} ${styles.flush}`}>
      <div className={styles.inset}><Press as="h2" max={92} height={290}>{question}</Press></div>
      <Lineup options={options.map((n) => ({ label: num(n), pick: () => onGuess(n) }))} />
    </div>
  );
}

function Posts({ s, right }: { s: RegionStats; right: boolean }) {
  const most = Math.max(...s.months);
  return (
    <div className={styles.card}>
      <Line big>{right ? "You called it. We posted" : "We posted"}</Line>
      <Press as="h2" slip max={230} height={200}>{num(s.posts)}</Press>
      <div className={styles.lines}>
        <Line big>times in {s.year}</Line>
        <Line big>{plural(s.workouts, "workout")}, {plural(s.men, "man", "men")}</Line>
      </div>
      <div className={`${styles.chart} ${styles.months}`} role="img" aria-label={MONTH_NAMES.map((m, i) => `${m} ${s.months[i]}`).join(", ")}>
        {s.months.map((n, i) => (
          <div key={i} style={{ "--i": i } as CSSProperties}>
            <div>
              <i style={{ height: `${(n / most) * 100}%`, background: n === most ? GOLD : INK.quartz }} />
              {n === most && <b>{n}</b>}
            </div>
            <span>{MONTH_NAMES[i][0]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Fngs({ s, right }: { s: RegionStats; right: boolean }) {
  const { count, back, five, ten } = s.fngs;
  const steps: [number, string, string[]][] = [
    [back, "came back", [RED, ORANGE, GOLD]],
    [five, "made it to five", [RED, ORANGE]],
    [ten, "made it to ten", [RED]],
  ];
  return (
    <div className={styles.card}>
      <Line big>{right ? "You called it. First-timers" : "First-timers"}</Line>
      <Press as="h2" slip max={210} height={200}>{num(count)}</Press>
      <ul className={styles.key}>
        {steps.filter(([n]) => n > 0).map(([n, what, fills]) => (
          <li key={what}>
            <svg viewBox="0 0 66 22" aria-hidden="true">
              {fills.map((fill, i) => <path key={i} d={`M${11 + i * 22} 0l9.5 5.5v11l-9.5 5.5l-9.5 -5.5v-11z`} fill={fill} />)}
            </svg>
            <b>{num(n)}</b> {what}
          </li>
        ))}
      </ul>
      <Hexes count={count} ink={(i) => (i < ten ? RED : i < five ? ORANGE : i < back ? GOLD : INK.coal)} />
    </div>
  );
}

function Aos({ s }: { s: RegionStats }) {
  return (
    <div className={`${styles.card} ${styles.flush}`}>
      <div className={styles.inset}><Press as="h2" max={64} height={120}>Every AO had its own sound</Press></div>
      <ul className={`${styles.bands} ${styles.aos}`}>
        {s.aos.map((ao, i) => {
          const m = mineralOf(ao.site);
          return (
            <li key={ao.site} style={{ color: m.ink, "--i": i } as CSSProperties}>
              <Slab fill={m.fill} seed={ao.site} />
              <Press box={188} max={40} height={40}>{ao.site.replace(/ /g, "\u00a0")}</Press>
              <p><b>{plural(ao.posts, "post")}</b>{aoFact(ao)}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Genre({ s }: { s: RegionStats }) {
  const split: [string, number, string][] = [["Running", 100 - s.beatdown, "Rattlesnake Ridge"], ["Beatdown", s.beatdown, "Spartan"]];
  return (
    <div className={`${styles.card} ${styles.flush}`}>
      <div className={styles.inset}>
        <Line big>What was our genre?</Line>
        <div className={styles.beside}>
          <Press as="h2" slip max={190} height={190} box={235}>{`${s.beatdown}%`}</Press>
          <Line big>beatdown</Line>
        </div>
        <div className={styles.lines}><Line>Coupons were not consulted.</Line></div>
      </div>
      <ul className={`${styles.bands} ${styles.split}`}>
        {split.map(([name, share, site], i) => (
          <li key={name} style={{ color: mineralOf(site).ink, flexGrow: share, "--i": i } as CSSProperties}>
            <Slab fill={mineralOf(site).fill} seed={name} height={name === "Running" ? 170 : 420} />
            <Press max={110} height={name === "Running" ? 60 : 110} box={name === "Running" ? 220 : 342}>{name}</Press>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Leaders({ s }: { s: RegionStats }) {
  const { count, first } = s.leaders;
  return (
    <div className={styles.card}>
      <Line big>Leadership wasn’t a solo act</Line>
      <Press as="h2" slip max={210} height={200} color={GOLD}>{num(count)}</Press>
      <div className={styles.lines}>
        <Line big>different men led a workout</Line>
        {first > 0 && <Line big><span style={{ color: GOLD }}>{num(first)}</span> for the first time on record</Line>}
      </div>
      <Hexes count={count} ink={(i) => (i < first ? GOLD : INK.quartz)} />
    </div>
  );
}

/** Every AO on a ring, joined by the men who posted at both. The closest pair stands top and bottom. */
function Connected({ s }: { s: RegionStats }) {
  const { twoPlus, all, pairs } = s.connected;
  const top = pairs[0];
  const others = s.aos.map((x) => x.site).filter((x) => x !== top.a && x !== top.b);
  const right = Math.ceil(others.length / 2);
  const place = new Map<string, [number, number]>();
  const put = (site: string, degrees: number) => place.set(site, [171 + 146 * Math.sin((degrees * Math.PI) / 180), 180 - 146 * Math.cos((degrees * Math.PI) / 180)]);
  put(top.a, 0);
  put(top.b, 180);
  others.forEach((site, i) => put(site, i < right ? (180 / (right + 1)) * (i + 1) : 180 + (180 / (others.length - right + 1)) * (i - right + 1)));
  return (
    <div className={styles.card}>
      <Line big>More connected than you think</Line>
      <div className={styles.beside}>
        <Press as="h2" slip max={150} height={150} box={215} color={GOLD}>{num(twoPlus)}</Press>
        <Line big>men at two<br />or more AOs</Line>
      </div>
      <div className={styles.lines}>
        {all > 0 && <Line big>{num(all)} posted at all {s.aos.length === 11 ? "eleven" : s.aos.length}</Line>}
        <Line>{top.a} and {top.b} shared the most: {plural(top.men, "man", "men")}</Line>
      </div>
      <svg className={styles.chart} viewBox="0 0 342 360" role="img" aria-label={pairs.slice(0, 5).map((p) => `${p.a} and ${p.b}, ${p.men} men`).join("; ")}>
        {[...pairs].reverse().map((p, i) => {
          const [x1, y1] = place.get(p.a)!, [x2, y2] = place.get(p.b)!;
          const share = p.men / top.men;
          return <path key={p.a + p.b} className={styles.thread} style={{ "--i": i } as CSSProperties} pathLength={1} d={`M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`} stroke={p === top ? GOLD : INK.quartz} strokeWidth={p === top ? 8 : 0.6 + share * 4} opacity={p === top ? 1 : 0.12 + share * share * 0.6} />;
        })}
        {s.aos.map(({ site }) => {
          const [x, y] = place.get(site)!;
          return <path key={site} d={`M${x} ${y - 25}l21.7 12.5v25l-21.7 12.5l-21.7 -12.5v-25z`} fill={mineralOf(site).fill} stroke={INK.coal} strokeWidth="4" />;
        })}
      </svg>
    </div>
  );
}

const NEXT = [["More second posts", "Trailhead"], ["More first Qs", "Divento"], ["One AO you’ve never been to", "Excelsior"]];
function Next() {
  return (
    <div className={`${styles.card} ${styles.flush}`}>
      <div className={styles.inset}><Press as="h2" max={150} height={220}>Next year</Press></div>
      <ul className={`${styles.bands} ${styles.wishes}`}>
        {NEXT.map(([wish, site], i) => (
          <li key={wish} style={{ color: mineralOf(site).ink, "--i": i } as CSSProperties}>
            <Slab fill={mineralOf(site).fill} seed={wish} />
            <Press max={62} height={110}>{wish}</Press>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Yours({ s }: { s: RegionStats }) {
  return (
    <div className={styles.card}>
      <Line big>That was our year</Line>
      <Press as="h2" max={150} height={300}>Now see yours</Press>
      <Link className={`${styles.primary} ${styles.cta}`} href="/wrapped/find">Find your name</Link>
      <div className={styles.lines}><Line big>Same gloom. Bigger circle.</Line></div>
      <Strata scope="y" sites={s.aos.map((x) => x.site).reverse()} weights={s.aos.map(() => 1)} height={300} seed="yours" className={styles.rise} />
    </div>
  );
}

const LABEL: Record<RegionCardKey, string> = {
  open: "Look what we did together",
  posts: "Posts",
  fngs: "First-timers",
  aos: "Every AO",
  genre: "Our genre",
  leaders: "Men who led",
  connected: "Connected AOs",
  next: "Next year",
  yours: "Now see yours",
};
const GROUND: Record<RegionCardKey, Ground> = {
  open: COAL,
  posts: ground("Hilltop"),
  fngs: QUARTZ,
  aos: COAL,
  genre: ground("Pinnacle"),
  leaders: ground("Divento"),
  connected: COAL,
  next: QUARTZ,
  yours: COAL,
};

/** What Bedrock did together, leading into "now see yours". */
export default function Region({ stats: s, film, start }: { stats: RegionStats; film: string | null; start?: string }) {
  // undefined until he picks or moves on; null when he moved on.
  const [posts, setPosts] = useState<Guess>();
  const [fngs, setFngs] = useState<Guess>();
  const askPosts = guesses(s.posts, "posts");
  const askFngs = guesses(s.fngs.count, "fngs");
  const render: Record<RegionCardKey, ReactNode> = {
    open: <Open s={s} film={film} />,
    posts: posts === undefined
      ? <Ask question="How many times did we post?" options={askPosts.options} onGuess={setPosts} />
      : <Posts s={s} right={posts === askPosts.right} />,
    fngs: fngs === undefined
      ? <Ask question="How many first-timers?" options={askFngs.options} onGuess={setFngs} />
      : <Fngs s={s} right={fngs === askFngs.right} />,
    aos: <Aos s={s} />,
    genre: <Genre s={s} />,
    leaders: <Leaders s={s} />,
    connected: <Connected s={s} />,
    next: <Next />,
    yours: <Yours s={s} />,
  };
  const ask: Partial<Record<RegionCardKey, { label: string; skip: () => void }>> = {
    posts: posts === undefined ? { label: "How many times did we post?", skip: () => setPosts(null) } : undefined,
    fngs: fngs === undefined ? { label: "How many first-timers?", skip: () => setFngs(null) } : undefined,
  };
  return (
    <Deck
      cards={regionCards(s).map((key) => ({ key, label: LABEL[key], ground: GROUND[key], ask: ask[key], render: () => render[key] }))}
      start={start}
      seed="region"
      heading={`${s.year} Bedrock Wrapped`}
      title={`Bedrock, through ${shortDay(s.asOf)}`}
      exit={<Link className={styles.jump} href="/wrapped/find">See yours</Link>}
    />
  );
}
