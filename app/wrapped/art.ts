/**
 * The Wrapped visual system: a drill core pulled from Bedrock. Each AO is a mineral
 * with its own colour and rock pattern, each post is one layer. Pure functions, shared
 * by the cards (SVG) and the share image (canvas).
 */

export const INK = {
  coal: "#14120F",
  seam: "#26221D",
  quartz: "#EEF0EA",
  dust: "#B9B6AC",
} as const;

export type Pattern = "dots" | "dash" | "brick" | "hatch" | "wave" | "cross";
export interface Mineral {
  mineral: string;
  fill: string;
  /** Text and pattern ink that reads on the fill. */
  ink: string;
  pattern: Pattern;
}
const AO_MINERALS: Record<string, Mineral> = {
  divento: { mineral: "azurite", fill: "#2453C9", ink: INK.quartz, pattern: "wave" },
  hilltop: { mineral: "malachite", fill: "#0F7B52", ink: INK.quartz, pattern: "cross" },
  spartan: { mineral: "cinnabar", fill: "#CF3320", ink: INK.quartz, pattern: "hatch" },
  "rattlesnake ridge": { mineral: "sulphur", fill: "#F4C51D", ink: INK.coal, pattern: "dash" },
  trailhead: { mineral: "olivine", fill: "#97B22F", ink: INK.coal, pattern: "dots" },
  pinnacle: { mineral: "turquoise", fill: "#3DBDAE", ink: INK.coal, pattern: "hatch" },
  "grizzly bar": { mineral: "tiger's eye", fill: "#9A561E", ink: INK.quartz, pattern: "brick" },
  asylum: { mineral: "rhodonite", fill: "#EC7C9B", ink: INK.coal, pattern: "cross" },
  excelsior: { mineral: "carnelian", fill: "#F47B20", ink: INK.coal, pattern: "brick" },
  "the great awakening": { mineral: "celestite", fill: "#93C7EE", ink: INK.coal, pattern: "wave" },
  outpost: { mineral: "garnet", fill: "#7C1B3B", ink: INK.quartz, pattern: "dots" },
};
const EVENT: Mineral = { mineral: "quartz", fill: INK.quartz, ink: INK.coal, pattern: "dash" };
/** CSAUPs, convergences and any AO added later read as quartz until given a mineral. */
export const mineralOf = (site: string): Mineral =>
  AO_MINERALS[site.trim().toLowerCase()] ?? EVENT;

/** One 24-unit tile per rock pattern, stroked in the mineral's ink (dots are zero-length strokes). */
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

/** Advance widths (per 1000) of Anybody Black for ASCII 32–126 at five widths. */
const WIDTHS = [50, 75, 100, 125, 150] as const;
const ADVANCE: Record<number, number[]> = {
  50: [100,220,249,545,379,470,484,146,238,238,245,243,206,235,190,278,372,328,372,366,402,366,366,322,366,366,190,206,244,236,244,390,527,380,372,370,370,251,250,372,372,187,368,383,254,604,480,368,372,368,376,375,310,372,386,609,404,398,254,265,326,265,260,332,173,382,370,376,370,375,289,371,370,190,195,391,185,554,370,370,370,370,370,378,280,372,392,636,393,407,252,266,154,266,312],
  75: [182,264,296,698,540,647,682,179,325,328,289,286,278,365,236,418,522,481,530,525,540,522,525,468,521,526,238,272,354,283,353,545,766,584,553,549,549,429,407,563,560,268,548,544,404,806,675,559,538,559,550,556,500,564,568,860,578,584,440,348,452,348,346,517,270,556,547,530,551,550,416,552,544,260,272,544,259,804,542,548,547,548,542,548,424,542,544,842,556,552,424,358,196,356,402],
  100: [262,307,344,851,701,824,879,212,412,418,332,330,350,494,280,558,672,634,688,684,678,678,684,612,675,687,286,337,463,330,462,700,1005,787,734,727,728,606,564,753,750,350,728,704,553,1006,869,749,702,749,724,737,690,754,751,1110,753,770,626,430,576,431,433,701,367,728,724,682,732,724,544,734,718,332,348,696,332,1052,714,726,724,726,716,718,567,713,696,1049,719,696,596,450,240,445,490],
  125: [344,350,391,1004,862,1002,1077,245,500,508,376,373,422,624,326,699,822,788,846,842,816,834,844,758,830,848,334,402,572,377,572,854,1244,991,916,906,906,784,720,944,939,432,908,864,703,1207,1064,940,868,940,899,918,880,946,934,1360,928,957,812,514,702,514,520,886,464,902,902,836,914,899,672,916,894,403,425,849,407,1301,888,904,902,905,889,890,711,884,848,1256,882,840,768,543,283,534,579],
  150: [425,394,438,1157,1023,1178,1275,278,587,598,420,416,494,754,371,840,971,941,1005,1001,955,989,1003,903,984,1009,382,468,682,424,682,1009,1483,1195,1097,1084,1085,962,877,1134,1128,513,1087,1025,853,1408,1258,1130,1033,1130,1074,1100,1069,1137,1116,1610,1102,1143,998,596,827,597,607,1070,561,1076,1079,990,1095,1074,799,1098,1068,474,502,1002,481,1550,1060,1082,1079,1083,1062,1060,855,1055,1000,1462,1046,985,940,635,326,624,668],
};
/** Capital height as a share of font size. */
export const CAP = 0.675;
const measure = (text: string, width: number) => {
  const plain = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  let sum = 0;
  for (const ch of plain) sum += ADVANCE[width][ch.charCodeAt(0) - 32] ?? ADVANCE[width][45];
  return sum / 1000;
};
export interface Fit {
  size: number;
  /** Anybody's width axis, one of the five static cuts. */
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
