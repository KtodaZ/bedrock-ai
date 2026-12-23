/** Drawing parts shared by the personal story and the region story. */
import type { CSSProperties, ReactNode } from "react";
import { INK, PATTERNS, PATTERN_ALPHA, TILE, bandPaths, edge, mineralOf, path, press, pressLines, seeded, type Mineral } from "./art";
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
export const ground = (site: string): Ground => ({ bg: mineralOf(site).fill, ink: mineralOf(site).ink });
export const COAL: Ground = { bg: INK.coal, ink: INK.quartz };
export const QUARTZ: Ground = { bg: INK.quartz, ink: INK.coal };

/** One or more pressed lines. `slip` cuts the letters along a fault that slides and locks. */
export function Press({ children, max = 200, height = 400, slip = false, as: Tag = "p", color, box = BOX }: { children: string; max?: number; height?: number; slip?: boolean; as?: "p" | "h1" | "h2"; color?: string; box?: number }) {
  const { lines, fits } = pressLines(children.toUpperCase(), slip ? box * 0.955 : box, max, height);
  return (
    <Tag className={`${styles.press} ${slip ? styles.slip : ""}`} style={{ color }} aria-label={children}>
      {lines.map((line, i) => (
        <span key={i} aria-hidden="true" style={{ fontSize: u(fits[i].size), fontStretch: `${fits[i].wdth}%`, "--i": i } as CSSProperties}>
          <span>{line}</span>
          {slip && <span>{line}</span>}
        </span>
      ))}
    </Tag>
  );
}

/** Several names, each on its own line, so no name runs into the next. */
export function Names({ names, max, height }: { names: string[]; max: number; height: number }) {
  if (names.length === 1) return <Press as="h2" max={max} height={height}>{names[0]}</Press>;
  return (
    <h2 className={`${styles.press} ${styles.several}`} aria-label={names.join(", ")}>
      {names.map((name) => {
        const fit = press(name.toUpperCase(), BOX, Math.min(max, height / names.length));
        return <span key={name} aria-hidden="true" style={{ fontSize: u(fit.size), fontStretch: `${fit.wdth}%` }}><span>{name}</span></span>;
      })}
    </h2>
  );
}

export function RockPattern({ id, m, scale = 1 }: { id: string; m: Mineral; scale?: number }) {
  const { d, stroke } = PATTERNS[m.pattern];
  return (
    <pattern id={id} width={TILE} height={TILE} patternUnits="userSpaceOnUse" patternTransform={`scale(${scale})`}>
      <path d={d} fill="none" stroke={m.ink} strokeWidth={stroke} strokeLinecap="round" opacity={PATTERN_ALPHA} />
    </pattern>
  );
}
const idOf = (scope: string, site: string) => scope + site.replace(/[^a-z0-9]/gi, "");

/** Bands across the full stage in the colours of his AOs, deepest first. */
export function Strata({ sites, weights, height, seed, scope, className = "" }: { sites: string[]; weights: number[]; height: number; seed: string; scope: string; className?: string }) {
  const bands = bandPaths(weights, height, seed).map((d, i) => ({ d, site: sites[i] }));
  return (
    <svg className={`${styles.strata} ${className}`} viewBox={`0 0 390 ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>{[...new Set(sites)].map((site) => <RockPattern key={site} id={idOf(scope, site)} m={mineralOf(site)} scale={1.5} />)}</defs>
      {bands.map((b, i) => (
        <g key={i} style={{ "--i": bands.length - i } as CSSProperties}>
          <path d={b.d} fill={mineralOf(b.site).fill} />
          <path d={b.d} fill={`url(#${idOf(scope, b.site)})`} />
        </g>
      ))}
    </svg>
  );
}

export function Line({ children, big = false }: { children: ReactNode; big?: boolean }) {
  return <p className={big ? styles.lead : styles.line}>{children}</p>;
}

/** A broken top edge for the dark rock that rises behind a list. */
export function Cut({ seed }: { seed: string }) {
  const points = edge(seeded(seed), 390, 12, 18);
  return (
    <svg className={styles.cutEdge} viewBox="0 0 390 24" preserveAspectRatio="none" aria-hidden="true">
      <path d={path([...points, [390, 24], [0, 24]])} fill={INK.coal} />
    </svg>
  );
}

/** The logo's hexagon, one per man. */
export function Hexes({ count, ink }: { count: number; ink: string | ((i: number) => string) }) {
  const W = 342, H = 380;
  let r = 60;
  const columns = (size: number) => Math.max(1, Math.floor((W - (size * Math.sqrt(3)) / 2) / (size * Math.sqrt(3))));
  while (r > 5 && (Math.ceil(count / columns(r)) - 1) * r * 1.5 + r * 2 > H) r -= 0.5;
  const cols = columns(r);
  const w = r * Math.sqrt(3);
  return (
    <svg className={`${styles.chart} ${styles.dig}`} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" preserveAspectRatio="xMinYMin meet">
      {Array.from({ length: count }, (_, i) => {
        const line = Math.floor(i / cols);
        const cx = w / 2 + (i % cols) * w + (line % 2 ? w / 2 : 0);
        const cy = r + line * r * 1.5;
        const points = Array.from({ length: 6 }, (_, k) => {
          const a = (Math.PI / 3) * k - Math.PI / 2;
          return `${(cx + Math.cos(a) * r * 0.9).toFixed(1)},${(cy + Math.sin(a) * r * 0.9).toFixed(1)}`;
        });
        return <polygon key={i} points={points.join(" ")} fill={typeof ink === "string" ? ink : ink(i)} />;
      })}
    </svg>
  );
}

export function Slab({ fill, seed, height = 170 }: { fill: string; seed: string; height?: number }) {
  return (
    <svg viewBox={`0 0 390 ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={path([...edge(seeded(seed), 390, 9, 13), [390, height + 2], [0, height + 2]])} fill={fill} />
    </svg>
  );
}

const LINEUP = ["Rattlesnake Ridge", "Spartan", "Divento"];
/** Three slabs of rock to guess from. */
export function Lineup({ options }: { options: { label: string; pick: () => void }[] }) {
  return (
    <ul className={`${styles.bands} ${styles.lineup}`}>
      {options.map(({ label, pick }, i) => {
        const m = mineralOf(LINEUP[i]);
        return (
          <li key={label} style={{ color: m.ink, "--i": i } as CSSProperties}>
            <Slab fill={m.fill} seed={label} />
            <button type="button" onClick={pick} aria-label={label}>
              <Press max={110} height={86}>{label}</Press>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
