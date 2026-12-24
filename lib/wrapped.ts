/**
 * One man's 2026 Wrapped, from the same public attendance rows and helpers as his
 * profile. Read-only: no AI, no storage, no sheet writes. A stat the rows can't
 * support is null, never zero, so its card is left out.
 */
import {
  companions,
  defaultDataFilters,
  isPublicDataName,
  normalizeDataName,
  summarizePax,
  type DataRow,
  type ExplorerData,
} from "./dataExplorer";
import { aoKind, bedrockFngDates } from "./community";
import { addDataDays, buildMilestones, mondayOf } from "./milestones";
import { monthlyActivity } from "./paxActivity";
import { HIDDEN_PAX, type ChallengeResult } from "./ehChallenge";

export const WRAPPED_YEAR = 2026;
const YEAR_START = `${WRAPPED_YEAR}-01-01`;
const YEAR_END = `${WRAPPED_YEAR}-12-31`;
/** Ranks are shown to this place; below it a top-half man sees his percentile. */
export const RANK_SHOWN = 25;

export const wrappedURL = (name: string) =>
  `/wrapped/${encodeURIComponent(name)}`;

/** Drops rows after Dec 31 so the story stays a 2026 story once 2027 posts arrive. */
export function wrappedSnapshot(data: ExplorerData): ExplorerData {
  const rows = data.rows.filter((r) => r.date <= YEAR_END);
  const asOf = rows.reduce((last, r) => (r.date > last ? r.date : last), "");
  return { ...data, rows, asOf };
}
const inYear = (r: DataRow) => r.date >= YEAR_START && r.date <= YEAR_END;

