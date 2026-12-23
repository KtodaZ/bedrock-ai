/** The trading card: shown as the last card and saved or shared as the image. */
import { DAY_NAMES, plural, shortDay, type WrappedStats } from "../../lib/wrapped";
import { CAP, INK, PATTERNS, PATTERN_ALPHA, TILE, TRACKING, coreLayers, cracks, path, press, pressLines, rockOf, seeded, type Fit, type Rock } from "./art";

const artURL = (name: string) => `/wrapped/art/${name}.webp`;
export const POSTER = { width: 1080, height: 1600 };

let fonts: Promise<unknown> | null = null;
/** Static cuts, because a canvas can't reach a variable font's width axis everywhere. */
export function loadPosterFonts() {
  const face = (family: string, file: string) => {
    const f = new FontFace(family, `url(/wrapped/${file}.woff2)`);
    document.fonts.add(f);
    return f.load();
  };
  return (fonts ??= Promise.all([
    ...[50, 75, 100].map((w) => face(`WrappedDisplay${w}`, `anybody-${w}`)),
    face("WrappedText", "instrument-600"),
  ]).catch((error) => {
    fonts = null;
    throw error;
  }));
}

/** The emblem for his PAX type. The card still draws without it. */
export async function posterArt(s: WrappedStats): Promise<HTMLImageElement | null> {
  const img = new Image();
  img.src = artURL(`type-${s.type.key}`);
  return img.decode().then(() => img, () => null);
}

function rockPattern(ctx: CanvasRenderingContext2D, m: Rock, scale: number) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = Math.round(TILE * scale);
  const t = tile.getContext("2d")!;
  const { d, stroke } = PATTERNS[m.pattern];
  t.scale(tile.width / TILE, tile.height / TILE);
  t.globalAlpha = PATTERN_ALPHA;
  t.strokeStyle = m.ink;
  t.lineWidth = stroke;
  t.lineCap = "round";
  t.stroke(new Path2D(d));
  return ctx.createPattern(tile, "repeat")!;
}

/** Caps of `text` with their top at `y`, cracked down to `ground` when it is given. */
function display(ctx: CanvasRenderingContext2D, text: string, fit: Fit, x: number, y: number, color: string, ground?: string) {
  ctx.font = `${fit.size}px WrappedDisplay${fit.wdth}`;
  ctx.fillStyle = color;
  const cap = fit.size * CAP;
  ctx.letterSpacing = `${fit.size * (TRACKING[fit.wdth] ?? 0)}px`;
  ctx.fillText(text, x, y + cap);
  ctx.letterSpacing = "0px";
  if (!ground) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = ground;
  cracks(text, fit.width, cap, fit.wdth === 50 ? 3 : 7).forEach((d, i) => {
    ctx.lineWidth = Math.max(2, fit.size * (i % 3 ? 0.011 : 0.02));
    ctx.stroke(new Path2D(d));
  });
  ctx.restore();
}

/** The six lines on the card, best first; only ones this man has. */
export function posterFacts(s: WrappedStats): [string, string][] {
  const facts: ([string, string] | null)[] = [
    [s.home.length > 1 ? "Home AOs" : s.aos.visited ? "Home AO" : "Posted at", s.home.slice(0, 2).join(" & ") + (s.home.length > 2 ? ` +${s.home.length - 2}` : "")],
    s.buddies?.names.length === 1 ? ["Twin", s.buddies.names[0]] : ["Posted with", plural(s.crew, "man", "men")],
    s.streak ? ["Longest streak", plural(s.streak.weeks, "week")] : null,
    s.q ? ["Q’d", plural(s.q.count, "time")] : null,
    s.eh ? ["EH’d", plural(s.eh.count, "man", "men")] : null,
    s.favoriteDays.length === 1 ? ["Favorite day", DAY_NAMES[s.favoriteDays[0]]] : null,
    s.aos.visited > 1 ? ["AOs", `${s.aos.visited} of ${s.aos.active}`] : null,
    ["First post of 2026", shortDay(s.opened.date)],
  ];
  return facts.filter((f): f is [string, string] => !!f).slice(0, 6);
}

const shape = (points: [number, number][]) => new Path2D(path(points));
const hexagon = (cx: number, cy: number, r: number) =>
  shape(Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 3) * k - Math.PI / 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  }));
/** A card knocked out of rock: straight sides, with every corner chipped its own way. */
function slab(x: number, y: number, w: number, h: number, seed: string) {
  const rand = seeded(seed + "slab");
  const chip = () => 26 + rand() * 44;
  const c = Array.from({ length: 8 }, chip);
  return shape([
    [x + c[0], y], [x + w - c[1], y], [x + w - c[1] * 0.3, y + c[2] * 0.4], [x + w, y + c[2]],
    [x + w, y + h - c[3]], [x + w - c[4] * 0.55, y + h - c[3] * 0.35], [x + w - c[4], y + h],
    [x + c[5], y + h], [x + c[5] * 0.35, y + h - c[6] * 0.45], [x, y + h - c[6]],
    [x, y + c[7]], [x + c[0] * 0.4, y + c[7] * 0.45],
  ]);
}

