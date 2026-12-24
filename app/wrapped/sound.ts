"use client";
import { useEffect, useSyncExternalStore } from "react";
import { cartSamples, strikeSamples } from "../../lib/wrappedSound";

/**
 * One player for all of Wrapped. It outlives page changes, so the tap on "Dig in" can start
 * the sound for the story it opens. Browsers allow no sound before a tap.
 */
const KEY = "wrapped-muted";
/**
 * The file runs a little past both ends of the loop with the loop's own audio, so the
 * padding an MP3 decoder adds can't open a gap.
 */
const BEAT = { src: "/wrapped/audio/beat.mp3", start: 0.25, end: 48.25 };
/** The beat opens up as he goes from his year to his site to all of Bedrock. */
export type Depth = 0 | 1 | 2;
const MIX = [{ gain: 0.3, cutoff: 1400 }, { gain: 0.4, cutoff: 4200 }, { gain: 0.52, cutoff: 18000 }] as const;
const SOUNDS = { strike: { samples: strikeSamples, gain: 0.42 }, cart: { samples: cartSamples, gain: 0.5 } };

interface Player {
  ctx: AudioContext;
  out: AudioNode;
  tone: BiquadFilterNode;
  level: GainNode;
  buffers: Partial<Record<keyof typeof SOUNDS, AudioBuffer>>;
}
let player: Player | undefined;
let depth: Depth = 0;
let stories = 0;
let muted: boolean | undefined;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((tell) => tell());
const isMuted = () => {
  if (muted === undefined) try { muted = localStorage.getItem(KEY) === "1"; } catch { muted = false; }
  return muted;
};
const audible = () => !isMuted() && player?.ctx.state === "running";

function build(): Player {
  const ctx = new AudioContext();
  // On iPhone, play along with his own music and obey the silent switch.
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "ambient";
  const out = ctx.createDynamicsCompressor();
  out.connect(ctx.destination);
  const tone = ctx.createBiquadFilter();
  const level = ctx.createGain();
  tone.type = "lowpass";
  level.gain.value = 0;
  tone.connect(level).connect(out);
  ctx.onstatechange = changed;
  fetch(BEAT.src)
    .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(res.status)))
    .then((bytes) => ctx.decodeAudioData(bytes))
    .then((buffer) => {
      const beat = ctx.createBufferSource();
      Object.assign(beat, { buffer, loop: true, loopStart: BEAT.start, loopEnd: BEAT.end });
      beat.connect(tone);
      beat.start(0, BEAT.start);
      mix();
    })
    .catch(() => {}); // The story works without its beat.
  return { ctx, out, tone, level, buffers: {} };
}

function mix() {
  if (!player) return;
  const { ctx, tone, level } = player;
  const { gain, cutoff } = MIX[depth];
  tone.frequency.setTargetAtTime(cutoff, ctx.currentTime, 0.6);
  level.gain.setTargetAtTime(stories ? gain : 0, ctx.currentTime, stories ? 0.6 : 0.15);
}

/** Call from a tap or key press. Does nothing while muted. */
export function wake() {
  if (isMuted() || typeof AudioContext === "undefined") return;
  player ??= build();
  if (player.ctx.state !== "running") player.ctx.resume().catch(() => {});
}

function play(name: keyof typeof SOUNDS, delay: number) {
  if (!player || !audible()) return;
  const { ctx, out, buffers } = player;
  let buffer = buffers[name];
  if (!buffer) {
    const samples = SOUNDS[name].samples(ctx.sampleRate);
    buffer = buffers[name] = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    buffer.getChannelData(0).set(samples);
  }
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  gain.gain.value = SOUNDS[name].gain;
  source.buffer = buffer;
  source.connect(gain).connect(out);
  source.start(ctx.currentTime + delay);
  return () => {
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
    source.stop(ctx.currentTime + 0.3);
  };
}

/** Plays once when the piece it belongs to appears, and stops if that goes away first. */
export function useSound(name: keyof typeof SOUNDS | false, delay = 0) {
  useEffect(() => {
    if (!name || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return play(name, delay);
  }, [name, delay]);
}

/** Runs the beat while a story is open. */
export function useBeat(at: Depth) {
  useEffect(() => {
    depth = at;
    mix();
  }, [at]);
  useEffect(() => {
    stories++;
    mix();
    const tap = (e: Event) => { if (!(e.target as Element).closest?.("[data-sound]")) wake(); };
    const hide = () => {
      if (document.hidden) player?.ctx.suspend().catch(() => {});
      else if (player) wake();
    };
    document.addEventListener("pointerup", tap);
    document.addEventListener("keydown", tap);
    document.addEventListener("visibilitychange", hide);
    return () => {
      stories--;
      mix();
      document.removeEventListener("pointerup", tap);
      document.removeEventListener("keydown", tap);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
}

/** Whether he can hear it now, and the switch. Before the first tap it reads as off. */
export function useAudible(): [boolean, () => void] {
  const on = useSyncExternalStore((tell) => { listeners.add(tell); return () => listeners.delete(tell); }, audible, () => false);
  return [on, () => {
    muted = on;
    try { localStorage.setItem(KEY, muted ? "1" : "0"); } catch {}
    if (on) player?.ctx.suspend().catch(() => {});
    else wake();
    changed();
  }];
}
