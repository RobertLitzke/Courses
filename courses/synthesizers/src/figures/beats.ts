// Lesson 5, Counting beats: two tones a few hertz apart drift in and out of
// step, and the sum swells and fades that many times a second. A piano tuner
// turns a peg until the beating stops.
//
// For: working out why there is a swell at all: the two tones go in and out of
// step as many times a second as they are hertz apart.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { sounder } from '../audio/tone';
import { figure, guessFirst, slider, trace } from './kit';
import { beamLine, LIT, LOOK, TONE } from './look';
import { ink } from './parts';

const W = 400;
const H = 282;
const A = 440;
/** One second across the drawing. */
const SECONDS = 1;
/** Cycles of the first tone drawn, in place of 440: the difference between the two is kept, so the beats are true. */
const DRAWN = 24;
const X0 = 18;
const WIDE = 364;
const MID = 204;
/** The height of one tone. */
const TALL = 19;

/** How loud the sum is at time `s`: the slow swell the ear hears, between 0 and 1. */
export const beatEnvelope = (a: number, b: number, s: number) => Math.abs(Math.cos(Math.PI * (a - b) * s));

export const beatsFigure = figure(['tuned'], (ctx, t) => {
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  let off = 3;
  let wasOff = false;
  const sound = sounder(ctx, (ac, out) => {
    const one = ac.createOscillator();
    const two = ac.createOscillator();
    one.frequency.value = A;
    const set = () => two.frequency.setTargetAtTime(A + off, ac.currentTime, 0.05);
    two.frequency.value = A + off;
    one.connect(out);
    two.connect(out);
    one.start();
    two.start();
    return { update: set, stop: () => { one.stop(); two.stop(); } };
  });
  const paint = () => {
    // 440 cycles are too many to draw across a phone, so each tone is drawn
    // with fewer, and still gains the same number on the other.
    const env = (x: number) => beatEnvelope(A, A + off, x * SECONDS);
    const tone = (x: number, more: number) => Math.sin(2 * Math.PI * (DRAWN + more) * x);
    const line = (at: (x: number) => number, mid: number, tall: number) => trace(at, X0, mid, WIDE, tall, 900);
    const { cream, pale } = LOOK;
    const known = open();
    // Where the two are in step.
    const swells = off ? Array.from({ length: Math.floor(off) + 1 }, (_, i) => i / off) : [];
    const px = (x: number) => X0 + x * WIDE;
    redraw(g,
      cream(X0, 24, `${A} Hz`, { color: LIT.wave }),
      cream(X0, 84, `${A + off} Hz`, { color: LIT.second }),
      ...(known ? swells.map((x) => svg('path', { d: `M${px(x).toFixed(1)},30v36m0,24v36m0,30v96`, stroke: TONE.cream, 'stroke-width': 1.2, 'stroke-dasharray': '3 4', opacity: 0.6 })) : []),
      beamLine(line((x) => tone(x, 0), 48, TALL * 0.8), LIT.wave, 1.7),
      beamLine(line((x) => tone(x, off), 108, TALL * 0.8), LIT.second, 1.7),
      pale(X0 + WIDE, 24, `one second, drawn with ${DRAWN} cycles for ${A}`, { anchor: 'end' }),
      cream(X0, 148, 'Together'),
      ...(known ? [
        ink(line(env, MID, TALL * 2 + 3), TONE.cream, 1.3, '5 4', 0.8),
        ink(line((x) => -env(x), MID, TALL * 2 + 3), TONE.cream, 1.3, '5 4', 0.8),
        beamLine(line((x) => tone(x, 0) + tone(x, off), MID, TALL), TONE.cream, 1.7),
        pale(X0 + WIDE, 148, off === 0 ? 'in step all the way' : 'dotted lines: the two in step', { anchor: 'end' }),
      ] : [
        svg('rect', { x: X0, y: 158, width: WIDE, height: 92, rx: 7, fill: '#000000', opacity: 0.28 }),
        cream(X0 + WIDE / 2, MID + 7, '?', { anchor: 'middle', as: 'figure' }),
      ]),
      pale(X0, 271, '0 s'),
      pale(X0 + WIDE, 271, '1 s', { anchor: 'end' }),
      ...(known ? [cream(X0 + WIDE / 2, 271, off === 0 ? 'one steady tone' : `${off} swell${off === 1 ? '' : 's'} a second`, { anchor: 'middle', color: LIT.second })] : []),
    );
    // Until the guess is in, the readout holds the question.
    if (!open()) return;
    f.readout.textContent = off === 0
      ? 'In tune: the two stay in step forever, and you hear one steady note, louder than either. This is what a tuner listens for.'
      : `${off} hertz apart, the second tone gains one whole cycle on the first ${off === 1 ? 'every second' : `${off} times a second`}. Each time they line up the sound swells; half a cycle later they cancel and it fades.`;
    sound.update();
    if (off !== 0) wasOff = true;
    if (wasOff && off === 0) t.done();
  };
  const s = slider('Second tone', 0, 8, 0.5, off, (v) => `${A + v} Hz`, (v) => { off = v; paint(); }, 'second');
  f.controls.append(s.node, sound.button);
  const open = guessFirst(t, f, {
    ask: `Two tuning forks, ${A} Hz and ${A + 3} Hz, struck together. What do you hear?`,
    options: ['One note that swells 3 times a second', 'Two separate notes', 'A low hum at 3 Hz'],
    answer: 0,
    sliders: [s],
    after: () => paint(),
  });
  paint();
  return f.node;
});
