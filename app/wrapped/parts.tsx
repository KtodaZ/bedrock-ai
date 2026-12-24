/** Drawing parts shared by every chapter of the story. */
import type { CSSProperties, ReactNode } from "react";
import { INK, PATTERNS, PATTERN_ALPHA, TILE, bandPaths, cracks, edge, nugget, path, press, pressLines, rockOf, seeded, TRACKING, type Fit, type Rock } from "./art";
import { useSound } from "./sound";
import styles from "./wrapped.module.css";

/** Cards are drawn on a 390-unit-wide stage; `--u` is one unit. */
export const u = (n: number) => `calc(${n.toFixed(2)} * var(--u))`;
export const BOX = 342;
export const num = (n: number) => n.toLocaleString("en-US");
export const ordinal = (n: number) =>
  n + (n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th"));

export interface Ground {
  bg: string;
  ink: string;
}
export const BLACK: Ground = { bg: INK.black, ink: INK.chalk };
export const GOLD: Ground = { bg: INK.gold, ink: INK.black };
export const CHALK: Ground = { bg: INK.chalk, ink: INK.black };
/** Sets a surface's colours; `--ground` is what shows through the cracks in its letters. */
export const on = ({ bg, ink }: Ground, more: Record<string, string | number> = {}) =>
  ({ background: bg, color: ink, "--ground": bg, "--ink": ink, ...more }) as CSSProperties;

/** The woodcut scenes, white cuts on clear. */
export const ART = ["entrance", "strike", "cart", "crew", "lantern", "pair", "handoff", "foreman", "pickaxe"] as const;
export type ArtName = (typeof ART)[number];
export const artURL = (name: string) => `/wrapped/art/${name}.webp`;
/** Fills what is left of the card, standing on its bottom edge. */
export function Scene({ art, wide = false, whole = false }: { art: ArtName; wide?: boolean; whole?: boolean }) {
  useSound(art === "cart" && "cart");
  // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed
  return <div className={`${styles.scene} ${wide ? styles.wide : ""} ${whole ? styles.whole : ""}`}><img src={artURL(art)} alt="" draggable={false} /></div>;
}

const type = ({ size, wdth }: Fit): CSSProperties => ({ fontSize: u(size), fontStretch: `${wdth}%`, letterSpacing: TRACKING[wdth] && `${TRACKING[wdth]}em` });

/**
 * One or more pressed lines of cracked stone. `struck` swings the pick at them once, and
 * the cracks run out from the blow.
 */
export function Press({ children, max = 200, height = 400, struck = false, as: Tag = "p", color, box = BOX }: { children: string; max?: number; height?: number; struck?: boolean; as?: "p" | "h1" | "h2"; color?: string; box?: number }) {
  useSound(struck && "strike", 0.42); // When the swing lands in wrapped.module.css.
  const { lines, fits } = pressLines(children.toUpperCase(), box, max, height);
  const w = Math.max(...fits.map((f) => f.width));
  const h = fits.reduce((sum, f) => sum + f.size * 0.81, 0);
  const rand = seeded(children + "chips");
  const thin = Math.min(...fits.map((f) => f.size));
  // Small or narrow letters stay whole, so a name can always be read.
  const breaks = thin < 75 ? 0 : fits.some((f) => f.wdth === 50) ? 3 : struck ? 7 : 5;
  return (
    <Tag className={`${styles.press} ${struck ? styles.struck : ""}`} style={{ color }} aria-label={children}>
      {lines.map((line, i) => (
        <span key={i} aria-hidden="true" style={type(fits[i])}>{line}</span>
      ))}
      <svg className={styles.cracks} viewBox={`0 0 ${w.toFixed(1)} ${h.toFixed(1)}`} style={{ width: u(w) }} preserveAspectRatio="none" aria-hidden="true">
        {cracks(children, w, h, breaks).map((d, i) => <path key={i} d={d} pathLength={1} strokeWidth={Math.max(0.9, thin * (i % 3 ? 0.011 : 0.02))} />)}
      </svg>
      {struck && (
        <span className={styles.blow} aria-hidden="true" style={{ left: `min(${u(w * 0.62)}, 100%)` }}>
          <b><s style={{ maskImage: `url(${artURL("pickaxe")})`, WebkitMaskImage: `url(${artURL("pickaxe")})` }} /></b>
          {Array.from({ length: 9 }, (_, i) => {
            const a = (i / 9) * 6.28 + rand();
            return <i key={i} style={{ "--x": u(Math.cos(a) * (60 + rand() * 90)), "--y": u(Math.sin(a) * (50 + rand() * 70)), width: u(6 + rand() * 9), height: u(5 + rand() * 7) } as CSSProperties} />;
          })}
        </span>
      )}
    </Tag>
  );
}

/** Several names, each on its own line, so no name runs into the next. */
export function Names({ names, max, height, color }: { names: string[]; max: number; height: number; color?: string }) {
  if (names.length === 1) return <Press as="h2" max={max} height={height} color={color}>{names[0]}</Press>;
  return (
    <h2 className={`${styles.press} ${styles.several}`} style={{ color }} aria-label={names.join(", ")}>
      {names.map((name) => {
        const fit = press(name.toUpperCase(), BOX, Math.min(max, height / names.length));
        return <span key={name} aria-hidden="true" style={type(fit)}>{name}</span>;
      })}
    </h2>
  );
}

function RockPattern({ id, rock }: { id: string; rock: Rock }) {
  const { d, stroke } = PATTERNS[rock.pattern];
  return (
    <pattern id={id} width={TILE} height={TILE} patternUnits="userSpaceOnUse" patternTransform="scale(1.5)">
      <path d={d} fill="none" stroke={rock.ink} strokeWidth={stroke} strokeLinecap="round" opacity={PATTERN_ALPHA} />
    </pattern>
  );
}

/** Layers of rock across the stage, deepest first. His home AO is the gold vein. */
export function Strata({ sites, weights, height, seed, gold = [] }: { sites: string[]; weights: number[]; height: number; seed: string; gold?: string[] }) {
  return (
    <svg className={`${styles.strata} ${styles.rise}`} viewBox={`0 0 390 ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>{sites.map((site, i) => <RockPattern key={i} id={`rock${i}`} rock={rockOf(site, gold.includes(site))} />)}</defs>
      {bandPaths(weights, height, seed).map((d, i) => (
        <g key={i} style={{ "--i": sites.length - i } as CSSProperties}>
          <path d={d} fill={rockOf(sites[i], gold.includes(sites[i])).fill} stroke={INK.chalk} strokeWidth="2.5" />
          <path d={d} fill={`url(#rock${i})`} />
        </g>
      ))}
    </svg>
  );
}

