/**
 * The region's 2026 Wrapped, computed from the same public rows as the Data pages.
 * No rankings of men, no names, and no comparison with 2025, which starts mid-year.
 */
import {
  isPublicDataName,
  normalizeDataName,
  type DataRow,
  type ExplorerData,
} from "./dataExplorer";
import { aoKind, bedrockFngDates } from "./community";
import { WRAPPED_YEAR, dayOneQuirk, plural, wrappedSnapshot } from "./wrapped";

/**
 * Slot for the song-led Recap video. Set its URL (an .mp4 on our own hosting) to show it on
 * the first card. The 90-second Wrapped video sends men here, so it does not go in this slot.
 */
export const RECAP_VIDEO: string | null = null;

const inYear = (date: string) => date.startsWith(`${WRAPPED_YEAR}-`);

export interface RegionAo {
  site: string;
  posts: number;
  workouts: number;
  men: number;
  qs: number;
  biggest: number;
  firstPosts: number;
  run: boolean;
  isNew: boolean;
}
export interface RegionStats {
  year: number;
  asOf: string;
  posts: number;
  workouts: number;
  men: number;
  months: number[];
  /** First-timers, and how many of them reached 2, 5 and 10 days. Each group holds the next. */
  fngs: { count: number; back: number; five: number; ten: number };
  aos: RegionAo[];
  /** Beatdown share of posts at AOs, as a whole percent. */
  beatdown: number;
  leaders: { count: number; first: number };
  connected: {
    twoPlus: number;
    all: number;
    /** Men who posted at both, for every pair of AOs with any. */
    pairs: { a: string; b: string; men: number }[];
  };
}

/** Which true thing each AO is known for in the videos. The numbers are always computed. */
type FactKind = "men" | "qs" | "firstPosts" | "run" | "biggest" | "runs" | "isNew" | "workouts";
const FACTS: Record<string, FactKind> = {
  Divento: "men",
  "Grizzly Bar": "qs",
  Spartan: "firstPosts",
  "Rattlesnake Ridge": "run",
  Excelsior: "biggest",
  Pinnacle: "runs",
  Asylum: "isNew",
  Hilltop: "qs",
  Outpost: "biggest",
  Trailhead: "qs",
  "The Great Awakening": "workouts",
};
export function aoFact(ao: RegionAo): string {
  const kind = FACTS[ao.site];
  if (kind === "qs") return plural(ao.qs, "different Q");
  if (kind === "firstPosts" && ao.firstPosts > 1) return `${ao.firstPosts} men’s first post`;
  if (kind === "run" && ao.run) return "all on the run";
  if (kind === "runs" && ao.run) return plural(ao.workouts, "run");
  if (kind === "biggest") return `${ao.biggest} on the biggest day`;
  if (kind === "isNew" && ao.isNew) return "new this year";
  if (kind === "workouts") return plural(ao.workouts, "workout");
  return plural(ao.men, "different man", "different men");
}

