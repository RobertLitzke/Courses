// Branch L3, Gardens in the canopy: how the nitrogen-fixing lettuce lichen
// builds up in a Douglas-fir forest as it ages, with and without old trees
// left standing when the forest was cut.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, slider, toggles } from './kit';
import { INK, LOOK } from './look';
import { floor, notes } from './pieces';

const W = 400;
const AGES = 500;

/** Tonnes of nitrogen-fixing lichen per hectare in the canopy of a forest `age` years old. A model. */
export function lichenMass(age: number, kept: boolean): number {
  const mid = kept ? 90 : 170;
  return 1.6 / (1 + Math.exp(-(age - mid) / 28));
}

/** Kilograms of nitrogen added per hectare per year by that lichen. */
export const nitrogenAdded = (tonnes: number) => 2.5 * tonnes;

/** A Douglas-fir `h` tall standing on (x, y), with `clumps` of lettuce lichen in its crown. */
function fir(x: number, y: number, h: number, clumps: number, old: boolean): SVGElement {
  const w = Math.max(6, h * (old ? 0.17 : 0.15));
  const from = h * (old ? 0.36 : 0.16);
  const tiers = Math.max(3, Math.round(h / 17));
  const step = (h - from) / tiers;
  const at = (k: number) => y - from - (k + 0.5) * step;
  const wide = (k: number) => w * (old ? 1 - 0.75 * (k / tiers) ** 1.6 : 1 - k / tiers) * (0.9 + 0.16 * ((k * 7) % 3));
  return svg('g', {},
    svg('path', { d: `M${x - (old ? 4 : 2)},${y + 2} L${x - 1},${y - h} h2 L${x + (old ? 4 : 2)},${y + 2} Z`, fill: old ? '#7a5a45' : COL.wood }),
    ...Array.from({ length: tiers }, (_, k) => svg('path', { d: `M${x},${at(k) - step * 1.05} L${x - wide(k)},${at(k) + step * 0.55} Q${x},${at(k) + step * 0.15} ${x + wide(k)},${at(k) + step * 0.55} Z`, fill: old ? '#3a6149' : '#5b8a62' })),
    // The lichen lies along the branches, pale green and leafy.
    ...Array.from({ length: clumps }, (_, i) => { const k = (i * 5) % tiers; const side = i % 2 ? 1 : -1; const cx = x + side * wide(k) * (0.3 + 0.5 * ((i * 0.37) % 1)); return svg('path', { d: `M${(cx - 4.5).toFixed(1)},${(at(k) + step * 0.3).toFixed(1)} q2,-5 4.5,-2 q3,-4 5,1 q-1,5 -5,3 q-4,2 -4.5,-2Z`, fill: '#cfe39a', stroke: '#7f9c52', 'stroke-width': 0.7 }); }));
}

export const canopyFigure = figure(['old'], (_ctx, t) => {
  const f = LOOK.frame(W, 270, 3);
  const g = svg('g');
  f.svg.append(g);
  let age = 40;
  let kept = false;
  let sawOld = false;
  let sawKept = false;
  let tried = false;
  const ground = 214;
  const paint = () => {
    if (kept) tried = true;
    const show = open();
    const m = lichenMass(age, kept);
    const n = nitrogenAdded(m);
    const h = 24 + 142 * (1 - Math.exp(-age / 120));
    const ax = axes(LOOK, { x: 232, y: 54, w: 144, h: 128, across: { from: 0, to: AGES, marks: [0, 100, 250, 500], name: 'forest age, years' }, up: { from: 0, to: 1.8, marks: [0, 0.5, 1, 1.5] } });
    const run = (k: boolean) => Array.from({ length: 101 }, (_, i) => [i * 5, lichenMass(i * 5, k)] as const);
    const green = LOOK.deep(COL.leaf);
    const xs = [26, 54, 82, 110, 138, 166];
    redraw(g,
      ...floor(ground, 14, 10, 176),
      ...xs.map((x, i) => { const old = kept && (i === 1 || i === 4); return fir(x, ground, old ? Math.max(h, 164) : h * (0.93 + 0.07 * Math.sin(i * 2.6)), show ? Math.round((old ? 1.6 : m) * 7) : 0, old || age > 180); }),
      LOOK.ink(98, 24, `a forest ${age} years old`, { anchor: 'middle' }),
      LOOK.soft(98, ground + 32, kept ? 'two old trees were left' : 'cut bare, then replanted', { anchor: 'middle' }),
      LOOK.ink(210, 22, 'lettuce lichen,', { color: green }), LOOK.soft(210, 37, 'tonnes in each hectare'),
      ...ax.ground,
      ...(show ? [
        ...(tried ? [ax.curve(run(!kept), INK.soft, 1.6, '5 4')] : []),
        ax.curve(run(kept), green, 2.6), ax.dot(age, m, COL.cap, 6),
        LOOK.ink(210, 240, `nitrogen added: ${n.toFixed(1)} kg`), LOOK.soft(210, 255, 'a hectare each year'),
        ...(tried ? [LOOK.soft(374, 176, kept ? 'dashed: cut bare' : 'dashed: old trees left', { anchor: 'end' })] : []),
      ] : notes(304, 108, ['when is it', 'common again?'], { anchor: 'middle' })),
      ...(show && m > 0.12 ? [svg('path', { d: 'M15,257 q2,-5 4.5,-2 q3,-4 5,1 q-1,5 -5,3 q-4,2 -4.5,-2Z', fill: '#cfe39a', stroke: '#7f9c52' }), LOOK.soft(30, 260, 'lettuce lichen')] : []),
    );
    if (!open()) return;
    if (!kept && age >= 250) sawOld = true;
    if (kept && age <= 120) sawKept = true;
    f.readout.textContent = m < 0.2
      ? 'A young plantation: the trees grow fast, but almost no lettuce lichen lives in them yet.'
      : m > 1.2
        ? 'An old forest: lichens drape the upper branches, a tonne or more on every hectare, adding nitrogen as they fall and rot.'
        : kept
          ? 'With a few old trees left standing, the lichen spreads from them into the young trees far sooner.'
          : 'The lichen is arriving, slowly. Its pieces travel only a short way, and it needs the steady damp of an older canopy.';
    if (sawOld && sawKept) t.done();
  };
  const as = slider('Forest age', 0, AGES, 5, age, (v) => `${v} years`, (v) => { age = v; paint(); }, 'leaf');
  const kt = toggles(['Old trees left standing when cut'], [false], (v) => { kept = v[0]; paint(); });
  f.controls.append(kt.node, as.node);
  const open = guessFirst(t, f, {
    ask: 'A Douglas-fir forest is clear-cut and replanted. Roughly how old will it be before lettuce lichens are common in it again?',
    options: ['Well over a century', 'About ten years', 'About thirty years'],
    answer: 0,
    sliders: [as],
    buttons: kt.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});
