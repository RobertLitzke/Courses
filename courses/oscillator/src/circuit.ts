// The circuits of the course, as numbers: a 555 timer in its astable circuit,
// the RC low-pass after it, and a second, slow 555 that drives the first one's
// control pin. The figures draw these and play them: what the scope shows is
// what the speaker plays.
//
// The 555 is the plain bipolar NE555, a little idealised: its output tops out
// OUT_DROP under the supply, its discharge transistor is a perfect switch and its comparators switch at exactly the
// pin 5 voltage and half of it. Real parts differ by a few per cent, which the
// lessons say where it matters.

/** The battery: 9 V throughout the course. */
export const VCC = 9;

/** How far below the supply pin 3 tops out on a bipolar NE555 (V). */
export const OUT_DROP = 1.7;

/** The least R1 can be: with less, the discharge transistor all but shorts the battery when it switches on (Ω). */
export const R1_MIN = 1e3;

/** Pin 5's own resistance: the inside divider, 5 kΩ above and 10 kΩ below it, seen from outside (Ω). */
export const PIN5_R = (5e3 * 10e3) / 15e3;

export interface Astable {
  /** From the supply to pin 7 (Ω). */
  r1: number;
  /** From pin 7 to the capacitor (Ω). */
  r2: number;
  /** The timing capacitor (F). */
  c: number;
  /** Pin 5's voltage; left alone it sits at two thirds of the supply. */
  cv?: number;
  vcc?: number;
}

/** The two levels the comparators watch: the capacitor fills up to `hi` and drains down to `lo`. */
export function levels(a: Astable): { hi: number; lo: number } {
  const vcc = a.vcc ?? VCC;
  const hi = a.cv ?? (2 / 3) * vcc;
  return { hi, lo: hi / 2 };
}

export interface Timing {
  /** Seconds spent filling (output high). */
  fill: number;
  /** Seconds spent draining (output low). */
  drain: number;
  period: number;
  freq: number;
  /** The share of each cycle the output is high, 0 to 1. */
  width: number;
}

/**
 * How long each half of the cycle lasts. The capacitor fills through R1 + R2
 * towards the supply, from lo to hi, and drains through R2 towards 0 V, from
 * hi to lo; each half is a piece of the RC curve. With pin 5 left alone both
 * logarithms are ln 2, so f = 1 / (0.693 (R1 + 2 R2) C) = 1.44 / ((R1 + 2 R2) C).
 */
export function timing(a: Astable): Timing {
  const vcc = a.vcc ?? VCC;
  const { hi, lo } = levels(a);
  if (hi >= vcc) return { fill: Infinity, drain: 0, period: Infinity, freq: 0, width: 1 };
  const fill = (a.r1 + a.r2) * a.c * Math.log((vcc - lo) / (vcc - hi));
  const drain = a.r2 * a.c * Math.log(hi / lo);
  const period = fill + drain;
  return { fill, drain, period, freq: 1 / period, width: fill / period };
}

/** The textbook formula, for pin 5 left alone. */
export const freqFormula = (r1: number, r2: number, c: number) => 1.44 / ((r1 + 2 * r2) * c);

/** The capacitor's voltage `t` seconds into a cycle (starting as it begins to fill). */
export function capAt(a: Astable, t: number): number {
  const vcc = a.vcc ?? VCC;
  const { hi, lo } = levels(a);
  const tm = timing(a);
  const s = ((t % tm.period) + tm.period) % tm.period;
  if (s < tm.fill) return vcc - (vcc - lo) * Math.exp(-s / ((a.r1 + a.r2) * a.c));
  return hi * Math.exp(-(s - tm.fill) / (a.r2 * a.c));
}

/** The output, pin 3: high (OUT_DROP under the supply) while the capacitor fills, low while it drains. */
export function outAt(a: Astable, t: number): number {
  const tm = timing(a);
  const s = ((t % tm.period) + tm.period) % tm.period;
  return s < tm.fill ? (a.vcc ?? VCC) - OUT_DROP : 0;
}

export type Tap = 'out' | 'cap';

/** One cycle of a tap, `n` samples from the start of filling. */
export function cycle(a: Astable, tap: Tap, n = 2048): Float64Array {
  const tm = timing(a);
  const at = tap === 'out' ? outAt : capAt;
  const v = new Float64Array(n);
  for (let i = 0; i < n; i++) v[i] = at(a, ((i + 0.5) / n) * tm.period);
  return v;
}

/** A wave's harmonics as complex numbers: [re, im] of harmonic k at index k (k = 0 is the steady part). */
export type Spectrum = [number, number][];

