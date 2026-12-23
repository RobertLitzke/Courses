// Lesson 7, The torn speaker: a wave pushed past what an amplifier can give
// is clipped flat at the top. The flattened wave carries new harmonics. A
// clipper that treats both halves alike adds only odd ones; a lopsided one
// (a valve driven hard) adds even ones too.
//
// For: seeing that the drive decides how much of the wave fits, that the cut
// adds harmonics, and that where the cut falls (level or off center) decides
// whether the even ones appear.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { sounder } from '../audio/tone';
import { COL, figure, pills, slider, trace } from './kit';
import { beamLine, group, LIT, LOOK, scope, TONE } from './look';

const W = 400;
const H = 310;
const F0 = 147;

/** The clipper's curve: in to out, with `gain` in front and an optional lopsidedness. */
export function clipCurve(x: number, gain: number, lopsided: boolean): number {
  const y = gain * x + (lopsided ? 0.35 * gain : 0);
  const out = Math.tanh(y);
  // Take the shift back off, so silence stays silence.
  return lopsided ? out - Math.tanh(0.35 * gain) : out;
}

/** The first `n` harmonics' sizes of a clipped sine, by a discrete Fourier sum over one cycle. */
export function clipHarmonics(gain: number, lopsided: boolean, n = 10): number[] {
  const N = 512;
  const out: number[] = [];
  for (let k = 1; k <= n; k++) {
    let re = 0;
    let im = 0;
    for (let i = 0; i < N; i++) {
      const ph = (2 * Math.PI * i) / N;
      const y = clipCurve(Math.sin(ph), gain, lopsided);
      re += y * Math.cos(k * ph);
      im += y * Math.sin(k * ph);
    }
    out.push((2 * Math.hypot(re, im)) / N);
  }
  return out;
}

/** The part of the sine that fits, on its own scale: the drive brings the ceiling and the floor in, and a lopsided circuit sits them off center. */
export function room(gain: number, lopsided: boolean): { ceiling: number; floor: number } {
  const off = lopsided ? 0.35 : 0;
  return { ceiling: 1 / gain - off, floor: -1 / gain - off };
}

let made = 0;
const IN = { x: 18, y: 34, w: 170, h: 100 };
const OUT = { x: 212, y: 34, w: 170, h: 100 };
const FOOT = 272;
const TALL = 84;
const xBar = (i: number) => 30 + i * 36;

