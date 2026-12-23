// Lesson 3, Why so high?: the two shapes of call, sweeps and steady tones, on
// a sonogram with slowed sound (the other figures of the lesson are in
// ultrasound.ts).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, pills, toggles } from './kit';
import { chirp, DEEP, LOOK, scales } from './look';
import { playButton, type Call } from './sound';

const W = 400;

// ---- Sweeps and steady tones: a sonogram -------------------------------------------------------------

export interface BatCall {
  name: string;
  kind: 'FM' | 'CF';
  /** How long each call lasts and how often one starts, in seconds. */
  length: number;
  every: number;
  /** The calls in a fifth of a second, real time. */
  calls: Call[];
}

/** A steady tone with a short rise at the start and a sweep down at the end, as a horseshoe bat calls. */
const cf = (at: number): Call[] => [
  { at, dur: 0.002, from: 76000, to: 83000 },
  { at: at + 0.002, dur: 0.045, from: 83000, to: 83000 },
  { at: at + 0.047, dur: 0.003, from: 83000, to: 68000 },
];

/** Search calls, from published ranges: start, end and length are typical, not one bat's. */
export const CALLS: BatCall[] = [
  { name: 'Big brown bat', kind: 'FM', length: 0.008, every: 0.12, calls: [0.01, 0.13].map((at) => ({ at, dur: 0.008, from: 55000, to: 25000 })) },
  { name: 'Yuma myotis', kind: 'FM', length: 0.004, every: 0.08, calls: [0.01, 0.09, 0.17].map((at) => ({ at, dur: 0.004, from: 90000, to: 48000 })) },
  { name: 'Greater horseshoe bat', kind: 'CF', length: 0.05, every: 0.08, calls: [0.01, 0.09, 0.17].flatMap(cf) },
];

/** The share of the time a bat is calling: low for sweeps, high for steady tones. */
export const dutyCycle = (b: BatCall): number => b.length / b.every;

/** How many bright glints a moth beating its wings `hz` times a second puts in an echo `dur` seconds long (one a beat, as the wings face the bat). */
export const glints = (dur: number, hz = 40): number => Math.floor(dur * hz);

/** Wingbeats a second of the moth in the sonogram. */
const BEAT = 40;
/** When its wings face the bat, in milliseconds, over the fifth of a second shown. */
const FLASHES = Array.from({ length: BEAT / 5 }, (_, i) => ((i + 0.5) * 1000) / BEAT);
/** The echo of a moth 1 m away, in seconds after the call. */
const DELAY = 0.006;

/** Each echo in the fifth of a second shown: when it starts and ends, in milliseconds. */
export function echoSpans(b: BatCall): [number, number][] {
  const out: [number, number][] = [];
  for (const c of b.calls) {
    const at = (c.at + DELAY) * 1000;
    const last = out[out.length - 1];
    if (last && Math.abs(last[1] - at) < 1e-6) last[1] = at + c.dur * 1000;
    else out.push([at, at + c.dur * 1000]);
  }
  return out.map(([s, e]) => [s, Math.min(200, e)]);
}

/** Which flashes of the wings an echo is there to catch. */
export const flashesCaught = (b: BatCall): number[] => FLASHES.filter((ms) => echoSpans(b).some(([s, e]) => ms >= s && ms <= e));