/** The first `count` harmonics of one cycle sampled evenly (a plain Fourier sum). */
export function spectrum(one: ArrayLike<number>, count: number): Spectrum {
  const n = one.length;
  const out: Spectrum = [];
  for (let k = 0; k <= count; k++) {
    let re = 0;
    let im = 0;
    for (let i = 0; i < n; i++) {
      const ph = (2 * Math.PI * k * i) / n;
      re += one[i] * Math.cos(ph);
      im -= one[i] * Math.sin(ph);
    }
    const s = k === 0 ? 1 / n : 2 / n;
    out.push([re * s, im * s]);
  }
  return out;
}

/** How big each harmonic is (its amplitude in volts), from 1 to the end; index 0 is harmonic 1. */
export const sizes = (s: Spectrum) => s.slice(1).map(([re, im]) => Math.hypot(re, im));

/** How much of a sine at `f` a chain of `stages` RC low-passes with corner `fc` lets through, 0 to 1. */
export function lowpassGain(f: number, fc: number, stages = 1): number {
  return Math.pow(1 / Math.sqrt(1 + (f / fc) ** 2), stages);
}

/** The RC corner frequency, f = 1 / (2π R C). */
export const corner = (r: number, c: number) => 1 / (2 * Math.PI * r * c);

/**
 * A spectrum after `stages` RC low-passes with corner `fc`, each buffered from
 * the next: every harmonic is shrunk and delayed as one RC stage does to a sine
 * of its frequency, once per stage. `freq` is the wave's own pitch.
 */
export function filtered(s: Spectrum, freq: number, fc: number, stages: number): Spectrum {
  return s.map(([re, im], k) => {
    if (k === 0) return [re, im];
    // H = 1 / (1 + j f/fc), to the power of the stages.
    const x = (k * freq) / fc;
    const mag = lowpassGain(k * freq, fc, stages);
    const ph = -stages * Math.atan(x);
    const r = Math.hypot(re, im) * mag;
    const a = Math.atan2(im, re) + ph;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
}

/** One cycle rebuilt from a spectrum, `n` samples, steady part included. */
export function rebuild(s: Spectrum, n: number): Float64Array {
  const v = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let x = s[0][0];
    for (let k = 1; k < s.length; k++) {
      const ph = (2 * Math.PI * k * (i + 0.5)) / n;
      x += s[k][0] * Math.cos(ph) - s[k][1] * Math.sin(ph);
    }
    v[i] = x;
  }
  return v;
}

/** How many harmonics fit under half the sample rate (the most a speaker signal at that rate can carry). */
export const audible = (freq: number, rate: number) => Math.max(1, Math.min(600, Math.floor((rate / 2 - 1) / freq)));

/**
 * About `seconds` of a steady tone made from one cycle's spectrum (harmonics
 * above half the sample rate left out, so it does not alias), with the steady
 * part removed as the coupling capacitor in front of the speaker removes it.
 * The length is a whole number of cycles, so the buffer loops without a click.
 */
export function tone(s: Spectrum, freq: number, rate: number, seconds = 1): Float32Array {
  const keep = Math.min(s.length - 1, audible(freq, rate));
  const table = rebuild([[0, 0], ...s.slice(1, keep + 1)], 4096);
  const cycles = Math.max(1, Math.round(freq * seconds));
  const len = Math.round((cycles * rate) / freq);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const p = ((i * cycles) / len) * 4096;
    const j = Math.floor(p);
    const f = p - j;
    out[i] = table[j % 4096] * (1 - f) + table[(j + 1) % 4096] * f;
  }
  return out;
}

/** Pin 5's voltage when it is pulled towards `source` through `r` (Ω) against its own divider. */
export function pin5(source: number, r: number, vcc = VCC): number {
  const own = (2 / 3) * vcc;
  return (own / PIN5_R + source / r) / (1 / PIN5_R + 1 / r);
}

export interface Siren {
  /** The audio 555. */
  fast: Astable;
  /** The slow 555 that turns its knob. */
  slow: Astable;
  /** Which of the slow 555's waves goes to pin 5: its output (two tones) or its capacitor, buffered (a smooth sweep). */
  from: Tap;
  /** The resistor between them (Ω): smaller pulls pin 5 harder, a deeper sweep. */
  rm: number;
}

/** Pin 5 of the fast 555 `t` seconds into the slow one's cycle. */
export function sirenCv(s: Siren, t: number): number {
  const v = s.from === 'out' ? outAt(s.slow, t) : capAt(s.slow, t);
  return pin5(v, s.rm, s.fast.vcc);
}

/** The fast 555's pitch `t` seconds into the slow one's cycle (Hz). */
export const sirenPitch = (s: Siren, t: number) => timing({ ...s.fast, cv: sirenCv(s, t) }).freq;

