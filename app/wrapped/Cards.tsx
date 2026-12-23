"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { DAY_NAMES, MONTH_NAMES, plural, shortDay, type CardKey, type WrappedStats } from "../../lib/wrapped";
import { INK, edge, mineralOf, path, seeded } from "./art";
import { POSTER, drawPoster, loadPosterFonts, posterFacts } from "./poster";
import { Glyph } from "./glyphs";
import { BOX, COAL, Cut, Hexes, Line, Lineup, Names, Press, QUARTZ, RockPattern, Slab, Strata, ground, num, ordinal, type Ground } from "./parts";
import styles from "./wrapped.module.css";

const homeMineral = (s: WrappedStats) => mineralOf(s.home[0]);

export function groundOf(card: CardKey, s: WrappedStats): Ground {
  const home = homeMineral(s).fill;
  // Neighbouring cards never share a ground, so every step down is a visible change of rock.
  const apart = (first: string, second: string) => ground(mineralOf(first).fill === home ? second : first);
  switch (card) {
    case "fng": return QUARTZ;
    case "posts": return apart("Spartan", "Divento");
    case "aos": return ground(s.home[0]);
    case "days": return apart("Rattlesnake Ridge", "The Great Awakening");
    case "weeks": return ground("Hilltop");
    case "q": return ground("Divento");
    case "milestones": return QUARTZ;
    case "crew": return ground("Pinnacle");
    case "type": return ground("Excelsior");
    default: return COAL;
  }
}

function Open({ s }: { s: WrappedStats }) {
  const sites = s.sites.slice(0, 7);
  return (
    <div className={styles.card}>
      <div className={styles.openTop}>
        <Line big>Your 2026 with Bedrock</Line>
        <Press as="h1" max={150} height={300}>{s.name}</Press>
        {!s.fng && (
          <div className={styles.lines}>
            <Line big>{s.posts === 1 ? "Posted" : "First post"} {shortDay(s.opened.date)}{s.opened.site && `, ${s.opened.site}`}</Line>
          </div>
        )}
      </div>
      <Strata scope="o" sites={[...sites].map((x) => x.site)} weights={sites.map((x) => Math.sqrt(x.posts) + 0.6)} height={330} seed={s.name} className={styles.rise} />
    </div>
  );
}

function Fng({ s }: { s: WrappedStats }) {
  const f = s.fng!;
  return (
    <div className={styles.card}>
      <Line big>Your first post</Line>
      <Press as="h2" slip max={230} height={400}>{shortDay(f.date)}</Press>
      <div className={styles.lines}>
        <Line big>{f.site}</Line>
        {f.ehBy && <Line big>EH’d by {f.ehBy}</Line>}
      </div>
      <div className={styles.foot}>
        <Line>One of {num(f.classSize)} new men in {s.year}</Line>
      </div>
      <Strata scope="f" sites={[f.site]} weights={[1]} height={170} seed={s.name + f.date} className={styles.rise} />
    </div>
  );
}

function Posts({ s, ink }: { s: WrappedStats; ink: string }) {
  // One seam in the rock behind the number for every post.
  const rand = seeded(s.name + "posts");
  const gap = Math.min(96, 760 / (s.posts + 1));
  const seams = Array.from({ length: s.posts }, (_, i) =>
    edge(rand, 390, 836 - i * gap, Math.min(16, gap * 0.8), 60).map(([x, y]) => `${x.toFixed(0)} ${y.toFixed(1)}`).join("L"),
  );
  const rank = s.rank
    ? `${s.rank.tied ? "Tied for " : ""}${ordinal(s.rank.place)} of ${num(s.regionPax)} PAX`
    : s.topPercent
      ? `Top ${s.topPercent}% of ${num(s.regionPax)} PAX`
      : `Part of Bedrock’s ${num(s.regionPosts)}`;
  return (
    <div className={styles.card}>
      <svg className={`${styles.seams} ${styles.dig}`} viewBox="0 0 390 844" preserveAspectRatio="none" aria-hidden="true">
        <path d={seams.map((d) => "M" + d).join("")} fill="none" stroke={ink} strokeWidth={Math.min(5, Math.max(0.8, gap * 0.22))} opacity={0.24} />
      </svg>
      <div className={styles.middle}>
        <Press as="h2" slip max={340} height={340}>{num(s.posts)}</Press>
        <Line big>{s.posts === 1 ? "post" : "posts"} in {s.year}</Line>
        <Line big>{rank}</Line>
      </div>
    </div>
  );
}

