/**
 * The AO chapter of a site Q's Wrapped. Who runs which AO comes from the Q column of the
 * Sites tab, read live, so a handoff there moves the chapter to the new man.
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
const loose = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

export interface AoStats {
  site: string;
  /** Other men named as site Q beside him. */
  with: string[];
  posts: number;
  workouts: number;
  men: number;
  average: number;
  biggest: { date: string; men: number };
  /** The five biggest workouts, and who led them. */
  top: { date: string; men: number; qs: string[] }[];
  /** Posts by month, January first. */
  months: number[];
  /** Men whose first F3 post was here. */
  firstPosts: number;
  /** Different men who led here, and those whose first recorded Q was here. */
  qs: number;
  firstQs: number;
  /** The men who posted here most, not counting him. */
  regulars: { name: string; posts: number }[];
  /** Workouts here that he posted at. */
  his: number;
}

/** "Alex / Bo" and "Alex & Bo" are two men. */
const siteQs = (cell = "") =>
  cell.split(/\s*(?:[/&,+]|\band\b)\s*/i).map((n) => n.trim()).filter(Boolean);

/** Active AOs whose Sites row names this man as site Q. */
export function buildAos(source: ExplorerData, name: string): AoStats[] {
  const data = wrappedSnapshot(source);
  const who = (r: DataRow) => normalizeDataName(r.pax);
  const key = normalizeDataName(name);
  const recorded = data.rows.filter((r) => r.post && isPublicDataName(r.pax));
  const quirk = dayOneQuirk(recorded);
  const firstQ = new Map<string, DataRow>();
  for (const r of recorded)
    if (r.q && !quirk(r) && r.date < (firstQ.get(who(r))?.date ?? "9999")) firstQ.set(who(r), r);
  const fngs = [...bedrockFngDates(data).values()].filter((f) => inYear(f.date));

  return data.sites.flatMap((ao): AoStats[] => {
    // The whole cell first, in case a man's own name holds an "&" or "and".
    const listed = loose(ao.siteQ ?? "") === loose(name) ? [name] : siteQs(ao.siteQ);
    if (!ao.active || !listed.some((n) => loose(n) === loose(name))) return [];
    const at = recorded.filter((r) => r.site === ao.name && inYear(r.date));
    if (!at.length) return [];
    const turnout = new Map<string, Set<string>>();
    const posts = new Map<string, { name: string; posts: number }>();
    for (const r of at) {
      turnout.set(r.date, (turnout.get(r.date) ?? new Set()).add(who(r)));
      const man = posts.get(who(r)) ?? { name: r.pax.trim(), posts: 0 };
      man.posts++;
      posts.set(who(r), man);
    }
    const [date, crowd] = [...turnout].reduce((a, b) => (b[1].size > a[1].size ? b : a));
    return [{
      site: ao.name,
      with: listed.filter((n) => loose(n) !== loose(name) && isPublicDataName(n)),
      posts: at.length,
      workouts: turnout.size,
      men: posts.size,
      average: Math.round(at.length / turnout.size),
      biggest: { date, men: crowd.size },
      top: [...turnout]
        .sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]))
        .slice(0, 5)
        .map(([day, men]) => ({
          date: day,
          men: men.size,
          qs: [...new Set(at.filter((r) => r.date === day && r.q && !quirk(r)).map((r) => r.pax.trim()))],
        })),
      months: Array.from({ length: 12 }, (_, i) => at.filter((r) => Number(r.date.slice(5, 7)) === i + 1).length),
      firstPosts: fngs.filter((f) => f.site === ao.name).length,
      qs: new Set(at.filter((r) => r.q && !quirk(r)).map(who)).size,
      firstQs: [...firstQ.values()].filter((r) => inYear(r.date) && r.site === ao.name).length,
      regulars: [...posts].filter(([k]) => k !== key).map(([, m]) => m)
        .sort((a, b) => b.posts - a.posts || a.name.localeCompare(b.name)).slice(0, 3),
      his: posts.get(key)?.posts ?? 0,
    }];
  });
}

export type AoCardKey = "ao" | "turnout" | "regulars";
export const aoCards = (s: AoStats): AoCardKey[] =>
  s.regulars.length === 3 ? ["ao", "turnout", "regulars"] : ["ao", "turnout"];