/**
 * The siren played: the fast 555 stepped through time with its thresholds
 * following pin 5, over a whole number of the slow 555's cycles (at least
 * `seconds`). It runs eight times faster than `rate` and averages each eight
 * steps, which keeps the sharp edges from aliasing much. Steady part removed.
 */
export function sirenSound(s: Siren, rate: number, seconds = 2): Float32Array {
  const over = 8;
  const slowT = timing(s.slow).period;
  const cycles = Math.max(1, Math.round(seconds / slowT));
  const len = Math.round(cycles * slowT * rate);
  const dt = 1 / (rate * over);
  const vcc = s.fast.vcc ?? VCC;
  const tauFill = (s.fast.r1 + s.fast.r2) * s.fast.c;
  const tauDrain = s.fast.r2 * s.fast.c;
  const out = new Float32Array(len);
  let v = vcc / 3;
  let filling = true;
  let sum = 0;
  for (let i = 0; i < len; i++) {
    let acc = 0;
    for (let k = 0; k < over; k++) {
      const t = (i * over + k) * dt;
      const hi = sirenCv(s, t);
      const lo = hi / 2;
      if (filling) {
        v = vcc + (v - vcc) * Math.exp(-dt / tauFill);
        if (v >= hi) filling = false;
      } else {
        v = v * Math.exp(-dt / tauDrain);
        if (v <= lo) filling = true;
      }
      acc += filling ? vcc - OUT_DROP : 0;
    }
    out[i] = acc / over;
    sum += out[i];
  }
  const mean = sum / len;
  for (let i = 0; i < len; i++) out[i] -= mean;
  return out;
}

/** Cents between two frequencies: 100 to a semitone, 1200 to an octave. */
export const cents = (f: number, ref: number) => 1200 * Math.log2(f / ref);

/** A frequency to two or three figures: 440 Hz, 1.3 kHz. */
export function hz(f: number): string {
  if (!isFinite(f) || f <= 0) return 'no note';
  if (f >= 1000) return `${(f / 1000).toFixed(f >= 10000 ? 0 : 1)} kHz`;
  if (f >= 100) return `${Math.round(f)} Hz`;
  return `${f.toFixed(f >= 10 ? 0 : 1)} Hz`;
}

/** A resistance: 470 Ω, 10 kΩ, 1.2 MΩ. */
export function ohms(r: number): string {
  if (r >= 1e6) return `${trim(r / 1e6)} MΩ`;
  if (r >= 1e3) return `${trim(r / 1e3)} kΩ`;
  return `${Math.round(r)} Ω`;
}

/** A capacitance: 47 nF, 1 µF. */
export function farads(c: number): string {
  if (c >= 1e-6) return `${trim(c * 1e6)} µF`;
  if (c >= 1e-9) return `${trim(c * 1e9)} nF`;
  return `${trim(c * 1e12)} pF`;
}

function trim(x: number): string {
  return x >= 100 ? String(Math.round(x)) : x >= 10 ? x.toFixed(1).replace(/\.0$/, '') : x.toFixed(2).replace(/\.?0+$/, '');
}

const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

/** The nearest note to a frequency (A 440 tuning), with octave number, and how many cents off it is. */
export function nearestNote(f: number): { name: string; cents: number; freq: number } {
  const m = 69 + 12 * Math.log2(f / 440);
  const k = Math.round(m);
  const freq = 440 * 2 ** ((k - 69) / 12);
  return { name: `${NAMES[((k % 12) + 12) % 12]}${Math.floor(k / 12) - 1}`, cents: Math.round(100 * (m - k)), freq };
}

/**
 * About `seconds` of a tap played, for the speaker: band-limited from the
 * exact cycle for a note (so the pitch is exact and the edges don't alias),
 * or sampled straight for slow ticks, whose clicks need every harmonic.
 */
export function render(a: Astable, tap: Tap, rate: number, seconds = 1): Float32Array {
  const tm = timing(a);
  if (tm.freq >= 60) return tone(spectrum(cycle(a, tap, 4096), audible(tm.freq, rate)), tm.freq, rate, seconds);
  const at = tap === 'out' ? outAt : capAt;
  const len = Math.round(Math.max(1, Math.round(seconds / tm.period)) * tm.period * rate);
  const out = new Float32Array(len);
  let sum = 0;
  for (let i = 0; i < len; i++) {
    let acc = 0;
    for (let k = 0; k < 4; k++) acc += at(a, (i + k / 4) / rate);
    out[i] = acc / 4;
    sum += out[i];
  }
  for (let i = 0; i < len; i++) out[i] -= sum / len;
  return out;
}
