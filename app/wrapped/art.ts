/**
 * The Wrapped visual system: the Bedrock logo's woodcut mine. White cuts on black, dark
 * rock, and gold for what a man struck. Pure functions, shared by the cards (SVG) and the
 * share image (canvas).
 */

export const INK = {
  black: "#0A0908",
  chalk: "#F4F0E4",
  gold: "#F5B82E",
  iron: "#3A342C",
  dust: "#B8B1A2",
  slate: "#756B5D",
} as const;

export type Pattern = "dots" | "dash" | "brick" | "hatch" | "wave" | "cross";
export interface Rock {
  fill: string;
  /** Text and cut marks that read on the fill. */
  ink: string;
  pattern: Pattern;
}
/** Each AO keeps its own cut marks; rock is dark, and only a man's own AO is gold. */
const AO_ROCK: Record<string, [fill: string, pattern: Pattern]> = {
  divento: ["#2B2620", "wave"],
  hilltop: ["#3D362D", "cross"],
  spartan: ["#1E1A16", "hatch"],
  "rattlesnake ridge": ["#4B4236", "dash"],
  trailhead: ["#332D26", "dots"],
  pinnacle: ["#1E1A16", "hatch"],
  "grizzly bar": ["#453C31", "brick"],
  asylum: ["#26211C", "cross"],
  excelsior: ["#3D362D", "brick"],
  "the great awakening": ["#1E1A16", "wave"],
  outpost: ["#4B4236", "dots"],
};
export const rockOf = (site: string, gold = false): Rock => {
  const [fill, pattern] = AO_ROCK[site.trim().toLowerCase()] ?? ["#2B2620", "dash"];
  return gold ? { fill: INK.gold, ink: INK.black, pattern } : { fill, ink: INK.chalk, pattern };
};

/** One 24-unit tile per rock pattern, stroked in the rock's ink (dots are zero-length strokes). */
export const TILE = 24;
export const PATTERNS: Record<Pattern, { d: string; stroke: number }> = {
  dots: { d: "M5 6h.01M17 4h.01M11 13h.01M22 15h.01M4 20h.01M16 21h.01", stroke: 3 },
  dash: { d: "M2 5h9M15 11h7M4 17h8M18 22h5", stroke: 1.8 },
  brick: { d: "M0 1h24M0 13h24M7 1v12M19 13v12", stroke: 1.6 },
  hatch: { d: "M-6 12L12 -6M-6 24L24 -6M0 30L30 0M12 30L30 12", stroke: 1.6 },
  wave: { d: "M0 6l6 -4l6 4l6 -4l6 4M0 18l6 -4l6 4l6 -4l6 4", stroke: 1.8 },
  cross: { d: "M4 6h6M7 3v6M16 18h6M19 15v6", stroke: 1.8 },
};
export const PATTERN_ALPHA = 0.34;

/** A small seeded generator, so a man's rock looks the same every time. */
export function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** A broken edge from x=0 to x=width around height y: straight chips, no curves. */
export function edge(rand: () => number, width: number, y: number, rough: number, step = 34) {
  const points: [number, number][] = [[0, y + (rand() - 0.5) * rough]];
  for (let x = step * (0.5 + rand()); x < width - step * 0.4; x += step * (0.45 + rand() * 1.1))
    points.push([x, y + (rand() - 0.5) * rough]);
  points.push([width, y + (rand() - 0.5) * rough]);
  return points;
}
export const path = (points: [number, number][]) =>
  "M" + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";

/** A rough lump of ore around (0,0): its outline, and the cuts between its faces. */
export function nugget(rand: () => number, r: number): { rock: [number, number][]; cuts: string } {
  const n = 6 + Math.floor(rand() * 3), turn = rand() * 6.28;
  const rock = Array.from({ length: n }, (_, i): [number, number] => {
    const a = turn + ((i + (rand() - 0.5) * 0.5) / n) * Math.PI * 2, d = r * (0.8 + rand() * 0.24);
    return [Math.cos(a) * d, Math.sin(a) * d * 0.92];
  });
  const face: [number, number] = [(rand() - 0.5) * r * 0.5, (rand() - 0.5) * r * 0.5];
  const cuts = [0, Math.floor(n / 3), Math.floor((2 * n) / 3)]
    .map((i) => `M${face[0].toFixed(1)} ${face[1].toFixed(1)}L${rock[i][0].toFixed(1)} ${rock[i][1].toFixed(1)}`).join("");
  return { rock, cuts };
}

