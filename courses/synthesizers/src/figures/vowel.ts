// Lesson 2, The buzz in your throat: a voice is a buzz (the vocal folds)
// through a filter (the mouth). Two resonances, the formants, pick out the
// vowel; move them and the same buzz says a different vowel.
//
// For: working out that a vowel is where the two peaks stand, and that the
// jaw and tongue move the peaks while the buzz stays the same.
// A marquee, with no guess: the head above, its spectrum below, on one dark
// ground. The curve and the wave are those of the filter the reader hears.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { stage, stir, type Ctx } from '../../../../models/diagram-art/src/stage';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { fade, glow, ramp } from '../../../../models/diagram-art/src/paint';
import { sounder } from '../audio/tone';
import { VOWELS } from '../core/vowels';
import { figure, hz, pills, slider } from './kit';
import { beam, LIT, LOOK, TONE } from './look';
import { head, mouthAt, spectrum } from './vowel-art';

export { VOWELS };

const W = 400;
const H = 353;
/** The buzz: a low man's voice. */
const F0 = 110;
/** How sharp each formant is. */
const Q = 6;

/** The vowel nearest these two formants, measured by ratio. */
export function nearestVowel(f1: number, f2: number): (typeof VOWELS)[number] {
  const d = (v: (typeof VOWELS)[number]) => Math.hypot(Math.log(f1 / v.f1) * 2, Math.log(f2 / v.f2));
  return VOWELS.reduce((a, b) => (d(b) < d(a) ? b : a));
}

/** How much a resonance at `fc` passes a frequency `f` (a band-pass's height, peak 1). */
export function peak(f: number, fc: number, q = Q): number {
  const r = f / fc - fc / f;
  return 1 / Math.sqrt(1 + q * q * r * r);
}

/** What the figure's filter does to a frequency: the two band-passes side by side, as they are wired for the sound, as size and phase. */
export function mouthFilter(f: number, f1: number, f2: number): { size: number; phase: number } {
  let [re, im] = [0, 0];
  for (const [fc, gain] of [[f1, 1], [f2, 0.6]]) {
    const x = Q * (f / fc - fc / f);
    re += gain / (1 + x * x);
    im -= (gain * x) / (1 + x * x);
  }
  return { size: Math.hypot(re, im), phase: Math.atan2(im, re) };
}

const X0 = 14;
const X1 = 388;
const FMAX = 3000;
const xOf = (f: number) => X0 + ((X1 - X0) * f) / FMAX;
const BASE = 318;
const TALL = 100;
/** Heights go by the square root of the pressure, close to how loud each harmonic would sound alone. */
const tall = (amp: number) => Math.sqrt(amp) * TALL;
const HARMONICS = Array.from({ length: Math.ceil(FMAX / F0) - 1 }, (_, i) => i + 1);
/** The scope at the lips: from x, its middle, and how many cycles of the buzz it shows. */
const SCOPE = { x: 166, y: 104, w: 222, tall: 34, cycles: 3 };

