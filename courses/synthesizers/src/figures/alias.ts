// Branch lesson O5, Wagon wheels and aliasing: a tone sampled at a fixed rate.
// The dots are the samples; the dashed curve is the lowest tone that passes
// through all of them, which is what comes back out. Below half the sample
// rate it is the tone itself; above, it folds back down. The sound is the
// same tone sampled and held at 4 kHz, so the fold can be heard.
//
// For: working out that the dots are all the recording keeps, so a tone above
// half the sample rate comes back as the lower tone that fits the same dots.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { sounder } from '../audio/tone';
import { COL, figure, slider } from './kit';
import { beamLine, group, LIT, LOOK, scope, TONE } from './look';
import { ink, rule } from './parts';

const W = 400;
const H = 278;
/** Samples across the window, and the window's length in the sound (seconds). */
const SAMPLES = 16;
const RATE = 4000;
const WINDOW = SAMPLES / RATE;
const X0 = 18;
const X1 = 382;
const Y = 88;
const A = 43;
/** The scale of tones below the scope: 0 to the sample rate. */
const RULER = 222;

/** The tone that comes back from sampling `f` at `rate`: folded into 0 to rate/2. */
export function folded(f: number, rate: number): number {
  const r = f % rate;
  return r <= rate / 2 ? r : rate - r;
}

/** A tone to the hertz, so that what goes in and what comes out add up. */
const tone = (f: number) => (f < 1000 ? `${f} Hz` : `${f / 1000} kHz`);

export const aliasFigure = figure(['alias-folded'], (ctx, t) => {
  const fr = LOOK.frame(W, H, 4);
  const g = svg('g');
  fr.svg.append(g);
  let f = 500;

  const sound = sounder(ctx, (ac, out) => {
    let src: AudioBufferSourceNode | null = null;
    const level = ac.createGain();
    level.gain.value = 0.25;
    level.connect(out);
    const make = () => {
      const len = ac.sampleRate;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      // Sample and hold at RATE: each value held until the next sample.
      for (let i = 0; i < len; i++) {
        const k = Math.floor((i / ac.sampleRate) * RATE);
        d[i] = Math.sin((2 * Math.PI * f * k) / RATE);
      }
      // A gentle smoothing, as a converter's output filter would do.
      let lp = 0;
      for (let i = 0; i < len; i++) d[i] = lp += 0.35 * (d[i] - lp);
      src?.stop();
      src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(level);
      src.start();
    };
    make();
    return { update: make, stop: () => src?.stop() };
  });

  const paint = () => {
    const back = folded(f, RATE);
    const at = (v: number) => X0 + (v / RATE) * (X1 - X0);
    const x = (s: number) => X0 + (s / WINDOW) * (X1 - X0);
    let curve = '';
    let alias = '';
    for (let i = 0; i <= 400; i++) {
      const s = (i / 400) * WINDOW;
      curve += `${i ? 'L' : 'M'}${x(s).toFixed(1)},${(Y - A * Math.sin(2 * Math.PI * f * s)).toFixed(1)}`;
      // The folded tone, with the sign that makes it meet the samples.
      const sign = f % RATE <= RATE / 2 ? 1 : -1;
      alias += `${i ? 'L' : 'M'}${x(s).toFixed(1)},${(Y - A * sign * Math.sin(2 * Math.PI * back * s)).toFixed(1)}`;
    }
    const dots = Array.from({ length: SAMPLES + 1 }, (_, k) => {
      const s = k / RATE;
      return svg('circle', { cx: x(s), cy: Y - A * Math.sin(2 * Math.PI * f * s), r: 4.4, fill: '#ffffff', stroke: '#15132a', 'stroke-width': 1.4 });
    });
    redraw(g,
      group(X0, 14, X1 - X0, `A ${tone(f)} tone, sampled 4,000 times a second`),
      scope(X0, 31, X1 - X0, 114, [
        svg('path', { d: curve, fill: 'none', stroke: LIT.wave, 'stroke-width': 1.6, opacity: 0.75 }),
        svg('g', { 'stroke-dasharray': '7 5' }, beamLine(alias, LIT.grit, 2)),
      ]),
      ...dots,
      LOOK.soft(X0, 162, 'dots: the samples; dashed red: what comes back out'),
      group(X0, 181, X1 - X0, 'Where the tone lands'),
      // Everything above half the sample rate is folded back under it.
      svg('rect', { x: at(RATE / 2), y: RULER - 26, width: at(RATE) - at(RATE / 2), height: 26, fill: COL.grit, opacity: 0.1 }),
      rule(X0, RULER, X1, RULER),
      rule(at(RATE / 2), RULER - 26, at(RATE / 2), RULER + 5, TONE.ink, 1.4),
      ...[0, 1000, 2000, 3000, 4000].map((v) => rule(at(v), RULER, at(v), RULER + 5)),
      LOOK.soft(X0, RULER + 18, '0'),
      ...[1000, 3000].map((v) => LOOK.soft(at(v), RULER + 18, `${v / 1000} kHz`, { anchor: 'middle' })),
      LOOK.soft(at(2000), RULER + 18, 'half: 2 kHz', { anchor: 'middle' }),
      LOOK.soft(X1, RULER + 18, '4 kHz', { anchor: 'end' }),
      ...(back === f ? [] : [
        ink(`M${at(f).toFixed(1)},${RULER - 7}C${at(f).toFixed(1)},${RULER - 34} ${at(back).toFixed(1)},${RULER - 34} ${at(back).toFixed(1)},${RULER - 9}`, COL.grit, 1.5, '5 4'),
      ]),
      svg('circle', { cx: at(f).toFixed(1), cy: RULER, r: 6, fill: COL.wave, stroke: '#ffffff', 'stroke-width': 1.4 }),
      svg('path', { d: `M${at(back).toFixed(1)},${RULER - 1}l-6,-10h12z`, fill: COL.grit, stroke: '#ffffff', 'stroke-width': 1 }),
      LOOK.ink(X0, 269, `Goes in: ${tone(f)}`, { color: '#176f80' }),
      LOOK.ink(X1, 269, `Comes back out: ${tone(back)}`, { anchor: 'end', color: COL.grit }),
    );
    fr.readout.textContent = f <= RATE / 2
      ? 'Below half the sample rate, the samples catch every rise and fall: what comes back is the tone you put in.'
      : 'Above half the sample rate, the samples miss rises and falls, and the dots trace a lower tone. Turn it up and what comes out goes down.';
    sound.update();
    if (f >= 3000) t.done();
  };
  const s = slider('Tone', 1, 15, 1, f / 250, (v) => tone(v * 250), (v) => { f = v * 250; paint(); }, 'wave');
  fr.controls.append(s.node, sound.button);
  paint();
  return fr.node;
});
