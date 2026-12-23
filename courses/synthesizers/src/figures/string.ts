// Branch lesson O3, A string from a delay line: Karplus and Strong's string.
// The delay line holds one period of sound. At the pluck it is filled with
// noise; each trip round, every sample is averaged a little with the one
// before it and turned down a touch. The figure draws what is in the line
// after a chosen number of trips, with the sound's level over time below, and
// plays the same string computed here sample by sample (worklets.ts runs the
// same loop in the synth).
//
// For: working out how averaging, trip after trip, turns noise into a tone:
// the sharp wiggles go first, and the sound gets rounder and quieter together.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { sounder } from '../audio/tone';
import { COL, figure, slider } from './kit';
import { beamLine, group, LIT, LOOK, scope, TONE } from './look';
import { rule } from './parts';

const W = 400;
const H = 284;
const N = 120;
const TRIPS = 80;
const F0 = 196;
const LOSE = 0.996;
const X0 = 20;
const WIDE = 360;
const FOOT = 252;
const LEVEL = 58;
/** The averaging, printed as a box in the loop. */
const BOX = { x: 74, w: 254 };

/** A deterministic burst of noise, the same every time. */
function burst(n: number, seed = 7): Float32Array {
  let s = seed;
  return Float32Array.from({ length: n }, () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2147483648 - 1;
  });
}

/**
 * Run the string for `samples` samples with a line `period` long and a loop
 * filter of strength `b` (0 bright to about 0.65 dark). Returns everything it played.
 */
export function runString(period: number, b: number, samples: number, lose = LOSE): Float32Array {
  const line = burst(period);
  const out = new Float32Array(samples);
  let last = 0;
  for (let i = 0; i < samples; i++) {
    const k = i % period;
    const y = line[k];
    out[i] = y;
    last = (1 - b) * y + b * last;
    line[k] = last * lose;
  }
  return out;
}

const damp = (v: number) => 0.05 + 0.6 * v;

export const stringFigure = figure(['string-settled'], (ctx, t) => {
  const f = LOOK.frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let trips = 0;
  let timbre = 0.5;
  let sawLate = false;

  const sound = sounder(ctx, (ac, out) => {
    let src: AudioBufferSourceNode | null = null;
    const level = ac.createGain();
    level.gain.value = 0.5;
    level.connect(out);
    const make = () => {
      const period = Math.round(ac.sampleRate / F0);
      const len = Math.round(ac.sampleRate * 1.6);
      const data = runString(period, damp(timbre), len);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      buf.getChannelData(0).set(data);
      src?.stop();
      src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(level);
      src.start();
    };
    make();
    return { update: make, stop: () => src?.stop() };
  }, 'Pluck');

  const paint = () => {
    const b = damp(timbre);
    const all = runString(N, b, N * (TRIPS + 1));
    const now = all.subarray(trips * N, (trips + 1) * N);
    const peak = Math.max(0.05, ...Array.from(all.subarray(0, N), Math.abs));
    // Drawn at full height whatever its level: the strip below shows the level.
    const shown = Math.max(1e-6, ...Array.from(now, Math.abs));
    let d = '';
    now.forEach((v, i) => (d += `${i ? 'L' : 'M'}${(X0 + (i / (N - 1)) * WIDE).toFixed(1)},${(75 - (v / shown) * 38).toFixed(1)}`));
    // The level, trip by trip: the line's loudness, in a strip below.
    const step = WIDE / (TRIPS + 1);
    const bars = Array.from({ length: TRIPS + 1 }, (_, k) => {
      const seg = all.subarray(k * N, (k + 1) * N);
      const rms = Math.sqrt(seg.reduce((a, v) => a + v * v, 0) / N) / (peak * 0.6);
      const h = Math.min(LEVEL, rms * LEVEL);
      const on = k === trips;
      return svg('rect', { x: (X0 + k * step).toFixed(1), y: (FOOT - h).toFixed(1), width: (step - 0.8).toFixed(1), height: h.toFixed(1), fill: on ? COL.harmonic : TONE.soft, opacity: on ? 1 : k < trips ? 0.6 : 0.3 });
    });
    const at = X0 + (trips + 0.5) * step;
    redraw(g,
      group(X0, 14, WIDE, trips === 0 ? 'In the line at the pluck: noise' : `In the line after ${trips} trip${trips > 1 ? 's' : ''} round, at full height`, '#176f80'),
      scope(X0, 31, WIDE, 88, [beamLine(d, LIT.wave, 2)]),
      // The way round: out of the line, through the averaging, and back in.
      svg('path', { d: `M${X0 + WIDE + 3},75h9v65h-58`, fill: 'none', stroke: TONE.ink, 'stroke-width': 1.4 }),
      svg('path', { d: `M${BOX.x},140H7V75h7m-4.5,-4.5l4.5,4.5l-4.5,4.5`, fill: 'none', stroke: TONE.ink, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }),
      svg('path', { d: `M${BOX.x + BOX.w + 5},135.5l-4.5,4.5l4.5,4.5`, fill: 'none', stroke: TONE.ink, 'stroke-width': 1.4 }),
      svg('rect', { x: BOX.x, y: 128, width: BOX.w, height: 24, fill: '#ffffff', 'fill-opacity': 0.5, stroke: TONE.ink, 'stroke-width': 1.4 }),
      LOOK.ink(BOX.x + BOX.w / 2, 144.5, 'average each with the one before', { anchor: 'middle' }),
      group(X0, 174, WIDE, 'Level, trip by trip'),
      ...bars,
      rule(X0, FOOT, X0 + WIDE, FOOT),
      LOOK.ink(at + (trips > 60 ? -6 : 6), 202, trips === 0 ? 'the pluck' : `trip ${trips}`, { anchor: trips > 60 ? 'end' : 'start', color: '#a8480c' }),
      rule(at, 192, at, FOOT, COL.harmonic, 1.3),
      LOOK.soft(X0, FOOT + 17, '0'),
      LOOK.soft(X0 + WIDE, FOOT + 17, `${TRIPS} trips: ${Math.round((TRIPS / F0) * 1000)} ms at ${F0} Hz`, { anchor: 'end' }),
    );
    f.readout.textContent = trips === 0
      ? 'A burst of noise, one period long. Every trip round, each sample is averaged a little with its neighbor.'
      : trips < 10
        ? 'The sharpest wiggles go first: averaging smooths the high harmonics away fastest.'
        : 'What is left repeats every trip, so it is a tone at the line’s pitch, getting rounder and quieter.';
    sound.update();
    if (trips >= 40) sawLate = true;
    if (sawLate) t.done();
  };
  const st = slider('Trips round', 0, TRIPS, 1, trips, (v) => String(v), (v) => { trips = v; paint(); }, 'wave');
  const sd = slider('Timbre', 0, 10, 1, 5, (v) => `${v * 10}%`, (v) => { timbre = v / 10; paint(); }, 'harmonic');
  f.controls.append(st.node, sd.node, sound.button);
  paint();
  return f.node;
});
