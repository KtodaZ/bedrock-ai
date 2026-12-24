/**
 * What opens under "Dig deeper": the rows behind one man's cards. Same public rows and
 * same rules as his cards, so every list adds up to the number it opens from.
 */
import { companions, isPublicDataName, normalizeDataName, type DataRow, type ExplorerData } from "./dataExplorer";
import { HIDDEN_PAX, type ChallengeResult } from "./ehChallenge";
import { WRAPPED_YEAR, dayOneQuirk, ehName, siteCounts, wrappedSnapshot, type SiteCount, type WrappedStats } from "./wrapped";

const MATES = 10;
/** Up to this many posts, each one also says who was there. */
const FEW = 5;
const NAMED = 6;

export interface DeepStats {
  /** Every 2026 post, newest first. */
  log: { date: string; site: string; q?: true; men?: string[]; more?: number }[];
  mates: { name: string; posts: number; first: { date: string; site: string }; sites: SiteCount[] }[];
  /** `first` is his first recorded post there in any year. Events come last. */
  aos: { site: string; posts: number; first: string; event?: true }[];
  /** Newest first. `men` counts everyone there, him included. */
  qs: { date: string; site: string; men: number; fngs: number }[];
  eh: { name: string; posts: number; since: string; brought: string[] }[];
}

export function buildDeep(source: ExplorerData, challenge: ChallengeResult, stats: WrappedStats): DeepStats {
  const data = wrappedSnapshot(source);
  const who = (r: DataRow) => normalizeDataName(r.pax);
  const at = (r: DataRow) => `${r.date}\0${r.site}`;
  const key = normalizeDataName(stats.name);
  const posted = data.rows
    .filter((r) => r.post && isPublicDataName(r.pax))
    .sort((a, b) => a.date.localeCompare(b.date) || a.site.localeCompare(b.site));
  const inYear = (r: DataRow) => r.date.startsWith(`${WRAPPED_YEAR}-`);
  const doubtful = dayOneQuirk(data.rows);

  const always = posted.filter((r) => who(r) === key);
  const mine = always.filter(inYear);
  const mornings = new Map<string, DataRow[]>(always.map((r) => [at(r), []]));
  for (const r of posted) {
    const there = mornings.get(at(r));
    if (there && !there.some((x) => who(x) === who(r))) there.push(r);
  }
  const led = (r: DataRow) => r.q && !doubtful(r);
  const few = mine.length <= FEW;

  return {
    log: mine.map((r) => {
      const men = few
        ? mornings.get(at(r))!.filter((x) => who(x) !== key).map((x) => x.pax.trim()).sort((a, b) => a.localeCompare(b))
        : [];
      return {
        date: r.date,
        site: r.site,
        ...(led(r) && { q: true as const }),
        ...(men.length && { men: men.slice(0, NAMED) }),
        ...(men.length > NAMED && { more: men.length - NAMED }),
      };
    }).reverse(),
    mates: companions({ ...data, rows: posted.filter(inYear) }, stats.name, "with").slice(0, MATES).map(({ name, count }) => {
      const mate = normalizeDataName(name);
      const shared = [...mornings.values()].flatMap((men) => men.filter((r) => who(r) === mate));
      return {
        name: name.trim(),
        posts: count,
        first: { date: shared[0].date, site: shared[0].site },
        sites: siteCounts(shared.filter(inYear)),
      };
    }),
    aos: [...stats.sites]
      .map(({ site, posts }) => ({
        site,
        posts,
        first: always.find((r) => r.site === site)!.date,
        ...(stats.events.some((e) => e.site === site) && { event: true as const }),
      }))
      .sort((a, b) => Number(!!a.event) - Number(!!b.event)),
    qs: mine.filter(led).map((r) => {
      const men = mornings.get(at(r))!;
      return { date: r.date, site: r.site, men: men.length, fngs: men.filter((x) => x.fng).length };
    }).reverse(),
    eh: (stats.eh?.men ?? []).map(({ name, posts }) => ({
      name,
      posts,
      since: challenge.fngs.find((f) => f.name === name)!.firstPost,
      brought: challenge.fngs
        .filter((f) => f.name !== HIDDEN_PAX && isPublicDataName(f.name) && f.ehBy && normalizeDataName(ehName(f.ehBy)) === normalizeDataName(name))
        .map((f) => f.name),
    })),
  };
}