// What the reader should be able to work out: a long steady call is out there
// when the moth's wings flash, again and again, so its echo carries the
// wingbeat; a short sweep is over between flashes and mostly misses them.
export const callsFigure = figure(['compare'], (_ctx, t) => {
  const [top, tall, lane, floor] = [52, 118, 211, 284];
  const f = LOOK.frame(W, 326, 4);
  const g = svg('g');
  f.svg.append(g);
  let which = 0;
  let echo = false;
  const seen = { FM: false, CF: false };
  const ax = scales({
    x: 40, y: top, w: 340, h: tall, xmax: 200, ymax: 120, drop: floor - top - tall,
    xticks: [0, 50, 100, 150, 200], yticks: [0, 20, 40, 60, 80, 100, 120], xname: 'time, ms', yname: 'kHz',
  });
  // A moth end on: wings spread to face the bat, or edge on to it.
  const moth = (x: number, facing: boolean, on: boolean) => svg('g', { transform: `translate(${x} ${lane})`, opacity: on ? 1 : facing ? 0.6 : 0.4 },
    svg('path', { d: facing ? 'M0,1 C-3,-9 -12,-9 -11,-3 C-10,1 -5,3 0,2 C5,3 10,1 11,-3 C12,-9 3,-9 0,1 Z' : 'M0,1 C-2,-1 -8,-1 -10,0.4 C-6,2 -3,2 0,1.6 C3,2 6,2 10,0.4 C8,-1 2,-1 0,1 Z', fill: COL.moth }),
    svg('ellipse', { cx: 0, cy: 1, rx: 1.7, ry: 3.8, fill: COL.bat }));

  const paint = () => {
    const b = CALLS[which];
    const hits = echo ? flashesCaught(b) : [];
    const parts: SVGElement[] = [
      svg('rect', { x: 40, y: ax.Y(20), width: 340, height: ax.Y(0) - ax.Y(20), fill: COL.bat, opacity: 0.07 }),
      ...ax.parts,
      LOOK.ink(40, 21, b.name, { as: 'title' }),
      LOOK.soft(386, 21, `calling ${Math.round(dutyCycle(b) * 100)}% of the time`, { anchor: 'end' }),
      LOOK.soft(45, ax.Y(20) + 14, 'people hear up to here'),
    ];
    if (echo) {
      parts.push(LOOK.soft(45, lane - 15, 'the moth’s wings, 40 beats a second'));
      for (const ms of FLASHES) {
        const on = hits.includes(ms);
        parts.push(svg('rect', { x: ax.X(ms) - 3, y: lane + 31, width: 6, height: floor - lane - 31, fill: COL.moth, opacity: on ? 0.42 : 0.16 }), moth(ax.X(ms), true, on));
      }
      for (let i = 1; i < FLASHES.length; i++) parts.push(moth(ax.X((FLASHES[i - 1] + FLASHES[i]) / 2), false, false));
      for (const [s, e] of echoSpans(b)) {
        const pts: [number, number][] = [[ax.X(s), floor]];
        for (let ms = s; ms <= e; ms += 0.25) {
          const near = Math.min(...FLASHES.map((q) => Math.abs(q - ms)));
          pts.push([ax.X(ms), floor - 9 - 27 * Math.exp(-((near / 0.75) ** 2))]);
        }
        pts.push([ax.X(e), floor]);
        parts.push(svg('path', { d: `M${pts.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' L')} Z`, fill: COL.echo, 'fill-opacity': 0.55, stroke: COL.echo, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }));
      }
      parts.push(LOOK.soft(380, lane + 24, 'loudness of its echo', { anchor: 'end' }));
    } else parts.push(LOOK.soft(210, 232, 'Tap Moth echo to put a moth a meter ahead', { anchor: 'middle' }));
    // Echoes first, the calls over them, each through every part of its sweep.
    const strokes = (late: number, down: number) => echoSpans(b).map(([s, e]) => {
      const from = (s / 1000 - DELAY + late) * 1000;
      const cs = b.calls.filter((c) => c.at * 1000 >= s - DELAY * 1000 - 0.01 && c.at * 1000 < e - DELAY * 1000);
      return [[from, cs[0].from], ...cs.map((c) => [(c.at + c.dur + late) * 1000, c.to])].filter(([ms]) => ms <= 200.1).map(([ms, hz]) => [ax.X(ms), ax.Y(hz / 1000) + down] as const);
    });
    if (echo) parts.push(...strokes(DELAY, b.kind === 'CF' ? 7 : 0).map((q) => chirp(q, COL.echo, 2.2)));
    parts.push(...strokes(0, 0).map((q) => chirp(q, COL.call, 3.4)));
    const first = b.calls[0];
    parts.push(LOOK.ink(ax.X(first.at * 1000) + (b.kind === 'CF' ? 14 : echo ? 26 : 14), ax.Y(first.from / 1000) + (b.kind === 'CF' ? -18 : 6), 'call', { color: DEEP.call }));
    if (echo) parts.push(LOOK.ink(ax.X(first.at * 1000) + (b.kind === 'CF' ? 22 : 30), ax.Y(first.to / 1000) + (b.kind === 'CF' ? 25 : 2), 'echo', { color: DEEP.echo }));
    redraw(g, ...parts);

    const callMs = b.length * 1000;
    const shape = b.kind === 'FM'
      ? `Each call sweeps from ${first.from / 1000} down to ${b.calls[0].to / 1000} kHz in ${callMs}\u00a0ms, then the bat is silent.`
      : `Each call holds 83 kHz for most of ${callMs} ms, with little silence between.`;
    const met = `The moth’s wings face the bat eight times here, and the echoes catch ${['none', 'one', 'two', 'three', 'four', 'five'][hits.length]}.`;
    if (echo) seen[b.kind] = true;
    const next = !echo ? '' : !seen.CF ? ' Now try the horseshoe bat.' : !seen.FM ? ' Now try a bat that sweeps.' : b.kind === 'CF' ? ' Evenly spaced, they give the wingbeat.' : ' Too few to show a wingbeat.';
    f.readout.textContent = echo ? `${shape} ${met}${next}` : shape;
    if (seen.FM && seen.CF) t.done();
  };
  const bats = pills('Bat', { options: ['Big brown', 'Yuma', 'Horseshoe'], value: 0, color: COL.call, onInput: (i) => { which = i; paint(); } });
  const tg = toggles(['Moth echo'], [false], (on) => { echo = on[0]; paint(); });
  const play = playButton('Play slowed ten times', () => CALLS[which].calls);
  const row = document.createElement('div');
  row.className = 'chips';
  row.append(...tg.buttons, play);
  f.controls.append(bats.node, row);
  paint();
  return f.node;
});