export interface WrappedName {
  name: string;
  posts: number;
}
/** Every public PAX with a 2026 post, A to Z. */
export function wrappedNames(source: ExplorerData): WrappedName[] {
  const data = wrappedSnapshot(source);
  if (!data.asOf.startsWith(String(WRAPPED_YEAR))) return [];
  return summarizePax(data, defaultDataFilters(data.asOf))
    .filter((p) => isPublicDataName(p.name))
    .map((p) => ({ name: p.name, posts: p.posts }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

const loose = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
/**
 * The recorded spelling for a typed or linked name. Punctuation and spacing may differ
 * ("bart" finds "B.A.R.T."), but only when that points to exactly one man.
 */
export function findWrappedName(
  names: WrappedName[],
  query: string,
): string | null {
  const exact = names.find(
    (n) => normalizeDataName(n.name) === normalizeDataName(query),
  );
  if (exact) return exact.name;
  const key = loose(query);
  const near = key ? names.filter((n) => loose(n.name) === key) : [];
  return near.length === 1 ? near[0].name : null;
}

export interface SiteCount {
  site: string;
  posts: number;
}
export type PaxTypeKey =
  | "headlock"
  | "voice"
  | "metronome"
  | "roadrunner"
  | "flag"
  | "rover"
  | "comeback"
  | "traveler"
  | "quickstart"
  | "freshcut"
  | "foundation"
  | "weekender"
  | "steady"
  | "friend"
  | "firstlayer";
export interface PaxType {
  key: PaxTypeKey;
  name: string;
  evidence: string;
}
export interface WrappedStats {
  name: string;
  year: number;
  asOf: string;
  posts: number;
  regionPosts: number;
  regionPax: number;
  /** First post of the year. */
  opened: { date: string; site: string };
  /** Shown only when flattering and true: a place in the top 25, else a top-half percentile. */
  rank: { place: number; tied: boolean } | null;
  topPercent: number | null;
  /** One core layer per 2026 post, month by month; a month's posts at one AO lie together. */
  layers: string[];
  sites: SiteCount[];
  /** More than one when AOs tie for most posts. */
  home: string[];
  aos: { visited: number; active: number };
  /** Posts at CSAUPs and convergences, which are in `sites` but are not AOs. */
  events: SiteCount[];
  weekdays: number[];
  favoriteDays: number[];
  /** Posts per Monday week, from the week holding Jan 1 through the snapshot. */
  weeks: { week: string; posts: number }[];
  streak: { weeks: number; from: string; to: string; current: boolean } | null;
  months: number[];
  bestMonths: number[];
  q: {
    count: number;
    menLed: number;
    topSite: string | null;
    first: { date: string; site: string } | null;
    /** Highest recorded-Q milestone reached this year: 10, then every 25. */
    reached: { target: number; date: string } | null;
  } | null;
  milestones: { target: number; date: string }[];
  recordedPosts: number;
  /** First recorded Bedrock post of any year. */
  since: string;
  nextMilestone: number | null;
  /** Public men only, as in the region recap; the EH pages also count hidden ones. */
  eh: { count: number; men: { name: string; posts: number }[] } | null;
  crew: number;
  /** The man he posted with most; more than one when they tie. */
  buddies: { names: string[]; posts: number } | null;
  /** Him and the next two, A to Z, to guess from before he is named. */
  lineup: string[] | null;
  fng: {
    date: string;
    site: string;
    ehBy: string | null;
    classSize: number;
  } | null;
  type: PaxType;
}

export const DAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const dayIndex = (date: string) =>
  (new Date(date + "T00:00:00Z").getUTCDay() + 6) % 7;
export const plural = (n: number, word: string, many = word + "s") =>
  `${n.toLocaleString("en-US")} ${n === 1 ? word : many}`;
export const shortDay = (iso: string) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
/** Indexes holding the highest value, or none when nothing stands out. */
const peaks = (values: number[], atLeast: number) => {
  const best = Math.max(0, ...values);
  return best < atLeast
    ? []
    : values.flatMap((v, i) => (v === best ? [i] : []));
};

export function siteCounts(rows: DataRow[]): SiteCount[] {
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.site, (counts.get(r.site) ?? 0) + 1);
  return [...counts]
    .map(([site, posts]) => ({ site, posts }))
    .sort((a, b) => b.posts - a.posts || a.site.localeCompare(b.site));
}

function weekRuns(dates: string[], asOf: string) {
  const counts = new Map<string, number>();
  for (const d of dates)
    counts.set(mondayOf(d), (counts.get(mondayOf(d)) ?? 0) + 1);
  const weeks: { week: string; posts: number }[] = [];
  for (let w = mondayOf(YEAR_START); w <= asOf; w = addDataDays(w, 7))
    weeks.push({ week: w, posts: counts.get(w) ?? 0 });
  let best = { start: 0, length: 0 },
    start = 0;
  weeks.forEach((w, i) => {
    if (!w.posts) start = i + 1;
    // Ties go to the later run, the one he remembers.
    else if (i - start + 1 >= best.length)
      best = { start, length: i - start + 1 };
  });
  const end = best.start + best.length - 1;
  const last = weeks.length - 1;
  return {
    weeks,
    streak:
      best.length < 2
        ? null
        : {
            weeks: best.length,
            from: weeks[best.start].week,
            to: weeks[end].week,
            // The snapshot's own week may not be finished, so a run through last week is alive.
            current: end >= last - 1,
          },
  };
}

/** A gap of two months or more, followed by at least five posts. */
function comeback(dates: string[]) {
  for (let i = dates.length - 5; i > 0; i--) {
    const days = Math.round(
      (Date.parse(dates[i]) - Date.parse(dates[i - 1])) / 86400000,
    );
    if (days >= 60) return { back: dates[i], days };
  }
  return null;
}

/** "May 2025" */
export const monthYear = (date: string) => `${MONTH_NAMES[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;

type TypeInput = Omit<WrappedStats, "type"> & {
  place: number;
  region: string;
  comeback: ReturnType<typeof comeback>;
};
/** First rule that fits wins; every rule quotes the numbers behind it. */
export function paxType(s: TypeInput): PaxType {
  const share = (n: number) => Math.round((n / s.posts) * 100);
  const make = (key: PaxTypeKey, name: string, evidence: string) => ({
    key,
    name,
    evidence,
  });
  const postedWeeks = s.weeks.filter((w) => w.posts).length;
  const top = s.sites[0];
  const runs = s.sites
    .filter((x) => aoKind(x.site) === "run")
    .reduce((sum, x) => sum + x.posts, 0);
  const weekend = s.weekdays[5] + s.weekdays[6];
  const region = s.region.trim();
  if (s.place <= 5)
    return make(
      "foundation",
      "The Foundation",
      `${plural(s.posts, "post")}. ${s.place === 1 ? "Nobody had more" : `Only ${plural(s.place - 1, "man", "men")} had more`}.`,
    );
  if ((s.eh?.count ?? 0) >= 3)
    return make(
      "headlock",
      "The Headlock",
      `${plural(s.eh!.count, "new man", "new men")} came out on your invite.`,
    );
  if (s.fng && s.posts >= 10)
    return make(
      "quickstart",
      "The Quick Start",
      `${plural(s.posts, "post")} since ${shortDay(s.fng.date)}.`,
    );
  if (s.fng)
    return make(
      "freshcut",
      "The Fresh Cut",
      s.posts > 1
        ? `${plural(s.posts, "post")} since ${shortDay(s.fng.date)}.`
        : `First post ${shortDay(s.fng.date)} at ${s.fng.site}.`,
    );
  if (s.q && s.q.count >= 5 && s.q.count / s.posts >= 0.14)
    return make(
      "voice",
      "The Voice",
      `Led ${s.q.count} of ${plural(s.posts, "post")}.`,
    );
  if (s.posts >= 8 && runs / s.posts >= 0.5)
    return make(
      "roadrunner",
      "The Road Runner",
      `${share(runs)}% of posts at run sites.`,
    );
  if (s.comeback)
    return make(
      "comeback",
      "The Comeback",
      `Back ${shortDay(s.comeback.back)} after ${s.comeback.days} days.`,
    );
  if (s.posts >= 8 && s.home.length === 1 && top.posts / s.posts >= 0.45)
    return make(
      "flag",
      "The Shovel Flag",
      `Planted at ${top.site}: ${share(top.posts)}% of posts.`,
    );
  if (s.weeks.length >= 20 && postedWeeks / s.weeks.length >= 0.9)
    return make(
      "metronome",
      "The Metronome",
      `Posted in ${postedWeeks} of ${s.weeks.length} weeks.`,
    );
  if (s.posts >= 8 && weekend / s.posts >= 0.6)
    return make(
      "weekender",
      "The Weekender",
      `${share(weekend)}% of posts on Saturday or Sunday.`,
    );
  if (s.aos.visited >= 8)
    return make(
      "rover",
      "The Rover",
      `${s.aos.visited} AOs, and no more than ${share(top.posts)}% at any one.`,
    );
  if (region && !["bedrock", "other"].includes(region.toLowerCase()))
    return make(
      "traveler",
      "The Traveler",
      `From ${region === "DR" ? "downrange" : region}, ${plural(s.posts, "post")} with Bedrock.`,
    );
  if (s.posts >= 5)
    return make(
      "steady",
      "The Steady Hand",
      `${plural(s.posts, "post")} across ${plural(postedWeeks, "week")}.`,
    );
  if (s.recordedPosts > s.posts)
    return make(
      "friend",
      "The Strong Link",
      `With Bedrock since ${monthYear(s.since)}.`,
    );
  return make(
    "firstlayer",
    "The First Layer",
    s.sites.length > 1
      ? `${plural(s.posts, "post")}, ${s.sites.length} places.`
      : `${plural(s.posts, "post")} at ${top.site}.`,
  );
}

/**
 * Roster EH'er spellings that are clearly another PAX's name written differently. Wrapped
 * only; standings and the family tree still use the Roster as written. Add a spelling only
 * when it can't be anyone else: "Glass 2.0", for one, may be Glass's son.
 */
const EH_ALIASES: Record<string, string> = {
  milkman: "Milk Man",
  razz: "Razzmatazz",
  alice: "A.L.I.C.E",
  "a.l.i.c.e.": "A.L.I.C.E",
  "excite bike": "Excitebike",
};
export const ehName = (name: string) => EH_ALIASES[normalizeDataName(name)] ?? name.trim();

/**
 * Finds Qs on a man's own FNG row at a workout where another man, not new that day, is
 * credited as Q. Those are taken as sheet quirks, not as leading on day one.
 */
export function dayOneQuirk(rows: DataRow[]) {
  const at = (r: DataRow) => `${r.date}\0${r.site}`;
  const led = new Set(rows.filter((r) => r.post && r.q && !r.fng).map(at));
  return (r: DataRow) => r.q && r.fng && led.has(at(r));
}

/**
 * Null when the name has no public 2026 post, which is also the answer for under-18
 * and archived names. `challenge` is computeChallenge(…, "year") on rows through
 * Dec 31; its hidden men are neither named nor counted.
 */
export function buildWrapped(
  source: ExplorerData,
  challenge: ChallengeResult,
  query: string,
): WrappedStats | null {
  const data = wrappedSnapshot(source);
  if (!data.asOf.startsWith(String(WRAPPED_YEAR))) return null;
  const year = summarizePax(data, defaultDataFilters(data.asOf)).filter((p) =>
    isPublicDataName(p.name),
  );
  const name = findWrappedName(year, query);
  if (!name) return null;
  const key = normalizeDataName(name);
  const me = year.find((p) => normalizeDataName(p.name) === key)!;
  const yearData = { ...data, rows: data.rows.filter(inYear) };
  const byDate = (a: DataRow, b: DataRow) =>
    a.date.localeCompare(b.date) || a.site.localeCompare(b.site);
  const all = data.rows
    .filter((r) => r.post && normalizeDataName(r.pax) === key)
    .sort(byDate);
  const mine = all.filter(inYear);
  const dates = mine.map((r) => r.date);
  const person = data.people.find((p) => normalizeDataName(p.name) === key);

  const place = 1 + year.filter((p) => p.posts > me.posts).length;
  const tied = year.filter((p) => p.posts === me.posts).length > 1;
  const percent = Math.ceil((place / year.length) * 100);

  const sites = siteCounts(mine);
  const active = new Set(data.sites.filter((s) => s.active).map((s) => s.name));
  // CSAUPs and convergences are events; call one home only if he has nothing else.
  const atAOs = sites.filter((s) => active.has(s.site));
  const homes = atAOs.length ? atAOs : sites;
  const home = homes
    .filter((s) => s.posts === homes[0].posts)
    .map((s) => s.site);

  const weekdays = DAY_NAMES.map(() => 0);
  for (const d of dates) weekdays[dayIndex(d)]++;
  const activity = new Map(
    monthlyActivity(mine, data.asOf).map((m) => [m.month, m.posts]),
  );
  const months = MONTH_NAMES.map(
    (_, i) =>
      activity.get(`${WRAPPED_YEAR}-${String(i + 1).padStart(2, "0")}`) ?? 0,
  );

  const doubtful = dayOneQuirk(data.rows);
  const allQs = all.filter((r) => r.q && !doubtful(r));
  const qRows = allQs.filter(inYear);
  const qTarget = [10, ...allQs.map((_, i) => (i + 1) * 25)]
    .filter((n) => allQs[n - 1] && inYear(allQs[n - 1]))
    .at(-1);
  // The site's every-100 list, plus 250 and 750 as in the region recap.
  const reached = buildMilestones(data, 100)
    .reached.filter(
      (m) =>
        normalizeDataName(m.name) === key &&
        m.date >= YEAR_START &&
        m.date <= YEAR_END,
    )
    .map((m) => ({ target: m.target, date: m.date }))
    .concat(
      [250, 750].flatMap((n) =>
        all[n - 1] && inYear(all[n - 1])
          ? [{ target: n, date: all[n - 1].date }]
          : [],
      ),
    )
    .sort((a, b) => a.target - b.target);

  const newMen = challenge.fngs.filter(
    (f) => f.name !== HIDDEN_PAX && isPublicDataName(f.name),
  );
  const ehMen = newMen
    .filter((f) => f.ehBy && normalizeDataName(ehName(f.ehBy)) === key)
    .sort((a, b) => a.firstPost.localeCompare(b.firstPost))
    .map((f) => ({ name: f.name, posts: f.posts }));

  const fngRow = bedrockFngDates(data).get(key);
  const crew = companions(yearData, name, "with");
  const most = crew[0]?.count ?? 0;
  const closest = crew.filter((c) => c.count === most).map((c) => c.name);

  const { weeks, streak } = weekRuns(dates, data.asOf);
  const stats: Omit<WrappedStats, "type"> = {
    name,
    year: WRAPPED_YEAR,
    asOf: data.asOf,
    posts: mine.length,
    regionPosts: yearData.rows.filter((r) => r.post).length,
    regionPax: year.length,
    opened: { date: mine[0].date, site: mine[0].site },
    rank: place <= RANK_SHOWN ? { place, tied } : null,
    topPercent: place > RANK_SHOWN && percent <= 50 ? percent : null,
    layers: [...mine]
      .sort(
        (a, b) =>
          a.date.slice(0, 7).localeCompare(b.date.slice(0, 7)) ||
          a.site.localeCompare(b.site),
      )
      .map((r) => r.site),
    sites,
    home,
    aos: { visited: me.aos, active: active.size },
    events: sites.filter((s) => !active.has(s.site)),
    weekdays,
    favoriteDays: mine.length >= 3 ? peaks(weekdays, 2) : [],
    weeks,
    streak,
    months,
    bestMonths: mine.length >= 3 ? peaks(months, 2) : [],
    q: qRows.length
      ? {
          count: qRows.length,
          menLed: companions(
            {
              ...yearData,
              rows: yearData.rows.map((r) => (doubtful(r) ? { ...r, q: false } : r)),
            },
            name,
            "led",
          ).length,
          topSite: siteCounts(qRows)[0].site || null,
          // Records start in May 2025, so this is his first recorded Q, not a sure VQ.
          first: inYear(allQs[0])
            ? { date: allQs[0].date, site: allQs[0].site }
            : null,
          reached: qTarget
            ? { target: qTarget, date: allQs[qTarget - 1].date }
            : null,
        }
      : null,
    milestones: reached,
    recordedPosts: all.length,
    since: all[0].date,
    nextMilestone: reached.length
      ? Math.min(
          (Math.floor(all.length / 100) + 1) * 100,
          ...[250, 750].filter((n) => n > all.length),
        )
      : null,
    eh: ehMen.length ? { count: ehMen.length, men: ehMen } : null,
    crew: crew.length,
    buddies:
      most >= 2 && closest.length <= 3 ? { names: closest, posts: most } : null,
    lineup:
      most >= 2 && closest.length === 1 && crew.length >= 3
        ? crew
            .slice(0, 3)
            .map((c) => c.name)
            .sort((a, b) => a.localeCompare(b))
        : null,
    fng:
      fngRow && fngRow.date >= YEAR_START
        ? {
            date: fngRow.date,
            site: fngRow.site,
            ehBy:
              person?.ehBy && isPublicDataName(person.ehBy)
                ? ehName(person.ehBy)
                : null,
            classSize: newMen.length,
          }
        : null,
  };
  return {
    ...stats,
    type: paxType({
      ...stats,
      place,
      region: person?.region ?? "",
      comeback: comeback(dates),
    }),
  };
}

export type CardKey =
  | "open"
  | "fng"
  | "posts"
  | "aos"
  | "days"
  | "weeks"
  | "q"
  | "milestones"
  | "eh"
  | "crew"
  | "type"
  | "summary";
const MOST_CARDS = 10;
/**
 * The cards this man has data for, in story order. A full story drops the weekday card
 * first; his favourite day still prints on the trading card.
 */
export function wrappedCards(s: WrappedStats): CardKey[] {
  const show: [CardKey, boolean][] = [
    ["open", true],
    ["fng", !!s.fng],
    ["posts", true],
    ["aos", true],
    ["days", s.favoriteDays.length > 0 && s.favoriteDays.length <= 2],
    [
      "weeks",
      !!s.streak || (s.bestMonths.length > 0 && s.bestMonths.length <= 2),
    ],
    ["q", !!s.q],
    ["milestones", s.milestones.length > 0],
    ["eh", !!s.eh],
    ["crew", s.crew > 0],
    ["type", true],
    ["summary", true],
  ];
  const cards = show.flatMap(([key, on]) => (on ? [key] : []));
  return cards.length > MOST_CARDS ? cards.filter((c) => c !== "days") : cards;
}
