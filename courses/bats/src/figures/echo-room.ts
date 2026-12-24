// The model behind the flight by echo (echo-flight.ts): a stone cellar hung
// with wires, a bat flying down it, the calls it makes and when and how
// loudly each surface answers. Meters, real seconds and decibels throughout;
// the figure slows time down only when it plays.

import { makeRng } from 'didactics/rng';
import { absorption, CALL_DB, SPEED } from './ultrasound';

/** The call's pitch in the model, kilohertz: near the end of a little brown bat's sweep, where most of its sound is. */
export const KHZ = 40;
/** Radius of a wire, meters: 1 mm thick, as in the lesson. */
export const WIRE = 0.0005;
/** How well stone scatters sound back, decibels beside a perfect mirror. */
const STONE = -12;
/** The faintest echo the picture shows, decibels. Set so that a 1 mm wire comes in at a little under 2 m, where little brown bats were seen to answer to one (Griffin 1958). */
export const FAINTEST = 56.5;
/** How long an echo's glow takes to fade to a third, seconds. A choice for the picture. */
export const FADE = 0.07;

/** The bat's speed, meters a second, and the hardest it can turn, meters a second squared. */
export const FLY = 4.5;
const TURN = 30;
/** Half its wingspan. */
export const WING = 0.11;

/** The cellar: half its width, the height where the vault springs, where the end wall stands. Ribs stand every 2.4 m. */
export const HALF = 1.5;
export const SPRING = 1.6;
export const END = 13;
export const BAY = 2.4;
/** Where a flight begins and ends, and the height it is flown at. */
export const FROM = 0.9;
export const TO = 11.7;
export const HIGH = 1.55;
/** The rows of wires: how far down the room each hangs, how far apart its wires are, and how wide its one gap is. */
export const ROWS = [3.6, 6, 8.4, 10.8] as const;
export const APART = 0.3;
export const GAP = 0.8;

/** How long after a call the echo is back from something `d` meters away, seconds: out and back. */
export const delay = (d: number): number => (2 * d) / SPEED;

/** What the call has lost, in decibels, when it has spread from 10 cm to `d` meters and come back, with `power` of 10 log d for the way back. */
const lost = (d: number, power: number) => 20 * Math.log10(d / 0.1) + 10 * power * Math.log10(d) + 2 * absorption(KHZ) * d;

/**
 * The strength of a thin hard wire's echo 1 m from it, in decibels beside the
 * sound that meets it: scattering by a cylinder far thinner than the wave,
 * 3π(ka)²/4 × √(2/πk).
 */
export function wireStrength(radius = WIRE, khz = KHZ): number {
  const k = (2 * Math.PI * khz * 1000) / SPEED;
  return 20 * Math.log10(((3 * Math.PI) / 4) * (k * radius) ** 2 * Math.sqrt(2 / (Math.PI * k)));
}

/** The level at the bat of a wire's echo, decibels. The echo spreads from the wire's whole length, so it falls 3 dB for each doubling on the way back, not 6. */
export const wireLevel = (d: number): number => CALL_DB + wireStrength() - lost(d, 1);

/** The level of the echo from a wall `d` meters away, decibels: sound off a broad surface goes on spreading as if from a bat behind it, 2d away. */
export const wallLevel = (d: number): number => CALL_DB + STONE - 20 * Math.log10((2 * d) / 0.1) - 2 * absorption(KHZ) * d;

/** The farthest a wire shows, meters. */
export function wireReach(): number {
  let [a, b] = [0.1, 20];
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (wireLevel(m) > FAINTEST) a = m; else b = m; }
  return a;
}

/** Where the gap in each row is, meters right of the middle: a new room for each `seed`, and never two gaps in line. */
export function hang(seed: number): number[] {
  const rng = makeRng(seed + 11);
  let last = 0;
  return ROWS.map(() => {
    let x = last;
    while (Math.abs(x - last) < 0.5 || Math.abs(x - last) > 0.95) x = (rng() * 2 - 1) * 0.72;
    return (last = x);
  });
}

/** The wires of a row whose gap is at `gap`. */
export const wiresOf = (gap: number): number[] => {
  const xs: number[] = [];
  for (const s of [-1, 1]) for (let x = GAP / 2; Math.abs(gap + s * x) < HALF - 0.06; x += APART) xs.push(gap + s * x);
  return xs.sort((a, b) => a - b);
};