/** Cracks running out from where the pick struck, across a `w` by `h` block of letters. */
export function cracks(seed: string, w: number, h: number, count = 6): string[] {
  const rand = seeded(seed + "crack");
  const x0 = w * (0.45 + rand() * 0.35), y0 = h * (0.3 + rand() * 0.35), turn = rand() * 6.28;
  const run = (x: number, y: number, a: number, left: number): string[] => {
    let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    const forks: string[] = [];
    while (left > 0 && x > -4 && x < w + 4 && y > -4 && y < h + 4) {
      const step = Math.min(w, h * 2) * (0.05 + rand() * 0.08), bend = a + (rand() - 0.5) * 1.5;
      x += Math.cos(bend) * step;
      y += Math.sin(bend) * step;
      left -= step;
      d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
      if (forks.length < 1 && rand() < 0.3) forks.push(...run(x, y, a + (rand() < 0.5 ? 0.9 : -0.9), left * 0.35));
    }
    return [d, ...forks];
  };
  return Array.from({ length: count }, (_, i) => run(x0, y0, turn + (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.6, w)).flat();
}

/** Stacked full-width bands from the bottom up, sized by weight, sharing each broken edge. */
export function bandPaths(weights: number[], height: number, seed: string, rough = 20) {
  const rand = seeded(seed);
  const total = weights.reduce((a, b) => a + b, 0);
  let y = height;
  let below = edge(rand, 390, y + 20, 0);
  return weights.map((weight) => {
    y -= (weight / total) * (height - rough);
    const above = edge(rand, 390, y, rough);
    const d = path([...below, ...[...above].reverse()]);
    below = above;
    return d;
  });
}

export interface Layer {
  d: string;
  site: string;
  /** Tall enough to show its rock pattern. */
  thick: boolean;
}
/**
 * One layer per post, first post at the bottom. A short year gives thick layers and a
 * short core; a long year gives thin layers and a full one.
 */
export function coreLayers(sites: string[], width: number, height: number, seed: string, maxLayer = 74) {
  const rand = seeded(seed);
  const each = Math.min(maxLayer, height / Math.max(1, sites.length));
  const total = each * sites.length;
  const rough = Math.min(16, each * 0.7);
  // Neighbours at one AO merge into a single seam, which keeps 200 layers readable.
  const runs: { site: string; count: number }[] = [];
  for (const site of sites) {
    const last = runs.at(-1);
    if (last?.site === site && each < 12) last.count++;
    else runs.push({ site, count: 1 });
  }
  let y = height;
  let below = edge(rand, width, y, 0, width / 6);
  const layers: Layer[] = runs.map((run, i) => {
    y -= run.count * each;
    const above = edge(rand, width, y, i === runs.length - 1 ? Math.max(rough, 8) : rough, width / 6);
    const d = path([...below, ...[...above].reverse()]);
    below = above;
    return { d, site: run.site, thick: run.count * each > 26 };
  });
  return { layers, top: height - total };
}

/** Advance widths (per 1000) of Anybody Black for ASCII 32–126 at three widths. */
const WIDTHS = [50, 75, 100] as const;
const ADVANCE: Record<number, number[]> = {
  50: [100,220,249,545,379,470,484,146,238,238,245,243,206,235,190,278,372,328,372,366,402,366,366,322,366,366,190,206,244,236,244,390,527,380,372,370,370,251,250,372,372,187,368,383,254,604,480,368,372,368,376,375,310,372,386,609,404,398,254,265,326,265,260,332,173,382,370,376,370,375,289,371,370,190,195,391,185,554,370,370,370,370,370,378,280,372,392,636,393,407,252,266,154,266,312],
  75: [182,264,296,698,540,647,682,179,325,328,289,286,278,365,236,418,522,481,530,525,540,522,525,468,521,526,238,272,354,283,353,545,766,584,553,549,549,429,407,563,560,268,548,544,404,806,675,559,538,559,550,556,500,564,568,860,578,584,440,348,452,348,346,517,270,556,547,530,551,550,416,552,544,260,272,544,259,804,542,548,547,548,542,548,424,542,544,842,556,552,424,358,196,356,402],
  100: [262,307,344,851,701,824,879,212,412,418,332,330,350,494,280,558,672,634,688,684,678,678,684,612,675,687,286,337,463,330,462,700,1005,787,734,727,728,606,564,753,750,350,728,704,553,1006,869,749,702,749,724,737,690,754,751,1110,753,770,626,430,576,431,433,701,367,728,724,682,732,724,544,734,718,332,348,696,332,1052,714,726,724,726,716,718,567,713,696,1049,719,696,596,450,240,445,490],
};
/** Capital height as a share of font size. */
export const CAP = 0.675;
/** The narrow cut sets its letters almost touching; this opens them enough to read. */
export const TRACKING: Record<number, number> = { 50: 0.022 };
const measure = (text: string, width: number) => {
  const plain = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  let sum = 0;
  for (const ch of plain) sum += ADVANCE[width][ch.charCodeAt(0) - 32] ?? ADVANCE[width][45];
  return sum / 1000 + plain.length * (TRACKING[width] ?? 0);
};
export interface Fit {
  size: number;
  /** Anybody's width axis, one of the three static cuts. */
  wdth: number;
  /** Width the text takes at this size. */
  width: number;
}
/**
 * Presses a line of Anybody Black to fill `box`: the tallest letters up to `maxSize`,
 * then the widest cut that still fits. Pure, so server, browser and canvas agree.
 */
export function press(text: string, box: number, maxSize: number): Fit {
  let best: Fit = { size: 0, wdth: 50, width: 0 };
  for (const wdth of WIDTHS) {
    const em = measure(text, wdth);
    const size = Math.min(maxSize, box / em);
    if (size > best.size + 0.01 || (size >= best.size - 0.01 && wdth > best.wdth))
      best = { size, wdth, width: em * size };
  }
  return best;
}
/** Splits a name over lines when that prints it larger. */
export function pressLines(text: string, box: number, maxSize: number, maxHeight: number, leading = 0.86) {
  const words = text.split(" ");
  const options: string[][] = [[text]];
  for (let i = 1; i < words.length; i++) {
    options.push([words.slice(0, i).join(" "), words.slice(i).join(" ")]);
    for (let j = i + 1; j < words.length; j++)
      options.push([words.slice(0, i).join(" "), words.slice(i, j).join(" "), words.slice(j).join(" ")]);
  }
  let best: { lines: string[]; fits: Fit[]; score: number } | null = null;
  for (const lines of options) {
    let fits = lines.map((l) => press(l, box, maxSize));
    const tall = fits.reduce((sum, f) => sum + f.size * leading, 0);
    if (tall > maxHeight) fits = lines.map((l) => press(l, box, maxSize * (maxHeight / tall)));
    const score = Math.min(...fits.map((f) => f.size)) + fits.reduce((s, f) => s + f.width, 0) / fits.length / 50;
    if (!best || score > best.score) best = { lines, fits, score };
  }
  return best!;
}