export function Line({ children, big = false }: { children: ReactNode; big?: boolean }) {
  return <p className={big ? styles.lead : styles.line}>{children}</p>;
}

/** Black rock with a broken top edge, rising from the bottom of a card. */
export function Pit({ seed, children, fill = false }: { seed: string; children: ReactNode; fill?: boolean }) {
  return (
    <div className={`${styles.pit} ${fill ? styles.pitFill : ""}`} style={on(BLACK)}>
      <svg className={styles.pitEdge} viewBox="0 0 390 24" preserveAspectRatio="none" aria-hidden="true">
        <path d={path([...edge(seeded(seed), 390, 12, 18), [390, 24], [0, 24]])} fill={INK.black} />
      </svg>
      {children}
    </div>
  );
}

/** A pile of ore, one lump per man. */
export function Ore({ count, fill, cut }: { count: number; fill: string | ((i: number) => string); cut: string }) {
  const W = 342, H = 380;
  let r = 58;
  const columns = (size: number) => Math.max(1, Math.floor((W - size) / (size * 1.86)));
  while (r > 5 && Math.ceil(count / columns(r)) * r * 1.66 + r * 0.4 > H) r -= 0.5;
  const cols = columns(r), rand = seeded("ore" + count);
  return (
    <svg className={`${styles.chart} ${styles.dig}`} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" preserveAspectRatio="xMinYMin meet">
      {Array.from({ length: count }, (_, i) => {
        const line = Math.floor(i / cols);
        const { rock, cuts } = nugget(rand, r);
        return (
          <g key={i} transform={`translate(${(r + (i % cols) * r * 1.86 + (line % 2 ? r * 0.93 : 0)).toFixed(1)} ${(r + line * r * 1.66).toFixed(1)})`}>
            <path d={path(rock)} fill={typeof fill === "string" ? fill : fill(i)} />
            <path d={cuts} stroke={cut} strokeWidth={Math.max(0.7, r * 0.07)} fill="none" />
          </g>
        );
      })}
    </svg>
  );
}

