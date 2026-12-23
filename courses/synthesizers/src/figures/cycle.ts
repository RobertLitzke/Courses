// Lesson 14, The envelope that wouldn't stop: envelope 2 drawn over two bars
// of notes. Rise and fall set one shape; the mode says when it starts. Once a
// note, it fires at each note and rests; looping, each note restarts a run of
// cycles; running free, it ignores the notes and is an LFO with its up and its
// down set apart.
//
// For: telling the three modes apart by where each cycle starts: at a note
// (once, or over and over), or wherever it happens to be.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, pills, slider } from './kit';
import { group, LOOK, TONE } from './look';
import { ink, rule, run } from './parts';

const W = 400;
const H = 206;
const X0 = 18;
const X1 = 382;
const TOP = 40;
const BOT = 138;
/** Two bars at 120 a minute. */
const SPAN = 4;
/** Note starts, in seconds: an uneven little rhythm, so the modes differ. */
const NOTES = [0, 0.75, 1.5, 2.5, 3.0];

const RISES = [0, 0.03, 0.1, 0.3, 1];
const FALLS = [0.01, 0.03, 0.08, 0.2, 0.5];
const MODES = ['Once a note', 'Loop', 'Run free'] as const;

/** Envelope 2's level at time `t`, for a rise, a fall time constant and a mode (0 once, 1 loop, 2 run). */
export function env2At(t: number, rise: number, fall: number, mode: number): number {
  const period = rise + 3 * fall;
  const shape = (u: number) => (u < rise ? u / Math.max(rise, 1e-6) : Math.exp(-(u - rise) / fall));
  if (mode === 2) return shape(t % period);
  let start = -Infinity;
  for (const n of NOTES) if (n <= t) start = n;
  if (start === -Infinity) return 0;
  const u = t - start;
  return mode === 1 ? shape(u % period) : shape(u);
}

export const cycleFigure = figure(['loop-slow'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let rise = 3;
  let fall = 2;
  let mode = 0;
  const seen = new Set<number>();

  const x = (s: number) => X0 + (s / SPAN) * (X1 - X0);
  const y = (v: number) => BOT - v * (BOT - TOP);
  const paint = () => {
    const r = RISES[rise];
    const fl = FALLS[fall];
    const d = run((k) => [x(k * SPAN), y(env2At(k * SPAN, r, fl, mode))], 800);
    const free = mode === 2;
    redraw(g,
      group(X0, 14, X1 - X0, 'Envelope 2, over two bars', LOOK.deep(COL.filter)),
      svg('rect', { x: X0, y: 28, width: X1 - X0, height: BOT - 28, fill: '#ffffff', opacity: 0.4 }),
      // The beats, and where each note starts it again.
      ...Array.from({ length: 7 }, (_, i) => rule(x((i + 1) / 2), 28, x((i + 1) / 2), BOT, TONE.soft, 0.8, '', 0.22)),
      ...(free ? [] : NOTES.map((s) => rule(x(s), 28, x(s), BOT + 10, TONE.ink, 1.3, '4 3', 0.6))),
      svg('path', { d: `${d}L${X1},${BOT}L${X0},${BOT}Z`, fill: COL.filter, opacity: 0.13 }),
      ink(d, COL.filter, 2.4),
      rule(X0, BOT, X1, BOT),
      // The notes as played: solid where they start the envelope, hollow where it ignores them.
      ...NOTES.map((s, i) => svg('rect', { x: (x(s) + 0.7).toFixed(1), y: BOT + 10, width: (x(Math.min((NOTES[i + 1] ?? 3.9), s + 0.6)) - x(s) - 4).toFixed(1), height: 13, fill: free ? 'none' : COL.ink, stroke: free ? TONE.soft : COL.ink, 'stroke-width': 1.4, ...(free ? { 'stroke-dasharray': '3 3' } : {}) })),
      LOOK.ink(X0, BOT + 42, free ? 'notes: ignored' : 'notes: each starts it again'),
      LOOK.soft(X1, BOT + 42, '2 bars, 4 s', { anchor: 'end' }),
    );
    const period = r + 3 * fl;
    f.readout.textContent =
      mode === 0
        ? 'Once a note: each note fires it from the bottom, it rises, falls, and waits for the next note. A pluck, a drum, a swell.'
        : mode === 1
          ? `Looping: each note restarts it, and it keeps cycling, about ${(1 / period).toFixed(1)} times a second, until the next note.`
          : `Running free: the notes don't touch it. It is an LFO, but with its rise and fall set separately: about ${(1 / period).toFixed(1)} cycles a second.`;
    seen.add(mode);
    if (seen.has(1) && seen.has(2) && r >= 0.3) t.done();
  };
  const sr = slider('Rise', 0, RISES.length - 1, 1, rise, (v) => (RISES[v] === 0 ? 'instant' : `${Math.round(RISES[v] * 1000)} ms`), (v) => { rise = v; paint(); }, 'filter');
  const sf = slider('Fall', 0, FALLS.length - 1, 1, fall, (v) => `${Math.round(FALLS[v] * 1000)} ms`, (v) => { fall = v; paint(); }, 'filter');
  const sm = pills('Mode', { options: MODES, value: mode, onInput: (v) => { mode = v; paint(); }, color: 'filter' });
  f.controls.append(sm.node, sr.node, sf.node);
  paint();
  return f.node;
});