function Aos({ s }: { s: WrappedStats }) {
  const event = !s.aos.visited;
    const homePosts = s.sites.find((x) => x.site === s.home[0])!.posts;
  const aos = s.sites.filter((x) => !s.events.includes(x));
  const list = aos.slice(0, aos.length > 6 ? 5 : 6);
  const most = list[0]?.posts ?? 1;
  const rest = [
    aos.length > list.length && `${aos.length - list.length} more AOs`,
    ...s.events.map((x) => `${plural(x.posts, "post")} at ${x.site || "an unnamed site"}`),
  ].filter(Boolean).join(", plus ");
  const label = event
    ? "You showed up for"
    : s.home.length > 1
      ? `${s.home.length === 2 ? "Two" : s.home.length} home AOs`
      : s.posts === 1 ? "You posted at" : "Home AO";
  return (
    <div className={styles.card}>
      <Line big>{label}</Line>
      <Names names={s.home.slice(0, 3)} max={130} height={190} />
      <div className={styles.lines}>
        <Line big>
          {plural(homePosts, "post")}{s.home.length > 1 ? " each" : ""}
          {!event && s.sites.length > 1 && `, ${s.aos.visited} of ${s.aos.active} AOs visited`}
        </Line>
      </div>
      {s.sites.length === 1 && <Strata scope="a" sites={s.home} weights={[1]} height={330} seed={s.name + "ao"} className={styles.rise} />}
      {s.sites.length > 1 && <div className={styles.cut}>
        <Cut seed={s.name + "ao"} />
        <ul className={styles.aoList}>
          {list.map((x, i) => (
            <li key={x.site} style={{ "--i": i } as CSSProperties}>
              <span>{x.site}</span>
              <b>{x.posts}</b>
              <svg viewBox="0 0 300 22" preserveAspectRatio="none" aria-hidden="true" style={{ width: `${Math.max(4, (x.posts / most) * 100)}%` }}>
                <rect width="300" height="22" fill={mineralOf(x.site).fill} />
              </svg>
            </li>
          ))}
          {rest && <li className={styles.rest} style={{ "--i": list.length } as CSSProperties}>{rest}</li>}
        </ul>
      </div>}
    </div>
  );
}

function Days({ s, ink }: { s: WrappedStats; ink: string }) {
  const best = Math.max(...s.weekdays);
  const rand = seeded(s.name + "days");
  const depth = 330;
  const wide = 38;
  const hit = ink === INK.coal ? mineralOf("Spartan").fill : mineralOf("Rattlesnake Ridge").fill;
  const n = s.weekdays[s.favoriteDays[0]];
  return (
    <div className={styles.card}>
      <Line big>{s.favoriteDays.length > 1 ? "Your days" : "Your day"}</Line>
      <Names names={s.favoriteDays.map((d) => DAY_NAMES[d])} max={130} height={200} />
      <div className={styles.lines}>
        <Line big>{num(n)} {s.favoriteDays.length > 1 ? "posts each" : `of ${plural(s.posts, "post")}`}</Line>
      </div>
      <svg className={styles.chart} viewBox="0 0 342 400" role="img" aria-label={DAY_NAMES.map((d, i) => `${d} ${s.weekdays[i]}`).join(", ")}>
        {s.weekdays.map((posts, i) => {
          const x = i * ((342 - wide) / 6);
          const d = posts ? 14 + (posts / best) * (depth - 14) : 0;
          const tip: [number, number][] = [[x + wide, 34 + d - rand() * 8], [x + wide * 0.62, 34 + d + rand() * 6], [x + wide * 0.3, 34 + d - 5 - rand() * 5], [x, 34 + d]];
          return (
            <g key={i}>
              <text x={x + wide / 2} y={18} className={styles.tick} textAnchor="middle" fill={ink}>{DAY_NAMES[i].slice(0, 3)}</text>
              {posts > 0 && (
                <path className={styles.bore} style={{ "--i": i } as CSSProperties} d={path([[x, 34], [x + wide, 34], ...tip])} fill={s.favoriteDays.includes(i) ? hit : ink} />
              )}
              <text x={x + wide / 2} y={34 + d + 24} className={styles.tick} textAnchor="middle" fill={ink}>{posts || "–"}</text>
            </g>
          );
        })}
        <rect x="0" y="30" width="342" height="4" fill={ink} />
      </svg>
    </div>
  );
}

