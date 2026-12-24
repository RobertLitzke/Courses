// Lesson 2: how far salt gets into a slice in a given time. A slab of food
// (an aubergine slice, a block of tofu) is salted on both faces and salt
// diffuses inward. The concentration across the slab, as a fraction of the
// surface concentration, is the textbook series for a slab with both faces
// held at a fixed value:
//   C/Cs = 1 − (4/π) Σ (−1)^n/(2n+1) · exp(−(2n+1)²π²Dt/L²) · cos((2n+1)πx/L)
// with x measured from the middle and L the thickness. D, the diffusion
// coefficient of salt in wet plant tissue, is taken as 1 × 10⁻⁹ m²/s, close
// to salt in water; real foods vary, so the hours are rough. What holds for
// any D is the square law: the time to reach the middle grows with the
// thickness squared. Lesson 8's heat bench uses the same series with heat's
// much larger diffusivity.
//
// What it is for: feeling that twice as thick means far more than twice as
// long, because salt creeps in from the two faces and slows as it goes. Two
// slices are cut open side by side, to scale: when the thin one is half-salted
// to the middle, the thick one's middle has almost none, and that sight is what
// the guess is made from. Under the reader's slice, its saltiness from face to
// face; under the thin one, the hours each thickness needs (hidden until the
// guess).
// Goal 'through': after the guess, get the middle of a slice 2 cm or thicker
// to half the surface saltiness.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import type { Pt } from '../../../../models/diagram-art/src/lines';
import { fade } from '../../../../models/diagram-art/src/paint';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { blend } from '../../../../models/diagram-art/src/tone';
import { span } from '../../../../models/diagram-art/src/type';
import { COL, figure, guessFirst, slider } from './kit';
import { LOOK } from './look';

/** Salt's diffusion coefficient in wet plant tissue, m²/s (rough). */
export const D_SALT = 1e-9;

/** Concentration as a fraction of the surface's at x (m from the middle) in a slab L m thick after t s. */
export function slabConc(x: number, L: number, t: number, D = D_SALT): number {
  if (t <= 0) return Math.abs(x) >= L / 2 ? 1 : 0;
  let sum = 0;
  for (let n = 0; n < 60; n++) {
    const k = 2 * n + 1;
    const size = Math.exp((-k * k * Math.PI * Math.PI * D * t) / (L * L)) / k;
    sum += (n % 2 === 0 ? 1 : -1) * size * Math.cos((k * Math.PI * x) / L);
    if (size < 1e-9) break;
  }
  return Math.min(1, Math.max(0, 1 - (4 / Math.PI) * sum));
}

/** Seconds for the middle of a slab L m thick to reach half the surface concentration. */
export function halfTime(L: number, D = D_SALT): number {
  // The first term dominates by then: 1 − (4/π)e^(−a) = 0.5.
  const a = Math.log(8 / Math.PI);
  return (a * L * L) / (Math.PI * Math.PI * D);
}

const W = 400;
const H = 338;
/** Units to a centimeter, and the middle of the slice. */
const CM = 44;
/** The middles of the 1 cm slice, always there to compare with, and of the reader's. */
const THIN = 76;
const MID = 260;
const SLICE = { top: 58, bottom: 132 };
const PLOT = { x: MID - 2 * CM, y: 200, w: 4 * CM, h: 100 };
/** The slice's flesh, and salt in it: the pilot's blue-gray, deep enough to tell from the flesh. */
const FLESH = '#f1e8c6';
const BRINE = '#3f679a';
const { ink, soft } = LOOK;
const SALT = LOOK.deep(COL.salt);
const YOU = LOOK.deep(COL.you);
/** Seeds in the flesh, in centimeters from the middle and share of the height, so a thicker slice shows more of them. */
const SEEDS = Array.from({ length: 34 }, (_, i) => [((i * 0.618) % 1 - 0.5) * 4, 0.16 + 0.68 * ((i * 0.7549 + 0.2) % 1), (i * 47) % 180] as const);
/** Hours for the middle of each thickness to reach half. */
const NEEDS: Pt[] = Array.from({ length: 41 }, (_, i) => [i / 10, halfTime(i / 1000) / 3600]);
let count = 0;

