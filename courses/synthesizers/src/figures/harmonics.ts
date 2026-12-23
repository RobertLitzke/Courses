// Lesson 1, The clarinet and the flute: a wave built from its harmonics, one
// at a time (Fourier's series), drawn and played.
//
// For: working out that the shape of a wave is a list of harmonics and their
// sizes, and which harmonics each of the four shapes needs.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { harmonicWave, sounder } from '../audio/tone';
import { choices, COL, figure, guessFirst, slider, trace } from './kit';
import { beamLine, group, LIT, LOOK, scope } from './look';
import { bar, ink, rule } from './parts';

const W = 400;
const H = 268;
const F0 = 196;

/** The four shapes, as harmonic amplitudes: harmonic n (from 1) has amplitude amp(n), signed. */
export const SHAPES = {
  Saw: (n: number) => 1 / n,
  Square: (n: number) => (n % 2 ? 1 / n : 0),
  Triangle: (n: number) => (n % 2 ? (((n - 1) / 2) % 2 ? -1 : 1) / (n * n) : 0),
  Sine: (n: number) => (n === 1 ? 1 : 0),
} as const;
export type Shape = keyof typeof SHAPES;
const NAMES = Object.keys(SHAPES) as Shape[];

/** The first `count` harmonics of a shape, as amplitudes from the fundamental up. */
export function partials(shape: Shape, count: number): number[] {
  return Array.from({ length: count }, (_, i) => SHAPES[shape](i + 1));
}

/** The wave those harmonics add up to, at phase x (0 to 1 is one cycle), scaled so a full saw or square peaks near 1. */
export function sumAt(amps: readonly number[], x: number): number {
  let y = 0;
  amps.forEach((a, i) => (y += a * Math.sin(2 * Math.PI * (i + 1) * x)));
  return y / 1.9;
}

export const harmonicsFigure = figure(['square'], (ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  f.svg.append(g);
  let shape: Shape = 'Square';
  let count = 1;
  const amps = () => partials(shape, count);
  const sound = sounder(ctx, (ac, out) => {
    const osc = ac.createOscillator();
    osc.frequency.value = F0;
    const set = () => osc.setPeriodicWave(harmonicWave(ac, amps()));
    set();
    osc.connect(out);
    osc.start();
    return { update: set, stop: () => osc.stop() };
  });
  const paint = () => {
    const a = amps();
    const S = { x: 18, y: 32, w: 364, h: 106 };
    // The saw stands about twice as tall as the others.
    const big = shape === 'Saw' ? 50 : 84;
    const mid = S.y + S.h / 2;
    const xBar = (i: number) => 24 + i * 22.4;
    redraw(g,
      group(S.x, 14, S.w, `${shape}, built from ${count} harmonic${count > 1 ? 's' : ''}`, '#176f80'),
      // The sines being added, faint, and their sum. A sine of size 1 is drawn on the sum's scale.
      scope(S.x, S.y, S.w, S.h, [
        ...(count > 1 ? a.map((v, i) => (v ? ink(trace((x) => (v * Math.sin(4 * Math.PI * (i + 1) * x)) / 1.9, S.x, mid, S.w, big), LIT.harmonic, 1, '', 0.42) : null)).filter((n): n is SVGElement => n !== null) : []),
        beamLine(trace((x) => sumAt(a, x * 2), S.x, mid, S.w, big, 480), LIT.wave, 2.4),
      ]),
      LOOK.soft(S.x, 153, count > 1 ? 'orange: its harmonics; blue: their sum, as you hear it' : 'blue: the wave as you hear it, two cycles'),
      group(S.x, 172, S.w, 'Size of each harmonic', '#a8480c'),
      ...Array.from({ length: 16 }, (_, i) => bar(xBar(i), 232, 14, 48, Math.abs(a[i] ?? 0), COL.harmonic)),
      rule(S.x, 232, S.x + S.w, 232),
      ...[0, 2, 4, 6, 8, 10, 12, 14].map((i) => LOOK.soft(xBar(i) + 7, 246, String(i + 1), { anchor: 'middle' })),
      LOOK.soft(S.x + 4, 262, `${F0} Hz`),
      LOOK.soft(S.x + S.w, 262, `16th: ${(F0 * 16).toLocaleString('en-US')} Hz`, { anchor: 'end' }),
    );
    // Until the guess is in, the readout holds the question.
    if (!open()) return;
    const zeros = a.filter((v) => v === 0).length;
    f.readout.textContent = count === 1
      ? 'One harmonic alone is a sine: a bare, pure tone. Add more and watch the shape change.'
      : shape === 'Square'
        ? `Only the odd harmonics, each weaker in step (1, 1/3, 1/5…). ${count >= 9 ? 'With nine or more the corners are nearly square; the little ripples at each corner never quite go away.' : 'Keep adding: the sides straighten and the corners sharpen.'}`
        : shape === 'Saw'
          ? 'Every harmonic, each weaker in step (1, 1/2, 1/3…): a ramp that climbs and drops. The buzziest of the four.'
          : shape === 'Triangle'
            ? 'The odd harmonics again, but they fall off much faster (1, 1/9, 1/25…), so it sounds soft, nearly a sine.'
            : `A sine has nothing above the fundamental${zeros ? ': every other bar stays empty' : ''}.`;
    sound.update();
    if (shape === 'Square' && count >= 9) t.done();
  };
  const n = slider('Harmonics', 1, 16, 1, count, (v) => `${v}`, (v) => { count = v; paint(); }, 'harmonic');
  const pick = choices(NAMES, (i) => { shape = NAMES[i]; paint(); });
  f.controls.append(pick.node, n.node, sound.button);
  const open = guessFirst(t, f, {
    ask: 'A square wave flips between two levels. Which harmonics is it built from?',
    options: ['Every harmonic', 'Only the odd ones', 'Only the even ones'],
    answer: 1,
    reveal: 'done',
    sliders: [n],
    buttons: [...pick.node.querySelectorAll('button')],
    after: () => paint(),
  });
  pick.pick(1);
  return f.node;
});