export const vowelFigure = figure(['ee'], (ctx, t) => {
  let f1 = 750;
  let f2 = 1100;
  // Where the drawing has got to: it follows a tapped vowel over a moment.
  let [a1, a2] = [f1, f2];
  let run = 0;
  let speed = 0;
  const art = stage(W, H, draw, LOOK.grain);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);

  /** What leaves the lips over one cycle, x from 0 to 1, near enough to a height of 1. */
  const wave = () => {
    const parts = HARMONICS.map((n) => ({ n, ...mouthFilter(n * F0, a1, a2) }));
    const y = Array.from({ length: 121 }, (_, i) => parts.reduce((s, p) => s + (p.size / p.n) * Math.sin((2 * Math.PI * p.n * i) / 120 + p.phase), 0));
    const most = Math.max(...y.map(Math.abs));
    return y.map((v) => v / Math.max(0.3, most));
  };
  function draw(c: Ctx): void {
    art.still(c, 'ground', (s) => {
      s.fillStyle = ramp(s, 0, 0, 0, H, [[0, LOOK.dusk[0]], [0.55, '#17142a'], [1, LOOK.dusk[1]]]);
      s.fillRect(0, 0, W, H);
      glow(s, 110, 90, 170, '#5b45a8', 0.3);
      // The screen's faint grid, where there is something to read against it.
      s.strokeStyle = fade(TONE.pale, 0.11);
      s.lineWidth = 0.8;
      s.beginPath();
      for (let k = 0; k <= SCOPE.cycles; k++) { const x = SCOPE.x + (SCOPE.w * k) / SCOPE.cycles; s.moveTo(x, SCOPE.y - 40); s.lineTo(x, SCOPE.y + 40); }
      s.moveTo(SCOPE.x, SCOPE.y); s.lineTo(SCOPE.x + SCOPE.w, SCOPE.y);
      for (const v of [500, 1000, 1500, 2000, 2500]) { s.moveTo(xOf(v), BASE - TALL); s.lineTo(xOf(v), BASE); }
      s.stroke();
    });
    head(c, a1, a2, run % 1);
    // The sound leaves the lips as a beam across the screen, trailing a little while it moves.
    const [lx, ly] = mouthAt(a1, a2).lips;
    const y = wave();
    const trace = (lag: number) => {
      c.beginPath();
      c.moveTo(lx, ly);
      for (let i = 0; i <= 300; i++) {
        const k = i / 300;
        const at = (((k * SCOPE.cycles - run * 0.5 + lag) % 1) + 1) % 1;
        const j = at * 120;
        const v = y[Math.floor(j)] + (y[Math.min(120, Math.floor(j) + 1)] - y[Math.floor(j)]) * (j % 1);
        const grow = Math.min(1, k * 9);
        c.lineTo(SCOPE.x + k * SCOPE.w, SCOPE.y + (ly - SCOPE.y) * (1 - grow) - v * SCOPE.tall * grow);
      }
    };
    if (speed > 0.05) for (const [lag, on] of [[0.09, 0.12], [0.045, 0.22]]) { trace(lag * speed); beam(c, LIT.wave, 2, on); }
    trace(0);
    beam(c, LIT.wave, 2.1);
    glow(c, lx, ly, 16, LIT.wave, 0.5);
    const curve = Array.from({ length: 188 }, (_, i): [number, number] => { const x = X0 + 2 + i * 2; return [x, BASE - tall(mouthFilter(((x - X0) / (X1 - X0)) * FMAX, a1, a2).size)]; });
    spectrum(c, HARMONICS.map((n) => ({ x: xOf(n * F0), full: tall(1 / n), out: tall(mouthFilter(n * F0, a1, a2).size / n) })), curve, BASE, BASE - TALL - 8);
  }

  const sound = sounder(ctx, (ac, out) => {
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = F0;
    const a = ac.createBiquadFilter();
    const b = ac.createBiquadFilter();
    a.type = b.type = 'bandpass';
    a.Q.value = b.Q.value = Q;
    const bGain = ac.createGain();
    bGain.gain.value = 0.6;
    const set = () => {
      a.frequency.setTargetAtTime(f1, ac.currentTime, 0.03);
      b.frequency.setTargetAtTime(f2, ac.currentTime, 0.03);
    };
    set();
    osc.connect(a).connect(out);
    osc.connect(b).connect(bGain).connect(out);
    osc.start();
    return { update: set, stop: () => osc.stop() };
  }, 'Hear it');

  // The sound runs up the throat and out while the reader plays, or while it can be heard.
  const flow = stir(art.node, ctx, (dt) => {
    run += Math.max(0, dt) * 1.1; // the first frame can come a hair before the clock
    speed = Math.min(1, dt * 60);
    art.flow();
    if (sound.playing) flow.wake();
  });
  sound.button.addEventListener('click', () => flow.wake());

  const { cream, pale } = LOOK;
  const say = () => {
    const v = nearestVowel(f1, f2);
    const m = mouthAt(a1, a2);
    const line = (x1: number, y1: number, x2: number, y2: number) => [svg('path', { d: `M${x1},${y1} L${x2},${y2}`, stroke: TONE.cream, 'stroke-width': 1.1, opacity: 0.75 }), svg('circle', { cx: x2, cy: y2, r: 2.4, fill: TONE.cream })];
    // The two names stand over their peaks, and step apart where the peaks meet.
    const [p1, p2] = [xOf(a1), xOf(a2)];
    const near = Math.abs(p2 - p1) < 34;
    // Where they meet the two add up, and the curve stands higher.
    const over = (f0: number) => BASE - tall(mouthFilter(f0, a1, a2).size) - 6;
    const [y1, y2] = near ? [Math.min(over(a1), over(a2)), Math.min(over(a1), over(a2))] : [over(a1), over(a2)];
    const side = p2 >= p1 ? 1 : -1;
    redraw(g,
      cream(388, 32, `“${v.name}”`, { as: 'figure', anchor: 'end' }),
      pale(388, 50, `as in ${v.as}`, { anchor: 'end' }),
      ...line(66, 47, m.hump[0], m.hump[1] + 7),
      cream(26, 40, 'tongue: F2', { color: LIT.filter }),
      ...line(161, 158, m.chin[0] - 5, m.chin[1] - 3),
      cream(165, 162, 'jaw: F1', { color: LIT.filter }),
      ...line(56, 170, 70, 171),
      cream(53, 174, 'buzz', { color: LIT.wave, anchor: 'end' }),
      pale(53, 189, `${F0} Hz`, { anchor: 'end' }),
      pale(388, 162, 'the wave let out, 27 ms', { anchor: 'end' }),
      cream(p1 - (near ? 5 * side : 0), y1, 'F1', { anchor: 'middle', color: LIT.filter }),
      cream(p2 + (near ? 15 * side : 0), y2, 'F2', { anchor: 'middle', color: LIT.filter }),
      pale(X0, BASE + 14, '0'),
      ...[1000, 2000].map((x) => pale(xOf(x), BASE + 14, hz(x), { anchor: 'middle' })),
      pale(X1, BASE + 14, hz(FMAX), { anchor: 'end' }),
      pale(200, BASE + 28, 'harmonics: faint, all of the buzz; bright, what gets out', { anchor: 'middle' }),
    );
  };
  let from = [f1, f2];
  const move = glide((k) => {
    a1 = from[0] + (f1 - from[0]) * k;
    a2 = from[1] + (f2 - from[1]) * k;
    say();
    art.paint();
  });
  let tapped = false;
  const paint = () => {
    from = tapped ? [a1, a2] : [f1, f2];
    move();
    flow.wake();
    const v = VOWELS.indexOf(nearestVowel(f1, f2));
    if (pick.value() !== v) pick.set(v);
    f.readout.textContent = `The buzz has not changed: the same ${F0} Hz and its harmonics. The mouth’s peaks at ${hz(f1)} and ${hz(f2)} let the harmonics near them through loudest, and your ear reads that pattern as “${VOWELS[v].name}”.`;
    sound.update();
    if (f1 < 360 && f2 > 2000) t.done();
  };
  const s1 = slider('F1, the jaw', 250, 900, 10, f1, hz, (v) => { if (!tapped) f1 = v; paint(); }, 'filter');
  const s2 = slider('F2, the tongue', 700, 2500, 10, f2, hz, (v) => { if (!tapped) f2 = v; paint(); }, 'filter');
  const go = (i: number) => {
    f1 = VOWELS[i].f1;
    f2 = VOWELS[i].f2;
    tapped = true;
    s1.set(f1);
    s2.set(f2);
    for (const s of [s1, s2]) s.input.dispatchEvent(new Event('input', { bubbles: true }));
    tapped = false;
  };
  // The lit pill is the vowel these peaks sound most like; tapping one sets the peaks to it.
  const pick = pills('Vowel', { options: VOWELS.map((v) => v.name), value: 2, color: 'filter', onInput: (i) => { if (VOWELS[i] !== nearestVowel(f1, f2)) go(i); } });
  // The lit one can be tapped too, to put the peaks back exactly on it.
  pick.node.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => go(i)));
  // Five short names fit one row without a label beside them; the row still says “Vowel” to a screen reader.
  (pick.node.firstElementChild as HTMLElement).style.display = 'none';
  pick.node.style.display = 'block';
  (pick.node.children[1] as HTMLElement).style.gap = '4px';
  f.controls.append(s1.node, s2.node, pick.node, sound.button);
  paint();
  return f.node;
});