export const clipFigure = figure(['even'], (ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  const me = ++made;
  const g = svg('g');
  // The even bars are striped as well as violet, so they are told apart without color.
  const stripes = svg('pattern', { id: `clip-even-${me}`, width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, svg('rect', { width: 5, height: 5, fill: COL.filter }), svg('rect', { width: 1.2, height: 5, fill: '#cfc3ee' }));
  f.svg.append(svg('defs', {}, stripes), g);
  let gain = 1;
  let lopsided = false;
  const sound = sounder(ctx, (ac, out) => {
    const osc = ac.createOscillator();
    osc.frequency.value = F0;
    const shaper = ac.createWaveShaper();
    const level = ac.createGain();
    const set = () => {
      shaper.curve = Float32Array.from({ length: 2049 }, (_, i) => clipCurve(i / 1024 - 1, gain, lopsided));
      // Keep the loudness about level, so what changes is the tone.
      level.gain.value = 0.8 / Math.max(0.3, clipHarmonics(gain, lopsided, 1)[0]);
    };
    set();
    osc.connect(shaper).connect(level).connect(out);
    osc.start();
    return { update: set, stop: () => osc.stop() };
  });
  const paint = () => {
    const h = clipHarmonics(gain, lopsided);
    const wave = (x: number) => Math.sin(4 * Math.PI * x);
    const outs = Array.from({ length: 64 }, (_, i) => clipCurve(Math.sin((2 * Math.PI * i) / 64), gain, lopsided));
    const [hi, lo] = [Math.max(...outs), Math.min(...outs)];
    const mid = (v: number) => IN.y + IN.h / 2 - v * 38;
    const { ceiling, floor } = room(gain, lopsided);
    const [top, bottom] = [Math.max(IN.y, mid(ceiling)), Math.min(IN.y + IN.h, mid(floor))];
    const sine = trace(wave, IN.x, IN.y + IN.h / 2, IN.w, 38);
    const edge = (y: number) => svg('path', { d: `M${IN.x},${y} h${IN.w}`, stroke: LIT.grit, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
    const seen = `clip-room-${me}`;
    const evens = h.filter((_, i) => i % 2 === 1).reduce((a, b) => a + b, 0) / h[0];
    const odds = h.filter((_, i) => i % 2 === 0 && i > 0).reduce((a, b) => a + b, 0) / h[0];
    redraw(g,
      group(IN.x, 14, IN.w, 'In: a sine', '#176f80'),
      group(OUT.x, 14, OUT.w, `Out, driven ×${gain}`, COL.grit),
      // The way through, printed on the panel.
      svg('path', { d: `M${IN.x + IN.w + 5},84 h11 m-4.5,-4.5 l4.5,4.5 l-4.5,4.5`, fill: 'none', stroke: COL.ink, 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      svg('clipPath', { id: seen }, svg('rect', { x: IN.x, y: top, width: IN.w, height: Math.max(0, bottom - top) })),
      scope(IN.x, IN.y, IN.w, IN.h, [
        svg('rect', { x: IN.x, y: top, width: IN.w, height: Math.max(0, bottom - top), fill: LIT.grit, opacity: 0.16 }),
        svg('path', { d: sine, fill: 'none', stroke: LIT.wave, 'stroke-width': 1.4, opacity: 0.55 }),
        svg('g', { 'clip-path': `url(#${seen})` }, beamLine(sine, LIT.wave, 2.4)),
        ...(mid(ceiling) > IN.y ? [edge(mid(ceiling))] : []), ...(mid(floor) < IN.y + IN.h ? [edge(mid(floor))] : []),
      ]),
      scope(OUT.x, OUT.y, OUT.w, OUT.h, [beamLine(trace((x) => ((clipCurve(wave(x), gain, lopsided) - (hi + lo) / 2) / (hi - lo)) * 2, OUT.x, OUT.y + OUT.h / 2, OUT.w, 38), LIT.grit, 2.4)]),
      LOOK.soft(IN.x, 151, 'red band: the part that fits'),
      LOOK.soft(OUT.x, 151, 'the band, at full size'),
      group(IN.x, 174, OUT.x + OUT.w - IN.x, 'Harmonics of what comes out'),
      ...h.map((a, i) => {
        const tall = Math.min(1, a / h[0]) * TALL;
        return svg('g', {}, svg('rect', { x: xBar(i), y: FOOT - TALL, width: 16, height: TALL, fill: TONE.soft, opacity: 0.09 }),
          svg('rect', { x: xBar(i), y: (FOOT - tall).toFixed(1), width: 16, height: tall.toFixed(1), fill: i === 0 ? COL.wave : i % 2 ? `url(#clip-even-${me})` : COL.harmonic }),
          LOOK.soft(xBar(i) + 8, FOOT + 15, String(i + 1), { anchor: 'middle' }));
      }),
      svg('path', { d: `M${IN.x},${FOOT} H${OUT.x + OUT.w}`, stroke: COL.ink, 'stroke-width': 1.4 }),
      LOOK.soft(xBar(0) - 4, FOOT + 29, `the note, ${F0} Hz`),
      LOOK.soft(OUT.x + OUT.w, FOOT + 29, 'orange odd, striped even', { anchor: 'end' }),
    );
    f.readout.textContent = gain <= 1.2 && !lopsided
      ? 'Barely pushed, the curve is nearly straight: a sine goes in, and very nearly a sine comes out. Turn up the drive.'
      : lopsided
        ? 'Lopsided, the top is squashed more than the bottom, and even harmonics (striped) appear: the 2nd is an octave up, the 4th two. It sounds rounder and warmer than the symmetrical kind.'
        : `Squashed equally top and bottom, the wave turns squarer, and a square has only odd harmonics (orange): ${odds > 0.3 ? 'a hard, buzzy edge' : 'a buzz begins'}. The even bars stay empty${evens < 0.01 ? ' however hard you push' : ''}.`;
    sound.update();
    if (lopsided && gain >= 4) t.done();
  };
  const s = slider('Drive', 1, 12, 0.5, gain, (v) => `×${v}`, (v) => { gain = v; paint(); }, 'grit');
  const kind = pills('Squash', { options: ['Symmetrical', 'Lopsided'], value: 0, color: 'grit', onInput: (i) => { lopsided = i === 1; paint(); } });
  f.controls.append(s.node, kind.node, sound.button);
  paint();
  return f.node;
});
