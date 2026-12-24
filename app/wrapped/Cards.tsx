"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { DAY_NAMES, MONTH_NAMES, monthYear, plural, shortDay, type CardKey, type WrappedStats } from "../../lib/wrapped";
import { INK, edge, path, seeded } from "./art";
import { POSTER, drawPoster, loadPosterFonts, posterArt, posterFacts } from "./poster";
import { BLACK, CHALK, GOLD, Line, Names, Ore, Pit, Press, Scene, Shafts, Strata, artURL, num, ordinal, type Ground } from "./parts";
import styles from "./wrapped.module.css";

/** Neighbouring cards alternate, so every step down is a visible change of rock. */
export const GROUNDS: Record<CardKey, Ground> = {
  open: BLACK,
  fng: CHALK,
  posts: GOLD,
  aos: BLACK,
  days: CHALK,
  weeks: BLACK,
  q: GOLD,
  milestones: CHALK,
  eh: BLACK,
  crew: BLACK,
  type: GOLD,
  summary: BLACK,
};

interface CardProps {
  s: WrappedStats;
  /** How he did, when this card was a question first. */
  verdict: ReactNode;
  /** The "Dig deeper" button, when there is more to show. */
  dig: ReactNode;
}

function Open({ s }: { s: WrappedStats }) {
  return (
    <div className={styles.card}>
      <div className={styles.openTop}>
        <Line big>Your 2026 in the mine</Line>
        <Press as="h1" struck max={150} height={270}>{s.name}</Press>
        {!s.fng && (
          <div className={styles.lines}>
            <Line big>{s.posts === 1 ? "Posted" : "First swing:"} {shortDay(s.opened.date)}{s.opened.site && `, ${s.opened.site}`}</Line>
          </div>
        )}
      </div>
      <Scene art="strike" />
    </div>
  );
}

function Fng({ s }: { s: WrappedStats }) {
  const f = s.fng!;
  return (
    <div className={styles.card}>
      <Line big>Your first post</Line>
      <Press as="h2" struck max={150} height={260}>{shortDay(f.date)}</Press>
      <div className={styles.lines}>
        <Line big>{f.site}</Line>
        {f.ehBy && <Line big>{f.ehBy} handed you the pick</Line>}
        <Line>One of {num(f.classSize)} new men in {s.year}</Line>
      </div>
      <Pit seed={s.name + f.date} fill><Scene art="handoff" /></Pit>
    </div>
  );
}

function Posts({ s, verdict, dig }: CardProps) {
  const rank = s.rank
    ? `${s.rank.tied ? "Tied for " : ""}${ordinal(s.rank.place)} of ${num(s.regionPax)} PAX`
    : s.topPercent
      ? `Top ${s.topPercent}% of ${num(s.regionPax)} PAX`
      : `Part of Bedrock’s ${num(s.regionPosts)}`;
  return (
    <div className={styles.card}>
      {verdict}
      <Line big>You hauled up</Line>
      <Press as="h2" struck max={260} height={260}>{num(s.posts)}</Press>
      <div className={styles.lines}>
        <Line big>{s.posts === 1 ? "post" : "posts"} in {s.year}</Line>
        <Line big>{rank}</Line>
      </div>
      {dig}
      <Pit seed={s.name + "posts"} fill><Scene art="cart" /></Pit>
    </div>
  );
}

function Aos({ s, dig }: CardProps) {
  const event = !s.aos.visited;
  const homePosts = s.sites.find((x) => x.site === s.home[0])!.posts;
  const aos = s.sites.filter((x) => !s.events.includes(x));
  const list = aos.slice(0, aos.length > 6 ? 5 : 6);
  const most = list[0]?.posts ?? 1;
  const rest = [
    aos.length > list.length && `${aos.length - list.length} more AOs`,
    ...s.events.map((x) => `${plural(x.posts, "post")} at ${x.site || "an unnamed site"}`),
  ].filter(Boolean).join(", plus ");
  const layers = [...new Set(["Divento", ...s.home, "Hilltop"])];
  const label = event
    ? "You showed up for"
    : s.posts === 1 ? "You posted at" : s.home.length > 1 ? "Your gold veins" : "Your gold vein";
  return (
    <div className={styles.card}>
      <Line big>{label}</Line>
      <Names names={s.home.slice(0, 3)} max={120} height={190} color={INK.gold} />
      <div className={styles.lines}>
        <Line big>
          {plural(homePosts, "post")}{s.home.length > 1 ? " each" : ""}
          {!event && s.sites.length > 1 && `, ${s.aos.visited} of ${s.aos.active} AOs worked`}
        </Line>
      </div>
      {dig}
      {s.sites.length > 1 && <ul className={styles.aoList}>
        {list.map((x, i) => (
          <li key={x.site} style={{ "--i": i } as CSSProperties}>
            <span>{x.site}</span>
            <b>{x.posts}</b>
            <i style={{ width: `${Math.max(4, (x.posts / most) * 100)}%`, background: s.home.includes(x.site) ? INK.gold : INK.chalk }} />
          </li>
        ))}
        {rest && <li className={styles.rest} style={{ "--i": list.length } as CSSProperties}>{rest}</li>}
      </ul>}
      {list.length < 4 && <Strata sites={layers} weights={layers.map((x) => (s.home.includes(x) ? 1.2 : 1))} gold={s.home} height={250} seed={s.name + "ao"} />}
    </div>
  );
}