export function buildRegion(source: ExplorerData): RegionStats | null {
  const data = wrappedSnapshot(source);
  if (!inYear(data.asOf)) return null;
  const who = (r: DataRow) => normalizeDataName(r.pax);
  const recorded = data.rows.filter((r) => r.post && isPublicDataName(r.pax));
  const posts = recorded.filter((r) => inYear(r.date));
  const quirk = dayOneQuirk(recorded);
  const qs = recorded.filter((r) => r.q && !quirk(r));
  const count = <T,>(rows: DataRow[], of: (r: DataRow) => T) => new Set(rows.map(of)).size;

  const dates = new Map<string, Set<string>>();
  for (const r of posts) dates.set(who(r), (dates.get(who(r)) ?? new Set()).add(r.date));
  const fngs = [...bedrockFngDates(data)].filter(([, f]) => inYear(f.date));
  const days = fngs.map(
    ([key, f]) => new Set([f.date, ...[...(dates.get(key) ?? [])].filter((d) => d >= f.date)]).size,
  );
  const reached = (n: number) => days.filter((d) => d >= n).length;

  const aos = data.sites
    .filter((s) => s.active)
    .map(({ name: site }): RegionAo => {
      const at = posts.filter((r) => r.site === site);
      const turnout = new Map<string, Set<string>>();
      for (const r of at) turnout.set(r.date, (turnout.get(r.date) ?? new Set()).add(who(r)));
      return {
        site,
        posts: at.length,
        workouts: turnout.size,
        men: count(at, who),
        qs: count(qs.filter((r) => r.site === site && inYear(r.date)), who),
        biggest: Math.max(0, ...[...turnout.values()].map((men) => men.size)),
        firstPosts: fngs.filter(([, f]) => f.site === site).length,
        run: aoKind(site) === "run",
        isNew: at.length > 0 && !recorded.some((r) => r.site === site && !inYear(r.date)),
      };
    })
    .filter((ao) => ao.posts)
    .sort((a, b) => b.posts - a.posts || a.site.localeCompare(b.site));
  const typed = posts.filter((r) => aoKind(r.site));

  const firstQ = new Map<string, string>();
  for (const r of qs)
    if (r.date < (firstQ.get(who(r)) ?? "9999")) firstQ.set(who(r), r.date);

  const active = new Set(aos.map((ao) => ao.site));
  const visited = new Map<string, Set<string>>();
  for (const r of posts)
    if (active.has(r.site)) visited.set(who(r), (visited.get(who(r)) ?? new Set()).add(r.site));
  const been = [...visited.values()];
  const pairs = aos
    .flatMap((x, i) =>
      aos.slice(i + 1).map((y) => ({
        a: x.site,
        b: y.site,
        men: been.filter((s) => s.has(x.site) && s.has(y.site)).length,
      })),
    )
    .filter((p) => p.men)
    .sort((p, q) => q.men - p.men);

  return {
    year: WRAPPED_YEAR,
    asOf: data.asOf,
    posts: posts.length,
    workouts: count(posts, (r) => `${r.date}\0${r.site}`),
    men: count(posts, who),
    months: Array.from({ length: 12 }, (_, i) =>
      posts.filter((r) => Number(r.date.slice(5, 7)) === i + 1).length,
    ),
    fngs: { count: fngs.length, back: reached(2), five: reached(5), ten: reached(10) },
    aos,
    beatdown: Math.round((typed.filter((r) => aoKind(r.site) === "beatdown").length / Math.max(1, typed.length)) * 100),
    leaders: {
      count: count(qs.filter((r) => inYear(r.date)), who),
      first: [...firstQ.values()].filter(inYear).length,
    },
    connected: {
      twoPlus: been.filter((s) => s.size > 1).length,
      all: been.filter((s) => s.size === active.size).length,
      pairs,
    },
  };
}

export type RegionCardKey =
  | "open" | "posts" | "fngs" | "aos" | "genre" | "leaders" | "connected" | "next" | "yours";
/** Cards with something to say, in the script's order. */
export function regionCards(s: RegionStats): RegionCardKey[] {
  const show: [RegionCardKey, boolean][] = [
    ["open", true],
    ["posts", true],
    ["fngs", s.fngs.count > 0],
    ["aos", s.aos.length > 1],
    ["genre", s.beatdown > 0 && s.beatdown < 100],
    ["leaders", s.leaders.count > 0],
    ["connected", s.connected.pairs.length > 0],
    ["next", true],
    ["yours", true],
  ];
  return show.flatMap(([key, on]) => (on ? [key] : []));
}

/** Three round answers to pick from, low to high. The right one is last for posts and in the middle for men. */
export function guesses(answer: number, kind: "posts" | "fngs"): { options: number[]; right: number } {
  if (kind === "posts") {
    const right = Math.max(500, Math.round(answer / 500) * 500);
    return { options: [right * 0.4, right * 0.7, right].map((n) => Math.round(n / 100) * 100), right };
  }
  const gap = Math.max(1, Math.round(answer / 3 / 5) * 5);
  return { options: [answer - gap, answer, answer + gap], right: answer };
}
