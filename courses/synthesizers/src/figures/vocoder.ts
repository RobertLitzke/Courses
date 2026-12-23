// Branch lesson O4, The talking synth: a channel vocoder. A voice (here a
// steady vowel, the modulator) is split into bands, and the level in each band
// sets the level of the same band of a synth sound (the carrier). With enough
// bands the synth says the vowel; with few, the vowel blurs away.
//
// For: working out how many bands it takes before the two formants of a vowel
// can be seen in the levels, and so heard in the synth.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { sounder } from '../audio/tone';
import { VOWELS } from '../core/vowels';
import { choices, figure, slider } from './kit';
import { beamLine, LIT, LOOK, TONE } from './look';
import { ink, rule, run } from './parts';
import { peak } from './vowel';

const W = 400;
const H = 284;
const X0 = 18;
const X1 = 382;
/** The two charts' floors, and how tall a full level stands. */
const VOICE = 116;
const OUT = 240;
const TALL = 70;
const FMIN = 120;
const FMAX = 5000;
const F0 = 110;
const COUNTS = [4, 8, 16, 32];
const CARRIERS = ['Saw', 'Noise'] as const;

const xOf = (f: number) => X0 + (Math.log(f / FMIN) / Math.log(FMAX / FMIN)) * (X1 - X0);

/** The vowel's shape across frequency: three resonances, the third fixed. */
export function voiceShape(vowel: number, f: number): number {
  const v = VOWELS[vowel];
  return peak(f, v.f1) + 0.7 * peak(f, v.f2) + 0.25 * peak(f, 2600);
}

/** The bands: centre frequencies, evenly spaced on a log scale, and how sharp each is. */
export function bands(n: number): { centres: number[]; q: number } {
  const step = Math.pow(FMAX / FMIN, 1 / n);
  const centres = Array.from({ length: n }, (_, i) => FMIN * Math.pow(step, i + 0.5));
  // A band about as wide as the gap to its neighbours.
  return { centres, q: Math.sqrt(step) / (step - 1) };
}