/** Shafts dug down from the surface, one per day or month; the deepest are marked. */
export function Shafts({ values, labels, names, best, ink, hit }: { values: number[]; labels: string[]; names: string[]; best: (i: number) => boolean; ink: string; hit: string }) {
  const most = Math.max(...values, 1), n = values.length, wide = n > 7 ? 23 : 38, rand = seeded(names.join() + values.join());
  return (
    <svg className={styles.chart} viewBox="0 0 342 400" role="img" aria-label={names.map((d, i) => `${d} ${values[i]}`).join(", ")}>
      {values.map((v, i) => {
        const x = i * ((342 - wide) / (n - 1)), d = v ? 14 + (v / most) * 316 : 0;
        const tip: [number, number][] = [[x + wide, 34 + d - rand() * 8], [x + wide * 0.62, 34 + d + rand() * 6], [x + wide * 0.3, 34 + d - 5 - rand() * 5], [x, 34 + d]];
        return (
          <g key={i} fill={ink} className={styles.tick} textAnchor="middle">
            <text x={x + wide / 2} y={18}>{labels[i]}</text>
            {v > 0 && <path className={styles.bore} style={{ "--i": i } as CSSProperties} d={path([[x, 34], [x + wide, 34], ...tip])} fill={best(i) ? hit : ink} />}
            <text x={x + wide / 2} y={34 + d + 24}>{v || "–"}</text>
          </g>
        );
      })}
      <rect x="0" y="30" width="342" height="4" fill={ink} />
    </svg>
  );
}

export function Slab({ fill, seed }: { fill: string; seed: string }) {
  return (
    <svg viewBox="0 0 390 170" preserveAspectRatio="none" aria-hidden="true">
      <path d={path([...edge(seeded(seed), 390, 9, 13), [390, 172], [0, 172]])} fill={fill} />
    </svg>
  );
}

const IRON: Ground = { bg: INK.iron, ink: INK.chalk };
const SLABS = { black: [GOLD, CHALK, IRON], gold: [CHALK, IRON, BLACK] };
/** How his guess went, over the answer. */
export const Verdict = ({ right, guess }: { right: boolean; guess: string }) => (
  <p className={`${styles.verdict} ${right ? styles.right : ""}`}>{right ? "You called it" : `You guessed ${guess}`}</p>
);

/** A question, and three slabs of rock to guess from. */
export function Question({ title, options, over, onPick }: { title: string; options: string[]; over: keyof typeof SLABS; onPick: (label: string) => void }) {
  return (
    <div className={`${styles.card} ${styles.flush}`}>
      <div className={styles.inset}>
        <p className={styles.quizTag}><b>Quiz</b>Tap your guess</p>
        <Press as="h2" max={92} height={260}>{title}</Press>
      </div>
      <ul className={`${styles.bands} ${styles.lineup}`}>
        {options.map((label, i) => (
          <li key={label} style={on(SLABS[over][i], { "--i": i, background: "none" })}>
            <Slab fill={SLABS[over][i].bg} seed={label} />
            <button type="button" onClick={() => onPick(label)} aria-label={label}><i aria-hidden="true">{"ABC"[i]}</i><Press box={282} max={92} height={80}>{label}</Press></button>
          </li>
        ))}
      </ul>
    </div>
  );
}
