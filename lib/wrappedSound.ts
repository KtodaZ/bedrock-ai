/**
 * The mine's sounds, computed instead of recorded, so there is nothing to license or
 * download. Each returns mono samples between -1 and 1.
 */
const noise = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
};
const scaled = (out: Float32Array, peak: number) => {
  const top = out.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
  return out.map((v) => (v / top) * peak);
};

/** Steel on rock: a short ring over a dull knock, then chips falling. */
export function strikeSamples(rate: number) {
  const out = new Float32Array(Math.round(rate * 1.1));
  const hiss = noise(7);
  // Uneven partials are what make it a pick and not a bell.
  const ring = [[1870, 0.5, 11], [2960, 0.9, 14], [4410, 0.6, 20], [6230, 0.35, 28]];
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    for (const [hz, level, decay] of ring) out[i] += level * Math.sin(6.2832 * hz * t) * Math.exp(-decay * t);
    out[i] += 1.5 * hiss() * Math.exp(-170 * t);
    out[i] += 1.7 * Math.sin(6.2832 * (62 * t + 2.2 * (1 - Math.exp(-28 * t)))) * Math.exp(-17 * t);
  }
  const place = noise(23);
  for (let chip = 0; chip < 26; chip++) {
    const late = Math.abs(place());
    const from = Math.round(rate * (0.05 + 0.8 * late * late));
    const level = 0.5 * (1 - late) * (0.4 + 0.6 * Math.abs(place()));
    const soft = 0.12 + 0.3 * Math.abs(place());
    let low = 0;
    for (let i = 0; i < rate * 0.05 && from + i < out.length; i++) {
      low += soft * (hiss() - low);
      out[from + i] += level * low * 2 * Math.exp((-110 * i) / rate);
    }
  }
  return scaled(out, 0.9);
}

/** A loaded cart rolling in: low rumble, with the wheels knocking over the rail joints. */
export function cartSamples(rate: number) {
  const seconds = 2.4;
  const out = new Float32Array(Math.round(rate * seconds));
  const hiss = noise(41);
  let low = 0, lower = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    low += (420 / rate) * 6.2832 * (hiss() - low);
    lower += (160 / rate) * 6.2832 * (low - lower);
    const swell = Math.min(1, t / 0.5) * Math.min(1, (seconds - t) / 1.1);
    out[i] = (lower * 5 + low * 0.9) * swell * (0.8 + 0.2 * Math.sin(6.2832 * 7 * t));
  }
  // Two axles per joint, slowing as it stops.
  for (let joint = 0, at = 0.2; joint < 5; joint++, at += 0.3 + joint * 0.05)
    for (const axle of [0, 0.09])
      for (let i = 0, from = Math.round((at + axle) * rate); i < rate * 0.12 && from + i < out.length; i++) {
        const t = i / rate;
        out[from + i] += 0.5 * (Math.sin(6.2832 * 190 * t) + 0.45 * Math.sin(6.2832 * 910 * t) * Math.exp(-40 * t)) * Math.exp(-38 * t);
      }
  return scaled(out, 0.8);
}
