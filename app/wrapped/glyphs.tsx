import type { PaxTypeKey } from "../../lib/wrapped";

/** One cut-stone pictogram per PAX type, in a 100-unit box. Straight cuts, one colour. */
const GLYPHS: Record<PaxTypeKey, string> = {
  // Three courses of block, widest at the bottom.
  foundation: "M34 14h32v20H34zM18 40h30v20H18zM54 40h28v20H54zM4 66h28v22H4zM38 66h24v22H38zM68 66h28v22H68z",
  // Two arms locked around each other.
  headlock: "M8 12h56v18H26v26H8zM36 40h18v30h20V40h18v48H36zM72 12h20v20H72zM8 64h20v24H8z",
  voice: "M6 38h20L62 12v76L26 62H6zM14 68h14l6 22H20zM72 32l10-8v52l-10-8zM88 14l8-6v84l-8-6z",
  metronome: "M34 8h32l22 84H12zM46 22L32 72h11l12-44 9 44h6L58 22z",
  roadrunner: "M34 8h12l-8 84H8zM54 8h12l26 84H62zM47 10h6l1 18h-8zM45 40h10l2 20H43zM42 72h16l2 20H40z",
  flag: "M14 6h12v58h10v18L20 96 4 82V64h10zM30 8h62L76 29l16 21H30z",
  rover: "M50 4l14 32 32 14-32 14-14 32-14-32L4 50l32-14zM50 38L38 50l12 12 12-12z",
  comeback: "M36 6v18h30l26 26-26 26H20V60h38l12-10-12-10H36v18L6 32z",
  traveler: "M44 4h12v10h26l14 12-14 12H56v8h12v24H56v24H44V70H18L4 58l14-12h26v-8H28V14h16z",
  quickstart: "M58 2L14 56h28l-10 42 54-58H56z",
  freshcut: "M6 40L64 8l30 16-58 32zM6 48l28 16v30L6 78zM42 64l52-28v30L42 94z",
  weekender: "M44 4h12v18H44zM10 20l10-8 12 14-10 8zM80 12l10 8-12 14-10-8zM28 40h44l14 24H14zM4 70h92v10H4zM18 86h64v10H18z",
  steady: "M2 32h96v36H2zM30 41v18h40V41zM43 44h14v12H43z",
  friend: "M34 10l26 15v10L46 43v24l-12 7L8 59V25zM68 28l26 15v34L68 92 42 77v-6l14-8V37z",
  firstlayer: "M4 66l22-7 20 6 26-7 24 5v29H4zM8 40h20v7H8zM40 40h20v7H40zM72 40h20v7H72zM8 18h20v7H8zM40 18h20v7H40zM72 18h20v7H72z",
};
export function Glyph({ type }: { type: PaxTypeKey }) {
  return <path d={GLYPHS[type]} fillRule="evenodd" />;
}
