/** The three answers a question offers. Seeded, so the server and the phone agree. */
import { seeded } from "../app/wrapped/art";
import type { WrappedStats } from "./wrapped";
import type { AoStats } from "./wrappedAo";
import type { RegionStats } from "./wrappedRegion";

/** `right` holds the options that count as right: two when men are tied. */
export interface Quiz {
  options: string[];
  right: string[];
}
const num = (n: number) => n.toLocaleString("en-US");
/** Below this a man's total is no fun to guess, and might sting. */
const ENOUGH = 12;

/** Low to high, with the right one in any of the three places. */
function amounts(right: number, seed: string, step: number, round: number): Quiz {
  const rand = seeded(seed);
  const place = Math.floor(rand() * 3);
  const options = [0, 1, 2].map((i) => {
    if (i === place) return right;
    const near = right + (i - place) * step * (0.85 + rand() * 0.3);
    return Math.max(round, Math.round(near / round) * round);
  });
  return { options: options.map(num), right: [num(right)] };
}

export const postsQuiz = (s: WrappedStats): Quiz | null =>
  s.posts >= ENOUGH ? amounts(s.posts, `posts ${s.name}`, Math.max(3, s.posts * 0.27), 1) : null;

/** Rounded, as nobody knows it to the man. */
export function totalQuiz(s: RegionStats, seed: string): Quiz {
  const right = Math.max(500, Math.round(s.posts / 500) * 500);
  return amounts(right, `total ${seed}`, right * 0.3, 100);
}

export const twinQuiz = (s: WrappedStats): Quiz | null =>
  s.lineup && s.buddies ? { options: s.lineup, right: [s.buddies.names[0]] } : null;

/** Not when all three are tied. */
export const regularQuiz = (s: AoStats): Quiz | null =>
  s.regulars.length === 3 && s.regulars[0].posts > s.regulars[2].posts
    ? { options: s.regulars.map((r) => r.name).sort((a, b) => a.localeCompare(b)), right: s.regulars.filter((r) => r.posts === s.regulars[0].posts).map((r) => r.name) }
    : null;

export function pairQuiz(s: RegionStats): Quiz | null {
  const top = s.connected.pairs.slice(0, 3);
  if (top.length < 3 || top[0].men === top[1].men) return null;
  // An AO's name stays on one line.
  const whole = (site: string) => site.replace(/ /g, "\u00a0");
  const label = (p: (typeof top)[number]) => `${whole(p.a)} & ${whole(p.b)}`;
  return { options: top.map(label).sort((a, b) => a.localeCompare(b)), right: [label(top[0])] };
}
