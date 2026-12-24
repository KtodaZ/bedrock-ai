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
import { bedrockFngDates } from "./community";
import { WRAPPED_YEAR, dayOneQuirk, wrappedSnapshot } from "./wrapped";

const inYear = (date: string) => date.startsWith(`${WRAPPED_YEAR}-`);

export interface RegionAo {
  site: string;
  posts: number;
  men: number;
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
  leaders: { count: number; first: number };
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
      return {
        site,
        posts: at.length,
        men: count(at, who),
      };
    })
    .filter((ao) => ao.posts)
    .sort((a, b) => b.posts - a.posts || a.site.localeCompare(b.site));

  const firstQ = new Map<string, string>();
  for (const r of qs)
    if (r.date < (firstQ.get(who(r)) ?? "9999")) firstQ.set(who(r), r.date);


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
    leaders: {
      count: count(qs.filter((r) => inYear(r.date)), who),
      first: [...firstQ.values()].filter(inYear).length,
    },
  };
}

export type RegionCardKey =
  | "bedrock" | "total" | "fngs" | "aos" | "leaders" | "yours";
/** Cards with something to say. `own` when they follow a man's own cards. */
export function regionCards(s: RegionStats, own = false): RegionCardKey[] {
  const show: [RegionCardKey, boolean][] = [
    ["bedrock", true],
    ["total", true],
    ["fngs", s.fngs.count > 0],
    ["aos", s.aos.length > 1],
    ["leaders", s.leaders.count > 0],
    ["yours", !own],
  ];
  return show.flatMap(([key, on]) => (on ? [key] : []));
}