export type Bat = 'as it is' | 'ears plugged' | 'mouth shut';
export interface Heard { at: number; x: number; z: number }

export interface Flight {
  readonly gaps: readonly number[];
  readonly bat: Bat;
  /** Seconds since it set out. */
  t: number;
  x: number;
  z: number;
  /** Sideways speed, meters a second. */
  vx: number;
  /** Where the reader wants it, sideways. */
  aim: number;
  /** Calls so far, the newest last, with where the bat was. */
  calls: Heard[];
  /** For each row, the wire it touched, or null; undefined where it has not got to yet. */
  touched: (number | null)[];
  /** When it touched each. */
  when: number[];
  track: [number, number][];
  /** Wires whose echo it has heard, as `row:x`. */
  known: Set<string>;
  over: boolean;
}

/** A bat about to set out, having called at `rate` a second as it came up to the start, its last call `ago` seconds old. */
export function setOut(seed: number, bat: Bat, rate: number, ago = 0.024): Flight {
  const calls: Heard[] = [];
  if (bat !== 'mouth shut') for (let i = 12; i >= 0; i--) { const at = -ago - i / rate; calls.push({ at, x: 0, z: FROM + FLY * at }); }
  return { gaps: hang(seed), bat, t: 0, x: 0, z: FROM, vx: 0, aim: 0, calls, touched: [], when: [], track: [[0, FROM]], known: new Set(), over: false };
}

/** Fly on by `dt` real seconds, calling `rate` times a second. */
export function flyOn(f: Flight, dt: number, rate: number): void {
  for (let left = dt; left > 1e-9 && !f.over; left -= 0.002) {
    const h = Math.min(0.002, left);
    f.t += h;
    // It turns as hard as it can toward its aim, and brakes in time to stop there.
    const off = f.aim - f.x;
    const want = Math.sign(off) * Math.min(3, Math.sqrt(1.6 * TURN * Math.abs(off)));
    f.vx += Math.max(-TURN * h, Math.min(TURN * h, want - f.vx));
    f.x = Math.max(-HALF + 0.35, Math.min(HALF - 0.35, f.x + f.vx * h));
    const was = f.z;
    f.z += FLY * h;
    if (f.z - f.track[f.track.length - 1][1] > 0.08) f.track.push([f.x, f.z]);
    ROWS.forEach((z, i) => {
      if (was >= z || f.z < z) return;
      const near = wiresOf(f.gaps[i]).reduce((a, w) => (Math.abs(w - f.x) < Math.abs(a - f.x) ? w : a));
      f.touched[i] = Math.abs(near - f.x) < WING ? near : null;
      f.when[i] = f.t;
    });
    const last = f.calls[f.calls.length - 1];
    if (f.bat !== 'mouth shut' && (!last || f.t - last.at >= 1 / rate)) f.calls.push({ at: f.t, x: f.x, z: f.z });
    if (f.z >= TO) f.over = true;
  }
  if (f.bat === 'as it is') {
    ROWS.forEach((z, i) => { if (z > f.z) for (const w of wiresOf(f.gaps[i])) if (glowOf(f, w, HIGH, z, wireLevel).lit > 0) f.known.add(`${i}:${w}`); });
  }
}

/** How many wires it has touched. */
export const touches = (f: Flight): number => f.touched.filter((w) => typeof w === 'number').length;

/** The brightness of an echo of `level`, 0 to 1, between the faintest shown and `top`. */
export const bright = (level: number, top = 92): number => Math.max(0, Math.min(1, (level - FAINTEST) / (top - FAINTEST)));

/** How brightly a point shows now: the last echo the bat has heard from it, fading, and how long ago that came. */
export function glowOf(f: Flight, x: number, y: number, z: number, law: (d: number) => number, top = 92): { lit: number; age: number } {
  if (f.bat !== 'as it is') return { lit: 0, age: Infinity };
  for (let i = f.calls.length - 1; i >= 0; i--) {
    const c = f.calls[i];
    const d = Math.hypot(x - c.x, y - HIGH, z - c.z);
    const age = f.t - c.at - delay(d);
    if (age >= 0) return { lit: bright(law(d), top) * Math.exp(-age / FADE), age };
    if (f.t - c.at > 0.5) break;
  }
  return { lit: 0, age: Infinity };
}
