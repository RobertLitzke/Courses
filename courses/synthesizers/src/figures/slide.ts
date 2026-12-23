// Lesson 17, The slide: four notes drawn as a pitch line, with the loudness
// under them. The second note is held into the third (the bar joins them).
// Glide bends each jump into a curve. In Retrig mode every note glides and
// every note starts its envelope again; in Legato mode only the joined pair
// glides, and the third note carries on from the second without a new start.
//
// For: seeing that glide and a new start are two separate things, and that in
// Legato mode the way a note is played decides both.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, pills, slider } from './kit';
import { group, LOOK, TONE } from './look';
import { ink, rule, run } from './parts';

const W = 400;
const H = 264;
const X0 = 18;
const X1 = 382;
const SPAN = 2;
const P_TOP = 42;
const P_BOT = 124;
const E_TOP = 176;
const E_BOT = 230;

/** On, off (seconds), pitch (semitones), and whether it was played over the note before. */
const NOTES = [
  { on: 0, off: 0.42, p: 0, over: false },
  { on: 0.5, off: 1.0, p: 7, over: false },
  { on: 1.0, off: 1.42, p: 3, over: true },
  { on: 1.5, off: 1.92, p: 10, over: false },
];
const GLIDES = [0, 0.03, 0.08, 0.2, 0.5];
const MODES = ['Retrig', 'Legato'] as const;
const SUSTAIN = 0.6;

/** The pitch and loudness at `t`, for a glide time and a mode (0 retrig, 1 legato). */
export function slideAt(t: number, glide: number, mode: number): { p: number; level: number } {
  let p = NOTES[0].p;
  let level = 0;
  for (let i = 0; i < NOTES.length; i++) {
    const n = NOTES[i];
    if (n.on > t) break;
    // Carry the pitch and loudness from this note's start to `until`: now, or the next note.
    const until = Math.min(t, NOTES[i + 1]?.on ?? Infinity);
    const slide = mode === 1 && n.over;
    const glides = glide > 0 && (mode === 0 || slide);
    p = glides ? n.p + (p - n.p) * Math.exp(-(until - n.on) / (glide / 3)) : n.p;
    const held = Math.min(until, n.off) - n.on;
    if (slide) level = SUSTAIN + (level - SUSTAIN) * Math.exp(-held / 0.1);
    else level = held < 0.01 ? level + ((1 - level) * held) / 0.01 : SUSTAIN + (1 - SUSTAIN) * Math.exp(-(held - 0.01) / 0.1);
    if (until > n.off) level *= Math.exp(-(until - n.off) / 0.03);
  }
  return { p, level };
}

export const slideFigure = figure(['legato-glide'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let glide = 2;
  let mode = 0;
  const seen = new Set<string>();

  const x = (s: number) => X0 + (s / SPAN) * (X1 - X0);
  const py = (p: number) => P_BOT - (p / 10) * (P_BOT - P_TOP);
  const ey = (v: number) => E_BOT - v * (E_BOT - E_TOP);
  const paint = () => {
    const gl = GLIDES[glide];
    const at = (k: number) => slideAt(k * SPAN, gl, mode);
    const env = run((k) => [x(k * SPAN), ey(at(k).level)], 600);
    const plate = (y: number, h: number) => svg('rect', { x: X0, y, width: X1 - X0, height: h, fill: '#ffffff', opacity: 0.4 });
    redraw(g,
      group(X0, 14, X1 - X0, 'Pitch', LOOK.deep(COL.filter)),
      plate(28, P_BOT + 10 - 28),
      // The keys as played: a bar per note, the joined pair drawn touching.
      ...NOTES.map((note) => svg('rect', { x: (x(note.on) + 0.5).toFixed(1), y: py(note.p) - 6, width: (x(note.off) - x(note.on) - 1).toFixed(1), height: 12, fill: TONE.soft, opacity: 0.26 })),
      ink(run((k) => [x(k * SPAN), py(at(k).p)], 600), COL.filter, 2.4),
      LOOK.soft(x(1.26), 122, 'gray: the keys held'),
      // Where the third key goes down over the second.
      rule(x(1), 34, x(1), E_BOT, TONE.ink, 1.3, '4 3', 0.7),
      group(X0, 156, X1 - X0, 'Loudness', '#176f80'),
      plate(170, E_BOT - 170),
      svg('path', { d: `${env}L${X1},${E_BOT}L${X0},${E_BOT}Z`, fill: COL.wave, opacity: 0.14 }),
      ink(env, COL.wave, 2.4),
      rule(X0, E_BOT, X1, E_BOT),
      ...NOTES.map((note) => (mode === 1 && note.over ? null : svg('path', { d: `M${x(note.on) + 1},${E_BOT + 4}l5,9h-10z`, fill: TONE.ink }))),
      LOOK.soft(X0, E_BOT + 28, '▲ a new start'),
      LOOK.ink(X1, E_BOT + 28, mode === 1 ? 'third key: no new start' : 'third key: a new start too', { anchor: 'end' }),
    );
    f.readout.textContent =
      mode === 0
        ? gl === 0
          ? 'Retrig, no glide: every note jumps to its pitch and starts its envelope again.'
          : `Retrig: every note slides from the last over about ${Math.round(gl * 1000)} ms, and every note starts again.`
        : gl === 0
          ? 'Legato, no glide: the third note, played over the second, does not start again. The pitch still jumps.'
          : `Legato: only the note played over a held one slides, and it carries on without a new start. The others jump.`;
    seen.add(`${mode}:${glide}`);
    if (mode === 1 && glide >= 2) t.done();
  };
  const sg = slider('Glide', 0, GLIDES.length - 1, 1, glide, (v) => (GLIDES[v] === 0 ? 'Off' : `${Math.round(GLIDES[v] * 1000)} ms`), (v) => { glide = v; paint(); }, 'filter');
  const sm = pills('Mode', { options: MODES, value: mode, onInput: (v) => { mode = v; paint(); }, color: 'filter' });
  f.controls.append(sm.node, sg.node);
  paint();
  return f.node;
});