export const vocoderFigure = figure(['vocoder-bands'], (ctx, t) => {
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  let vowel = 2;
  let count = 1;
  let carrier = 0;
  const counts = new Set<number>();
  const vowels = new Set<number>();

  const levels = () => {
    const { centres, q } = bands(COUNTS[count]);
    return { centres, q, gains: centres.map((c) => voiceShape(vowel, c)) };
  };

  const sound = sounder(ctx, (ac, out) => {
    const saw = ac.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.value = F0;
    const noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let seed = 3;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = seed / 2147483648 - 1;
    }
    const noise = ac.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;
    const pick = ac.createGain();
    const sawIn = ac.createGain();
    const noiseIn = ac.createGain();
    saw.connect(sawIn).connect(pick);
    noise.connect(noiseIn).connect(pick);
    let nodes: AudioNode[] = [];
    const set = () => {
      for (const n of nodes) n.disconnect();
      sawIn.gain.value = carrier === 0 ? 1 : 0;
      noiseIn.gain.value = carrier === 1 ? 0.6 : 0;
      const { centres, q, gains } = levels();
      // Narrow bands pass less; give it back so the level holds as the count changes.
      const makeup = 2.2 * Math.sqrt(COUNTS[count] / 8);
      nodes = centres.flatMap((c, i) => {
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = c;
        bp.Q.value = q;
        const gain = ac.createGain();
        gain.gain.value = gains[i] * makeup;
        pick.connect(bp).connect(gain).connect(out);
        return [bp, gain];
      });
    };
    set();
    saw.start();
    noise.start();
    return {
      update: set,
      stop: () => {
        saw.stop();
        noise.stop();
      },
    };
  });

  const paint = () => {
    const { centres, q, gains } = levels();
    const { cream, pale } = LOOK;
    const freq = (k: number) => FMIN * Math.pow(FMAX / FMIN, k);
    const curve = run((k) => [X0 + k * (X1 - X0), VOICE - voiceShape(vowel, freq(k)) * TALL], 200);
    const step = Math.pow(FMAX / FMIN, 1 / centres.length);
    const bandBars = centres.map((c, i) => {
      const x0 = xOf(c / Math.sqrt(step));
      const x1 = xOf(c * Math.sqrt(step));
      const h = gains[i] * TALL;
      return svg('rect', { x: (x0 + 0.6).toFixed(1), y: (VOICE - h).toFixed(1), width: Math.max(1, x1 - x0 - 1.2).toFixed(1), height: h.toFixed(1), fill: LIT.filter, 'fill-opacity': 0.34, stroke: LIT.filter, 'stroke-width': 1, 'stroke-opacity': 0.8 });
    });
    // What comes out: each harmonic of the saw (or a spread of noise), through the bands at their levels.
    const response = (fr: number) => centres.reduce((a, c, i) => a + gains[i] * peak(fr, c, q), 0);
    const outBars: SVGElement[] = [];
    let top = 1e-6;
    for (let i = 0; i <= 200; i++) top = Math.max(top, response(FMIN * Math.pow(FMAX / FMIN, i / 200)));
    if (carrier === 0) {
      for (let n = 2; n * F0 <= FMAX; n++) {
        const fr = n * F0;
        const h = (response(fr) / top) * TALL;
        outBars.push(beamLine(`M${xOf(fr).toFixed(1)},${OUT - 0.5}V${(OUT - Math.max(1, h)).toFixed(1)}`, LIT.harmonic, 1.9));
      }
    } else {
      const d = run((k) => [X0 + k * (X1 - X0), OUT - (response(freq(k)) / top) * TALL], 200);
      outBars.push(svg('path', { d: `${d}L${X1},${OUT}L${X0},${OUT}Z`, fill: LIT.harmonic, opacity: 0.32 }), beamLine(d, LIT.harmonic, 1.8));
    }
    // The voice again, faint, for the lower chart to be judged against.
    const loudest = Math.max(...Array.from({ length: 201 }, (_, i) => voiceShape(vowel, freq(i / 200))));
    const ghost = run((k) => [X0 + k * (X1 - X0), OUT - (voiceShape(vowel, freq(k)) / loudest) * TALL], 200);
    const v = VOWELS[vowel];
    redraw(g,
      cream(X0, 22, `A voice saying “${v.name}”`, { color: LIT.wave }),
      pale(X1, 22, `measured in ${COUNTS[count]} bands`, { anchor: 'end' }),
      ...bandBars,
      rule(X0, VOICE, X1, VOICE, TONE.pale, 1.2),
      beamLine(curve, LIT.wave, 1.9),
      ...([['F1', v.f1], ['F2', v.f2]] as const).map(([name, fr]) => cream(xOf(fr), VOICE - voiceShape(vowel, fr) * TALL - 7, name, { anchor: 'middle' })),
      cream(X0, 146, `The ${CARRIERS[carrier].toLowerCase()}, through the same bands`, { color: LIT.harmonic }),
      ...outBars,
      ink(ghost, LIT.wave, 1.4, '4 4', 0.8),
      rule(X0, OUT, X1, OUT, TONE.pale, 1.2),
      ...([[200, '200 Hz'], [500, '500'], [1000, '1 kHz'], [2000, '2 kHz'], [4000, '4 kHz']] as const).flatMap(([fr, name]) => [
        rule(xOf(fr), OUT, xOf(fr), OUT + 4, TONE.pale, 1.2), rule(xOf(fr), VOICE, xOf(fr), VOICE + 4, TONE.pale, 1.2), pale(xOf(fr), OUT + 17, name, { anchor: 'middle' })]),
      pale(X0, 276, 'dashed: the voice’s shape, to compare'),
    );
    f.readout.textContent = COUNTS[count] <= 4
      ? 'Four bands are too coarse to show where the formants are: every vowel comes out much the same.'
      : COUNTS[count] >= 16
        ? 'Enough bands to follow both formants: the synth says the vowel.'
        : 'Eight bands catch the formants roughly: the vowels are there, but blurred.';
    sound.update();
    counts.add(COUNTS[count]);
    vowels.add(vowel);
    if (counts.has(4) && [...counts].some((c) => c >= 16) && vowels.size >= 2) t.done();
  };
  const pickVowel = choices(VOWELS.map((v) => v.name), (i) => { vowel = i; paint(); });
  const pickCarrier = choices([...CARRIERS], (i) => { carrier = i; paint(); });
  const n = slider('Bands', 0, COUNTS.length - 1, 1, count, (v) => String(COUNTS[v]), (v) => { count = v; paint(); }, 'filter');
  f.controls.append(pickVowel.node, pickCarrier.node, n.node, sound.button);
  pickCarrier.pick(0);
  pickVowel.pick(2);
  return f.node;
});