/** Time in words: minutes under two hours, else hours. */
export function sayTime(s: number): string {
  const min = s / 60;
  if (min < 120) return `${Math.round(min)} min`;
  const h = min / 60;
  return h < 12 ? `${h.toFixed(1)} h` : `${Math.round(h)} h`;
}
const sayThick = (cm: number) => `${cm.toFixed(1)} cm (${(cm / 2.54).toFixed(2)} in)`;

export const saltBenchFigure = figure(['through'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  const id = `salted-${++count}`;
  const g = svg('g');
  let cm = 2;
  let min = 158;
  let opened = false;
  /** How much of the thickness curve has been drawn, 0 to 1. */
  let shown = 0;

  const across = axes(LOOK, { ...PLOT, across: { from: -2, to: 2, marks: [] }, up: { from: 0, to: 1, marks: [[0, '0%'], [0.5, '50%'], [1, '100%']] } });
  const hours = axes(LOOK, { x: 38, y: PLOT.y, w: 74, h: PLOT.h, across: { from: 0, to: 4, marks: [0, 2, [4, '4 cm']] }, up: { from: 0, to: 48, marks: [0, 24, 48] } });
  f.svg.append(...across.ground, ...hours.ground, g);

  /** A slice cut open, its middle at `at`, salt coming in by both faces. */
  const slice = (name: string, at: number, cm: number, mid: number): SVGElement[] => {
    const [x0, x1, y0, y1] = [at - (cm * CM) / 2, at + (cm * CM) / 2, SLICE.top, SLICE.bottom];
    const body = `M${x0},${y0} H${x1} V${y1} H${x0} Z`;
    const stops = Array.from({ length: 41 }, (_, i) => svg('stop', { offset: i / 40, 'stop-color': blend(FLESH, BRINE, 0.86 * slabConc((i / 40 - 0.5) * (cm / 100), cm / 100, min * 60)) }));
    const arrow = (x: number, way: number) => svg('path', { d: `M${x - way * 30},0 H${x - way * 11} m${-way * 6},-5 l${way * 6},5 l${-way * 6},5`, fill: 'none', stroke: SALT, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    const crystals = (x: number, way: number) => Array.from({ length: 9 }, (_, i) => svg('rect', { x: -2.6, y: -2.6, width: 5.2, height: 5.2, rx: 0.8, fill: '#ffffff', stroke: SALT, 'stroke-width': 0.9, transform: `translate(${x - way * (3.2 + (i % 2) * 2.4)} ${y0 + 5 + i * 8}) rotate(${(i * 31) % 60})` }));
    return [
      svg('linearGradient', { id: `${id}-${name}`, gradientUnits: 'userSpaceOnUse', x1: x0, y1: 0, x2: x1, y2: 0 }, ...stops),
      svg('path', { d: body, fill: fade('#26301a', 0.2), transform: 'translate(3 6)' }),
      svg('path', { d: body, fill: `url(#${id}-${name})` }),
      ...SEEDS.filter(([x]) => Math.abs(x) < cm / 2 - 0.08).map(([x, v, turn]) => svg('ellipse', { rx: 3, ry: 1.6, fill: '#a98a4e', opacity: 0.45, transform: `translate(${(at + x * CM).toFixed(1)} ${(y0 + v * (y1 - y0)).toFixed(1)}) rotate(${turn})` })),
      svg('path', { d: `M${x0},${y0} H${x1} M${x0},${y1} H${x1}`, stroke: '#4a2b4f', 'stroke-width': 4.5, 'stroke-linecap': 'round' }),
      svg('path', { d: `M${x0 + 2},${y0 - 1} H${x1 - 5}`, stroke: '#a883a8', 'stroke-width': 1.3, 'stroke-linecap': 'round' }),
      ...crystals(x0, 1), ...crystals(x1, -1),
      svg('g', { transform: `translate(0 ${(y0 + y1) / 2})` }, arrow(x0, 1), arrow(x1, -1)),
      ink(x0 - 24, (y0 + y1) / 2 + 20, 'salt', { anchor: 'middle', color: SALT }), ink(x1 + 24, (y0 + y1) / 2 + 20, 'salt', { anchor: 'middle', color: SALT }),
      svg('path', { d: `M${at},${y0 + 4} V${y1 - 4}`, stroke: fade(COL.ink, 0.6), 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }),
      svg('circle', { cx: at, cy: (y0 + y1) / 2, r: 3.4, fill: COL.ink }),
      span(x0, y1 + 12, x1, y1 + 12, COL.ink),
      ink(at, y1 + 29, `${Number(cm.toFixed(1))} cm: middle ${Math.round(mid * 100)}%`, { anchor: 'middle' }),
    ];
  };

  const paint = () => {
    const L = cm / 100;
    const s = min * 60;
    const mid = slabConc(0, L, s);
    const half = halfTime(L);
    const pts: Pt[] = Array.from({ length: 81 }, (_, i) => [(i / 80 - 0.5) * cm, slabConc((i / 80 - 0.5) * L, L, s)]);
    const curve = NEEDS.slice(0, Math.max(1, Math.round(shown * NEEDS.length)));
    const floor = PLOT.y + PLOT.h;
    const dash = (d: string, color: string) => svg('path', { d, fill: 'none', stroke: color, 'stroke-width': 1.2, 'stroke-dasharray': '4 4' });
    redraw(g,
      ink(14, 26, `Two slices, ${sayTime(s)} after salting`, { as: 'title' }),
      soft(W - 14, 26, 'to scale', { anchor: 'end' }),
      ...slice('thin', THIN, 1, slabConc(0, 0.01, s)), ...slice('mine', MID, cm, mid),
      // How salty, face to face, in line with the slice above.
      ink(MID, PLOT.y - 12, 'Saltiness, face to face', { anchor: 'middle' }),
      across.between(pts, pts.map(([x]) => [x, 0]), SALT, 0.2),
      dash(`M${PLOT.x},${across.Y(0.5)} H${PLOT.x + PLOT.w}`, SALT),
      ...[-1, 1].map((k) => svg('path', { d: `M${across.X((k * cm) / 2)},${PLOT.y} V${floor}`, stroke: COL.ink, 'stroke-width': 1.2 })),
      across.curve(pts, SALT, 2.8),
      across.dot(0, mid, COL.ink),
      soft(MID, floor + 18, 'middle', { anchor: 'middle' }),
      ...(cm > 1.7 ? [-1, 1].map((k) => soft(across.X((k * cm) / 2), floor + 18, 'face', { anchor: 'middle' })) : []),
      // The hours a middle needs to reach half, by thickness.
      ink(12, PLOT.y - 12, 'Hours to half'),
      ...(shown ? [hours.between([[0, 48], [4, 48]], [[0, 0], ...curve, [4, 48]], SALT, 0.14 * shown), hours.curve(curve, SALT, 2.6), soft(hours.X(0.25), PLOT.y + 32, 'enough', { color: SALT })] : []),
      dash(`M${hours.X(cm)},${floor} V${hours.Y(min / 60)} H${hours.X(0)}`, YOU),
      hours.dot(cm, min / 60, COL.you, 5),
    );
    const times = half / halfTime(0.01);
    f.readout.textContent = `The middle of the ${Number(cm.toFixed(1))} cm slice has ${Math.round(mid * 100)}% of the salt at its faces. It reaches half after about ${sayTime(half)}${Math.abs(times - 1) < 0.08 ? '' : `, ${times < 1 ? times.toFixed(1) : Math.round(times)} times as long as the 1 cm slice`}. Double any thickness and the wait is four times as long.`;
    if (opened && cm >= 2 && mid >= 0.5) t.done();
  };

  const sT = slider('Thickness', { min: 0.5, max: 4, step: 0.1, value: cm, show: sayThick, onInput: (v) => { cm = v; paint(); }, color: 'crunch' });
  const sM = slider('Time after salting', { min: 5, max: 2880, step: 1, value: min, scale: 'log', show: (v) => sayTime(v * 60), onInput: (v) => { min = v; paint(); }, color: 'you' });
  f.controls.append(sT.node, sM.node);
  paint();
  const reveal = glide((k) => { shown = k; paint(); }, 0.9);
  guessFirst(t, f, {
    ask: 'After about 2½ hours the middle of the thin slice is half as salty as its faces. Look at how far the salt has crept into the thick one. How long will its middle need?',
    options: ['Only a little longer than the thin slice', 'Twice as long, for twice the thickness', 'Much more than twice as long'],
    answer: 2,
    version: 2,
    why: [
      'After 2½ hours its middle has hardly any salt at all.',
      'By twice the time its middle would still be well short of half: the salt has farther to wander, and it spreads more slowly the deeper it gets.',
      'The salt has twice as far to wander, and it spreads more slowly the deeper it gets.',
    ],
    sliders: [sT, sM],
    after: () => { opened = true; reveal(); },
  });
  return f.node;
});