/** `grown` runs 0 to 1 as the core rises; 1 is the finished image. */
export function drawPoster(ctx: CanvasRenderingContext2D, s: WrappedStats, grown = 1, art: HTMLImageElement | null = null) {
  const { width: W, height: H } = POSTER;
  const home = rockOf(s.home[0], true);
  ctx.save();
  ctx.fillStyle = INK.black;
  ctx.fillRect(0, 0, W, H);

  // The frame is his home AO's rock, in gold.
  const frame = slab(14, 14, W - 28, H - 28, s.name);
  ctx.fillStyle = home.fill;
  ctx.fill(frame);
  ctx.fillStyle = rockPattern(ctx, home, 2.4);
  ctx.fill(frame);
  const inset = 62;
  ctx.fillStyle = INK.black;
  ctx.fill(slab(inset, inset, W - inset * 2, H - inset * 2, s.name + "in"));

  const pad = 112;
  const wide = W - pad * 2;
  const name = pressLines(s.name.toUpperCase(), wide, 250, 270);
  let y = 118;
  name.lines.forEach((line, i) => {
    display(ctx, line, name.fits[i], pad, y, INK.chalk);
    y += name.fits[i].size * CAP + 20;
  });

  // The window: one layer per post, first post at the bottom, across the whole card.
  const top = y + 22;
  const floor = 880;
  const view = { x: inset, w: W - inset * 2, h: floor - top };
  const { layers, top: crown } = coreLayers(s.layers, view.w, view.h, s.name, 110);
  ctx.save();
  ctx.translate(view.x, top);
  ctx.beginPath();
  ctx.rect(0, 0, view.w, view.h);
  ctx.clip();
  ctx.fillStyle = INK.black;
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.translate(0, (view.h - crown + 30) * (1 - grown));
  const patterns = new Map<string, CanvasPattern>();
  for (const layer of layers) {
    const m = rockOf(layer.site, s.home.includes(layer.site));
    const rock = new Path2D(layer.d);
    ctx.fillStyle = m.fill;
    ctx.fill(rock);
    if (layer.thick) {
      if (!patterns.has(layer.site)) patterns.set(layer.site, rockPattern(ctx, m, 2));
      ctx.fillStyle = patterns.get(layer.site)!;
      ctx.fill(rock);
    }
    ctx.strokeStyle = layer.thick ? INK.chalk : INK.black;
    ctx.lineWidth = layer.thick ? 4 : 1;
    ctx.stroke(rock);
  }
  ctx.restore();

  // The patch hexagon, set in the rock like a find.
  const cx = W / 2;
  const cy = top + view.h / 2;
  const r = Math.min(262, view.h / 2 - 14);
  ctx.fillStyle = INK.black;
  ctx.fill(hexagon(cx, cy, r));
  ctx.strokeStyle = INK.chalk;
  ctx.lineWidth = 7;
  ctx.stroke(hexagon(cx, cy, r - 20));
  const posts = s.posts.toLocaleString("en-US");
  const count = press(posts, r * 1.36, r * 1.15);
  const cap = count.size * CAP;
  display(ctx, posts, count, cx - count.width / 2, cy - cap / 2 - r * 0.12, INK.gold, INK.black);
  ctx.textAlign = "center";
  ctx.fillStyle = INK.chalk;
  ctx.font = `${Math.round(r * 0.19)}px WrappedText`;
  ctx.fillText(s.posts === 1 ? "post" : "posts", cx, cy + cap / 2 + r * 0.16);
  ctx.textAlign = "left";

  // The type, then the numbers.
  const badge = art ? 170 : 0;
  const type = press(s.type.name.toUpperCase(), wide - badge - (badge && 24), 130);
  y = floor + 58;
  display(ctx, s.type.name.toUpperCase(), type, pad, y, INK.gold);
  if (art) ctx.drawImage(art, W - pad - badge, y + (type.size * CAP - badge) / 2, badge, badge);
  y += type.size * CAP + 80;
  const facts = posterFacts(s);
  const rows = Math.ceil(facts.length / 2);
  const step = (H - 172 - y) / rows;
  const col = wide / 2 - 20;
  facts.forEach(([label, value], i) => {
    const x = pad + (i % 2) * (wide / 2 + 20);
    const at = y + Math.floor(i / 2) * step;
    ctx.fillStyle = INK.dust;
    ctx.font = "30px WrappedText";
    ctx.fillText(label, x, at);
    ctx.fillStyle = INK.chalk;
    let size = 48;
    ctx.font = `${size}px WrappedText`;
    while (ctx.measureText(value).width > col && size > 26) ctx.font = `${--size}px WrappedText`;
    ctx.fillText(value, x, at + 52);
  });

  ctx.fillStyle = INK.dust;
  ctx.font = "28px WrappedText";
  ctx.fillText("F3 Bedrock 2026 Wrapped", pad, H - 104);
  ctx.textAlign = "right";
  ctx.fillText(`Through ${shortDay(s.asOf)}`, W - pad, H - 104);
  ctx.restore();
}