function Days({ s }: { s: WrappedStats }) {
  const n = s.weekdays[s.favoriteDays[0]], two = s.favoriteDays.length > 1;
  return (
    <div className={styles.card}>
      <Line big>{two ? "Your days to dig" : "Your day to dig"}</Line>
      <Names names={s.favoriteDays.map((d) => DAY_NAMES[d])} max={120} height={200} />
      <div className={styles.lines}><Line big>{num(n)} {two ? "posts each" : `of ${plural(s.posts, "post")}`}</Line></div>
      <Shafts values={s.weekdays} labels={DAY_NAMES.map((d) => d.slice(0, 3))} names={DAY_NAMES} best={(i) => s.favoriteDays.includes(i)} ink={INK.black} hit={INK.gold} />
    </div>
  );
}

function Weeks({ s }: { s: WrappedStats }) {
  const months = s.bestMonths.length <= 2 ? s.bestMonths : [];
  const monthPosts = months.length ? s.months[months[0]] : 0;
  // A new man's year starts the week he first posted; the weeks before were never his.
  const since = s.fng ? s.weeks.slice(s.weeks.findIndex((w) => w.posts)) : s.weeks;
  // A handful of posts is shown over the months they fell in, not against a year of gaps.
  const used = s.months.flatMap((n, i) => (n ? [i] : []));
  const monthOf = (week: string) => (week.startsWith(String(s.year)) ? Number(week.slice(5, 7)) - 1 : 0);
  const all = s.posts < 12
    ? since.filter((w) => w.posts || (monthOf(w.week) >= used[0] && monthOf(w.week) <= used.at(-1)!))
    : since;
  // This week is not over, so it only shows once he has posted in it.
  const weeks = all.at(-1)?.posts ? all : all.slice(0, -1);
  const start = s.streak ? weeks.findIndex((w) => w.week === s.streak!.from) : -1;
  const inRun = (i: number) => !!s.streak && i >= start && i < start + s.streak.weeks;
  const most = Math.max(...weeks.map((w) => w.posts), 1);
  // The month at the top: January, unless the weeks start with his first post.
  const top = all === s.weeks ? `${s.year}-01-01` : s.opened.date;
  const monthAt = new Map(MONTH_NAMES.map((m, i) => [
    weeks.findIndex((w, j) => (j ? w.week : top) >= `${s.year}-${String(i + 1).padStart(2, "0")}-01`),
    m.slice(0, 3),
  ]));
  const monthName = months.map((m) => MONTH_NAMES[m]).join(" & ");
  return (
    <div className={styles.card}>
      {s.streak ? (
        <>
          <Line big>You kept the lantern lit</Line>
          <div className={styles.beside}>
            <Press as="h2" struck max={150} height={150} color={INK.gold} box={190}>{String(s.streak.weeks)}</Press>
            <Line big>weeks<br />in a row</Line>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.lantern} src={artURL("lantern")} alt="" draggable={false} />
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
          <Names names={months.map((m) => MONTH_NAMES[m])} max={130} height={190} color={INK.gold} />
          <div className={styles.lines}><Line big>{plural(monthPosts, "post")}{months.length > 1 ? " each" : ""}</Line></div>
        </>
      )}
      <p className={`${styles.line} ${styles.caption}`}>Up to {plural(most, "post")} a week. Gold is your {s.streak ? "streak" : months.length > 1 ? "best months" : "best month"}.</p>
      <div className={`${styles.chart} ${styles.weeks} ${styles.dig}`} role="img" aria-label={`Posts by week, ${plural(s.weeks.filter((w) => w.posts).length, "week")} with a post`}>
        {weeks.map((w, i) => (
          <div key={w.week}>
            <span>{monthAt.get(i)}</span>
            <i style={{ width: `${w.posts ? 6 + (w.posts / most) * 94 : 2}%`, background: inRun(i) || (!s.streak && months.includes(monthOf(w.week))) ? INK.gold : INK.chalk, opacity: w.posts ? 1 : 0.35 }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Q({ s, dig }: CardProps) {
  const q = s.q!;
  return (
    <div className={styles.card}>
      <Line big>You led the dig</Line>
      <div className={styles.beside}>
        <Press as="h2" struck max={180} height={180} box={210}>{String(q.count)}</Press>
        <Line big>{q.count === 1 ? "time" : "times"}<br />as Q</Line>
      </div>
      <div className={styles.lines}>
        {q.first
          ? <Line big>First Q on record: {shortDay(q.first.date)}{q.first.site && `, ${q.first.site}`}</Line>
          : q.reached ? <Line big>{ordinal(q.reached.target)} Q since {monthYear(s.since)}: {shortDay(q.reached.date)}</Line>
          : q.topSite && <Line big>{q.count === 1 ? "At" : "Most at"} {q.topSite}</Line>}
        {q.menLed > 0 && <Line big>{plural(q.menLed, "man", "men")} followed your lead</Line>}
      </div>
      {dig}
      {q.menLed > 0 && <p className={`${styles.line} ${styles.caption}`}>One rock for each man</p>}
      {q.menLed > 0 && <Ore count={q.menLed} fill={INK.black} cut={INK.gold} />}
    </div>
  );
}

function Milestones({ s }: { s: WrappedStats }) {
  const last = s.milestones.at(-1)!;
  const top = s.nextMilestone ?? last.target + 100;
  // The shaft is dug down: the surface is his first post, the floor his next milestone.
  const deep = (s.recordedPosts / top) * 400;
  const floor = edge(seeded(s.name + "m"), 96, deep, 10, 20);
  const reached = new Map(s.milestones.map((m) => [m.target, m.date]));
  const ticks = [...new Set([...reached.keys(), top])];
  return (
    <div className={styles.card}>
      <Line big>You hit post number</Line>
      <Press as="h2" struck max={170} height={170}>{num(last.target)}</Press>
      <div className={styles.lines}><Line big>on {shortDay(last.date)}</Line><Line>Counting since {monthYear(s.since)}</Line></div>
      <div className={`${styles.chart} ${styles.gauge}`} role="img" aria-label={`${plural(s.recordedPosts, "post")} recorded, ${top - s.recordedPosts} to go until ${top}`}>
        <svg viewBox="0 0 96 400" preserveAspectRatio="none" aria-hidden="true">
          <path className={styles.bore} d={path([[0, 0], [96, 0], ...floor.reverse()])} fill={INK.black} style={{ "--i": 0 } as CSSProperties} />
          {/* The ladder, down as far as he has dug. */}
          <path className={styles.dig} d={`M30 0V${(deep - 14).toFixed(0)}M66 0V${(deep - 14).toFixed(0)}` + Array.from({ length: Math.max(0, Math.floor((deep - 20) / 14)) }, (_, i) => `M30 ${10 + i * 14}H66`).join("")} stroke={INK.gold} strokeWidth="3.5" />
        </svg>
        {ticks.map((n) => {
          const date = reached.get(n);
          return (
            <p key={n} style={{ top: `${(n / top) * 100}%` }}>
              <b>{num(n)}</b> {date ? shortDay(date) : `${top - s.recordedPosts} to go`}
            </p>
          );
        })}
      </div>
    </div>
  );
}

function Eh({ s, dig }: CardProps) {
  const { count, men } = s.eh!;
  const shown = men.slice(0, 6);
  const more = count - shown.length;
  return (
    <div className={styles.card}>
      <Line big>You handed out</Line>
      <div className={styles.beside}>
        <Press as="h2" struck max={shown.length > 4 ? 130 : 180} height={180} box={200} color={INK.gold}>{String(count)}</Press>
        <Line big>{count === 1 ? "new pick" : "new picks"}</Line>
      </div>
      <div className={styles.lines}><Line>{count === 1 ? "The man" : "Men"} you EH’d{more > 0 && `, ${shown.length} of ${count} shown`}</Line></div>
      {dig}
      <ul className={styles.roll}>
        {shown.map((man, i) => (
          <li key={man.name} style={{ "--i": i } as CSSProperties}>
            <Press box={236} max={shown.length > 4 ? 40 : 62} height={62}>{man.name}</Press>
            <Line>{plural(man.posts, "post")}</Line>
          </li>
        ))}
      </ul>
      {shown.length < 4 && <Scene art="handoff" />}
    </div>
  );
}

function Crew({ s, verdict, dig }: CardProps) {
  if (!s.buddies)
    return (
      <div className={styles.card}>
        <Line big>You dug beside</Line>
        <div className={styles.beside}>
          <Press as="h2" struck max={200} height={200} box={230} color={INK.gold}>{num(s.crew)}</Press>
          <Line big>{s.crew === 1 ? "other man" : "other men"}</Line>
        </div>
        {dig}
        <Scene art="crew" wide />
      </div>
    );
  const { names, posts } = s.buddies;
  return (
    <div className={styles.card}>
      {verdict}
      <Line big>{names.length > 1 ? "Your twins" : "Your twin"}</Line>
      <Names names={names} max={130} height={names.length > 2 ? 230 : 200} color={INK.gold} />
      <div className={styles.lines}>
        <Line big>{plural(posts, "post")} side by side{names.length > 1 ? ` with ${names.length === 2 ? "both" : "each"}` : ""}</Line>
        <Line>{plural(s.crew, "man", "men")} posted with you in {s.year}</Line>
      </div>
      {dig}
      <Scene art="pair" wide whole />
    </div>
  );
}

function Type({ s }: { s: WrappedStats }) {
  return (
    <div className={styles.card}>
      <Line big>Your PAX type</Line>
      <Press as="h2" struck max={130} height={210}>{s.type.name}</Press>
      <div className={styles.lines}><Line big>{s.type.evidence}</Line></div>
      {/* The hexagon from the Bedrock patch. */}
      <svg className={`${styles.chart} ${styles.badge}`} viewBox="0 0 342 390" role="presentation">
        <path d="M171 2L340 98V292L171 388L2 292V98Z" fill={INK.black} />
        <path d="M171 18L326 106V284L171 372L16 284V106Z" fill="none" stroke={INK.chalk} strokeWidth="5" />
        <image href={artURL(`type-${s.type.key}`)} x="61" y="85" width="220" height="220" />
      </svg>
    </div>
  );
}

const savedName = (s: WrappedStats) => `bedrock-wrapped-${s.year}-${s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.png`;

function Summary({ s, still }: { s: WrappedStats; still: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [note, setNote] = useState("");
  const [image, setImage] = useState<{ url: string; file: File } | null>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    let frame = 0, live = true;
    const paint = async () => {
      const art = await posterArt(s);
      if (!live) return;
      if (still) return drawPoster(ctx, s, 1, art);
      const from = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - from) / 1500));
        drawPoster(ctx, s, 1 - Math.pow(1 - t, 4), art);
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
  useEffect(() => () => { if (image) URL.revokeObjectURL(image.url); }, [image]);

  async function save() {
    setNote("");
    // Drawn again in full, in case the core is still rising on screen.
    const full = document.createElement("canvas");
    full.width = POSTER.width;
    full.height = POSTER.height;
    await loadPosterFonts().catch(() => {});
    drawPoster(full.getContext("2d")!, s, 1, await posterArt(s));
    const blob = await new Promise<Blob | null>((done) => full.toBlob(done, "image/png"));
    if (!blob) return setNote("Couldn’t make the image. Try a screenshot.");
    const file = new File([blob], savedName(s), { type: "image/png" });
    // Always shown first: Android's share menu has no way to download, and browsers inside other
    // apps often block downloads, so the image is there to press and hold too.
    setImage({ url: URL.createObjectURL(file), file });
  }
  async function shareImage(file: File) {
    try {
      await navigator.share({ files: [file] });
    } catch {
      // Closed the share menu; Download is still there.
    }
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
      <Link className={styles.another} href="/wrapped?other">See another man’s</Link>
      <p className={styles.note} role="status">{note}</p>
      {image && (
        <div className={styles.saved} role="dialog" aria-modal="true" aria-label="Your image">
          {/* eslint-disable-next-line @next/next/no-img-element -- a local blob, not a served image */}
          <img src={image.url} alt={`${s.name}’s 2026 Wrapped`} />
          <div className={styles.actions}>
            <a className={styles.primary} href={image.url} download={image.file.name}>Download</a>
            {navigator.canShare?.({ files: [image.file] }) && <button type="button" onClick={() => shareImage(image.file)}>Share</button>}
            <button type="button" autoFocus onClick={() => setImage(null)}>Close</button>
          </div>
          <p>Or press and hold the image to save it</p>
        </div>
      )}
    </div>
  );
}

export function Card({ card, still, ...more }: CardProps & { card: CardKey; still: boolean }) {
  const { s } = more;
  switch (card) {
    case "open": return <Open s={s} />;
    case "fng": return <Fng s={s} />;
    case "posts": return <Posts {...more} />;
    case "aos": return <Aos {...more} />;
    case "days": return <Days s={s} />;
    case "weeks": return <Weeks s={s} />;
    case "q": return <Q {...more} />;
    case "milestones": return <Milestones s={s} />;
    case "eh": return <Eh {...more} />;
    case "crew": return <Crew {...more} />;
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
  summary: "Your card",
};