function Weeks({ s, ink }: { s: WrappedStats; ink: string }) {
  const months = s.bestMonths.length <= 2 ? s.bestMonths : [];
  const monthPosts = months.length ? s.months[months[0]] : 0;
  // A new man's year starts the week he first posted; the weeks before were never his.
  const since = s.fng ? s.weeks.slice(s.weeks.findIndex((w) => w.posts)) : s.weeks;
  // A handful of posts is shown over the months they fell in, not against a year of gaps.
  const used = s.months.flatMap((n, i) => (n ? [i] : []));
  const monthOf = (week: string) => (week.startsWith(String(s.year)) ? Number(week.slice(5, 7)) - 1 : 0);
  const weeks = s.posts < 12
    ? since.filter((w) => w.posts || (monthOf(w.week) >= used[0] && monthOf(w.week) <= used.at(-1)!))
    : since;
  const start = s.streak ? weeks.findIndex((w) => w.week === s.streak!.from) : -1;
  const inRun = (i: number) => !!s.streak && i >= start && i < start + s.streak.weeks;
  const most = Math.max(...weeks.map((w) => w.posts), 1);
  const monthAt = new Map(MONTH_NAMES.map((m, i) => [
    weeks.findIndex((w, j) => (j ? w.week : s.opened.date.slice(0, 7) + "-01") >= `${s.year}-${String(i + 1).padStart(2, "0")}-01`),
    m.slice(0, 3),
  ]));
  const gold = mineralOf("Rattlesnake Ridge").fill;
  const monthName = months.map((m) => MONTH_NAMES[m]).join(" & ");
  return (
    <div className={styles.card}>
      {s.streak ? (
        <>
          <div className={styles.beside}>
            <Press as="h2" slip max={150} height={150} color={gold} box={190}>{String(s.streak.weeks)}</Press>
            <Line big>weeks<br />in a row</Line>
          </div>
          <div className={styles.lines}>
            {/* The first week of the year starts on Dec 29; the run is counted from Jan 1. */}
            <Line>{shortDay(s.streak.from < `${s.year}-01-01` ? `${s.year}-01-01` : s.streak.from)} to {s.streak.current ? "now" : `the week of ${shortDay(s.streak.to)}`}</Line>
            {monthName && <Line big>{months.length > 1 ? "Best months" : "Best month"}: {monthName}, {plural(monthPosts, "post")}{months.length > 1 ? " each" : ""}</Line>}
          </div>
        </>
      ) : (
        <>
          <Line big>{months.length > 1 ? "Your best months" : "Your best month"}</Line>
          <Names names={months.map((m) => MONTH_NAMES[m])} max={130} height={190} />
          <div className={styles.lines}><Line big>{plural(monthPosts, "post")}{months.length > 1 ? " each" : ""}</Line></div>
        </>
      )}
      <div className={`${styles.chart} ${styles.weeks} ${styles.dig}`} role="img" aria-label={`Posts by week, ${plural(s.weeks.filter((w) => w.posts).length, "week")} with a post`}>
        {weeks.map((w, i) => (
          <div key={w.week}>
            <span>{monthAt.get(i)}</span>
            <i style={{ width: `${w.posts ? 6 + (w.posts / most) * 94 : 2}%`, background: inRun(i) ? gold : ink, opacity: w.posts ? (inRun(i) ? 1 : 0.62) : 0.35 }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Q({ s, ink }: { s: WrappedStats; ink: string }) {
  const q = s.q!;
  return (
    <div className={styles.card}>
      <Line big>You Q’d</Line>
      <div className={styles.beside}>
        <Press as="h2" slip max={190} height={190} box={210} color={mineralOf("Rattlesnake Ridge").fill}>{String(q.count)}</Press>
        <Line big>{q.count === 1 ? "time" : "times"}</Line>
      </div>
      <div className={styles.lines}>
        {q.first
          ? <Line big>First recorded Q: {shortDay(q.first.date)}{q.first.site && `, ${q.first.site}`}</Line>
          : q.reached ? <Line big>{ordinal(q.reached.target)} recorded Q: {shortDay(q.reached.date)}</Line>
          : q.topSite && <Line big>{q.count === 1 ? "At" : "Most at"} {q.topSite}</Line>}
        {q.menLed > 0 && <Line big>{plural(q.menLed, "man", "men")} followed your lead</Line>}
      </div>
      {q.menLed > 0 && <Hexes count={q.menLed} ink={ink} />}
    </div>
  );
}

function Milestones({ s }: { s: WrappedStats }) {
  const last = s.milestones.at(-1)!;
  const top = s.nextMilestone ?? last.target + 100;
  const surface = edge(seeded(s.name + "m"), 96, (1 - s.recordedPosts / top) * 400, 8, 24);
  const d = path([...surface, [96, 400], [0, 400]]);
  const reached = new Map(s.milestones.map((m) => [m.target, m.date]));
  const ticks = [...new Set([...Array.from({ length: Math.floor(top / 100) }, (_, i) => (i + 1) * 100), ...reached.keys(), top])];
  return (
    <div className={styles.card}>
      <Line big>You reached</Line>
      <Press as="h2" slip max={190} height={190} color={mineralOf("Spartan").fill}>{num(last.target)}</Press>
      <div className={styles.lines}>
        <Line big>recorded posts on {shortDay(last.date)}</Line>
      </div>
      <div className={`${styles.chart} ${styles.gauge}`} role="img" aria-label={`${plural(s.recordedPosts, "post")} recorded, ${top - s.recordedPosts} to go until ${top}`}>
        <svg viewBox="0 0 96 400" preserveAspectRatio="none" aria-hidden="true">
          <defs><RockPattern id="mile" m={mineralOf("Excelsior")} /></defs>
          <g className={styles.dig}>
            <path d={d} fill={mineralOf("Excelsior").fill} />
            <path d={d} fill="url(#mile)" />
          </g>
        </svg>
        {ticks.map((n) => {
          const date = reached.get(n);
          const named = !!date || n === top;
          return (
            <p key={n} className={named ? styles.named : ""} style={{ bottom: `${(n / top) * 100}%` }}>
              {named && <><b>{num(n)}</b> {date ? shortDay(date) : `${top - s.recordedPosts} to go`}</>}
            </p>
          );
        })}
      </div>
    </div>
  );
}

const BANDS = ["Rattlesnake Ridge", "Spartan", "The Great Awakening", "Hilltop", "Excelsior", "Divento", "Asylum", "Trailhead"];
function Eh({ s }: { s: WrappedStats }) {
  const { count, men } = s.eh!;
  const shown = men.slice(0, 8);
  const more = count - shown.length;
  const many = shown.length > 4;
  return (
    <div className={`${styles.card} ${styles.flush}`}>
      <div className={styles.inset}>
        <Line big>You EH’d</Line>
        <div className={styles.beside}>
          <Press as="h2" slip max={many ? 120 : 240} height={300} box={250} color={mineralOf("Excelsior").fill}>{String(count)}</Press>
          <Line big>{count === 1 ? "new man" : "new men"}</Line>
        </div>
        {shown.length > 0 && more > 0 && <div className={styles.lines}><Line>{shown.length} shown, {more} more</Line></div>}
      </div>
      <ul className={styles.bands}>
        {shown.map((man, i) => {
          const m = mineralOf(BANDS[i % BANDS.length]);
          return (
            <li key={man.name} style={{ color: m.ink, "--i": i } as CSSProperties}>
              <Slab fill={m.fill} seed={man.name} />
              <Press box={many ? 230 : BOX} max={many ? 48 : 110} height={many ? 40 : 86}>{man.name}</Press>
              <Line>{plural(man.posts, "post")}</Line>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Crew({ s, guess, onGuess }: { s: WrappedStats; guess: string | null | undefined; onGuess: (name: string) => void }) {
  if (!s.buddies)
    return (
      <div className={styles.card}>
        <Line big>You posted with</Line>
        <div className={styles.beside}>
          <Press as="h2" slip max={230} height={230} box={230}>{num(s.crew)}</Press>
          <Line big>{s.crew === 1 ? "other man" : "other men"}</Line>
        </div>
        <Hexes count={s.crew} ink={mineralOf("Pinnacle").ink} />
      </div>
    );
  if (s.lineup && guess === undefined)
    return (
      <div className={`${styles.card} ${styles.flush}`}>
        <div className={styles.inset}>
          <Press as="h2" max={104} height={260}>Who’s your twin?</Press>
          <div className={styles.lines}><Line big>The man you posted with most</Line></div>
        </div>
        <Lineup options={s.lineup.map((name) => ({ label: name, pick: () => onGuess(name) }))} />
      </div>
    );
  const { names, posts } = s.buddies;
  const other = mineralOf("Outpost");
  return (
    <div className={`${styles.card} ${styles.fault}`}>
      <Line big>{guess && names.includes(guess) ? "You called it. Your twin" : names.length > 1 ? "Your twins" : "Your twin"}</Line>
      <div className={styles.faultMine}><Press max={130} height={names.length > 1 ? 150 : 190}>{s.name}</Press></div>
      <div className={styles.faultTheirs} style={{ background: other.fill, color: other.ink }}>
        <Names names={names} max={130} height={names.length > 2 ? 230 : 190} />
        <div className={styles.lines}>
          <Line big>{plural(posts, "post")} together{names.length > 1 ? ` with ${names.length === 2 ? "both" : "each"}` : ""}</Line>
          <Line>{plural(s.crew, "man", "men")} posted with you in {s.year}</Line>
        </div>
      </div>
    </div>
  );
}

function Type({ s }: { s: WrappedStats }) {
  const home = homeMineral(s);
  return (
    <div className={styles.card}>
      <Line big>Your PAX type</Line>
      <Press as="h2" max={130} height={210}>{s.type.name}</Press>
      <div className={styles.lines}><Line big>{s.type.evidence}</Line></div>
      {/* The hexagon from the Bedrock patch, ringed with his home AO's rock. */}
      <svg className={`${styles.chart} ${styles.badge}`} viewBox="0 0 342 390" aria-hidden="true">
        <defs><RockPattern id="type" m={home} scale={1.4} /></defs>
        <path d="M171 0L342 98V292L171 390L0 292V98Z" fill={INK.coal} />
        <path d="M171 14L330 105V285L171 376L12 285V105Z" fill={home.fill} />
        <path d="M171 14L330 105V285L171 376L12 285V105Z" fill="url(#type)" />
        <path d="M171 50L298 123V267L171 340L44 267V123Z" fill={INK.coal} />
        <g transform="translate(91 115) scale(1.6)" fill={INK.quartz}><Glyph type={s.type.key} /></g>
      </svg>
    </div>
  );
}

const savedName = (s: WrappedStats) => `bedrock-wrapped-${s.year}-${s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.png`;

function Summary({ s, still }: { s: WrappedStats; still: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [note, setNote] = useState("");
  const [image, setImage] = useState("");
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    let frame = 0, live = true;
    const paint = () => {
      if (!live) return;
      if (still) return drawPoster(ctx, s);
      const from = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - from) / 1500));
        drawPoster(ctx, s, 1 - Math.pow(1 - t, 4));
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    loadPosterFonts().then(paint, paint);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
    };
  }, [s, still]);
  useEffect(() => () => { if (image) URL.revokeObjectURL(image); }, [image]);

  async function save() {
    setNote("");
    // Drawn again in full, in case the core is still rising on screen.
    const full = document.createElement("canvas");
    full.width = POSTER.width;
    full.height = POSTER.height;
    await loadPosterFonts().catch(() => {});
    drawPoster(full.getContext("2d")!, s);
    const blob = await new Promise<Blob | null>((done) => full.toBlob(done, "image/png"));
    if (!blob) return setNote("Couldn’t make the image. Try a screenshot.");
    const file = new File([blob], savedName(s), { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    // Browsers inside other apps often block downloads, so show the image to press and hold.
    setImage(URL.createObjectURL(blob));
  }
  async function share() {
    setNote("");
    const url = location.origin + location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote("Link copied");
    } catch {
      setNote(url);
    }
  }
  return (
    <div className={`${styles.card} ${styles.summary}`}>
      <canvas ref={canvas} width={POSTER.width} height={POSTER.height} role="img" aria-label={`${s.name}, ${plural(s.posts, "post")} in ${s.year}. ${s.type.name}. ${posterFacts(s).map((f) => f.join(": ")).join(". ")}.`} />
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={save}>Save image</button>
        <button type="button" onClick={share}>Share link</button>
      </div>
      <p className={styles.note} role="status">{note}</p>
      {image && (
        <div className={styles.saved} role="dialog" aria-modal="true" aria-label="Your image">
          {/* eslint-disable-next-line @next/next/no-img-element -- a local blob, not a served image */}
          <img src={image} alt={`${s.name}’s 2026 Wrapped`} />
          <p>Press and hold the image to save it</p>
          <div className={styles.actions}>
            <a className={styles.primary} href={image} download={savedName(s)}>Download</a>
            <button type="button" autoFocus onClick={() => setImage("")}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Card({ card, s, still, guess, onGuess }: { card: CardKey; s: WrappedStats; still: boolean; guess: string | null | undefined; onGuess: (name: string) => void }) {
  const { ink } = groundOf(card, s);
  switch (card) {
    case "open": return <Open s={s} />;
    case "fng": return <Fng s={s} />;
    case "posts": return <Posts s={s} ink={ink} />;
    case "aos": return <Aos s={s} />;
    case "days": return <Days s={s} ink={ink} />;
    case "weeks": return <Weeks s={s} ink={ink} />;
    case "q": return <Q s={s} ink={ink} />;
    case "milestones": return <Milestones s={s} />;
    case "eh": return <Eh s={s} />;
    case "crew": return <Crew s={s} guess={guess} onGuess={onGuess} />;
    case "type": return <Type s={s} />;
    case "summary": return <Summary s={s} still={still} />;
  }
}
/** Spoken when a card opens. */
export const CARD_LABEL: Record<CardKey, string> = {
  open: "Your 2026 with Bedrock",
  fng: "First post",
  posts: "Posts",
  aos: "AOs",
  days: "Weekdays",
  weeks: "Weeks",
  q: "Qs",
  milestones: "Milestones",
  eh: "Men you EH’d",
  crew: "Your twin",
  type: "PAX type",
  summary: "Summary",
};
