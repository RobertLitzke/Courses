// Lesson 5: the gold pan. A pan of stream gravel is swirled under water and
// the lightest grains wash over the lip first. Each grain settles back into
// the pan at a rate set by its excess density over water (specific gravity
// minus 1) and its shape (a flake of mica settles slowly, like a leaf); a
// swirl of a given strength carries off every grain that settles more slowly
// than the swirl can lift. Specific gravities are the usual values: quartz
// 2.65, feldspar 2.6, mica 2.9 (as a flake), garnet 4.0, magnetite 5.2, gold
// 17 (natural gold, with some silver). The heavy grains left behind are the
// "black sand" and any gold.
// Goal 'pan': after the guess, wash the light grains out and keep the gold.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { label, redraw } from 'didactics/draw';
import { COL, figure, frame, guessFirst, slider } from './kit';

export interface Grain { kind: string; sg: number; flat: boolean; r: number; x: number; y: number }

export const PAN_MINERALS: readonly { kind: string; sg: number; flat: boolean; color: string; share: number }[] = [
  { kind: 'quartz', sg: 2.65, flat: false, color: COL.quartz, share: 0.45 },
  { kind: 'feldspar', sg: 2.6, flat: false, color: COL.feldspar, share: 0.25 },
  { kind: 'mica', sg: 2.9, flat: true, color: '#c9a64a', share: 0.1 },
  { kind: 'garnet', sg: 4.0, flat: false, color: COL.garnet, share: 0.07 },
  { kind: 'magnetite', sg: 5.2, flat: false, color: '#1c1c1e', share: 0.1 },
  { kind: 'gold', sg: 17, flat: true, color: '#e0b030', share: 0.03 },
];

/** How readily a grain settles back into the pan: excess density over water, much less for a flake. */
export const settling = (g: { sg: number; flat: boolean }) => (g.sg - 1) * (g.flat ? 0.45 : 1);

/** Whether a swirl of strength `s` (0 to 10) has carried the grain over the lip. */
export const washedOut = (g: { sg: number; flat: boolean }, s: number) => settling(g) < s * 0.75;

export function gravel(n = 140, seed = 21): Grain[] {
  const rng = makeRng(seed);
  const out: Grain[] = [];
  for (const m of PAN_MINERALS) {
    const k = Math.max(3, Math.round(n * m.share));
    for (let i = 0; i < k; i++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * 0.95;
      out.push({ kind: m.kind, sg: m.sg, flat: m.flat, r: m.kind === 'gold' ? 2.2 : 2.5 + rng() * 2, x: Math.cos(a) * d, y: Math.sin(a) * d });
    }
  }
  return out;
}

const W = 400;
const H = 210;

export const panFigure = figure(['pan'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  const grains = gravel();
  let swirl = 0;
  let open = false;
  const colour = (k: string) => PAN_MINERALS.find((m) => m.kind === k)!.color;

  const paint = () => {
    const left = grains.filter((q) => !washedOut(q, swirl));
    // Heavy grains gather toward the bottom of the tilted pan as the light ones go.
    const gather = Math.min(1, swirl / 8);
    const parts: SVGElement[] = [
      svg('ellipse', { cx: 140, cy: 115, rx: 120, ry: 80, fill: '#5a5f66', stroke: COL.ink, 'stroke-width': 2 }),
      svg('ellipse', { cx: 140, cy: 115, rx: 105, ry: 68, fill: '#6d737a' }),
      svg('ellipse', { cx: 140, cy: 115, rx: 105, ry: 68, fill: COL.water, opacity: 0.25 }),
    ];
    for (const q of left) {
      const heavy = settling(q) > 2.5;
      const x = 140 + q.x * 95 * (heavy ? 1 - gather * 0.6 : 1);
      const y = 115 + q.y * 58 * (heavy ? 1 - gather * 0.6 : 1) + (heavy ? gather * 30 : 0);
      parts.push(q.flat
        ? svg('ellipse', { cx: x, cy: y, rx: q.r * 1.3, ry: q.r * 0.6, fill: colour(q.kind), stroke: 'rgba(0,0,0,0.3)', 'stroke-width': 0.5 })
        : svg('circle', { cx: x, cy: y, r: q.r, fill: colour(q.kind), stroke: 'rgba(0,0,0,0.3)', 'stroke-width': 0.5 }));
    }
    // A tally of what is left.
    PAN_MINERALS.forEach((m, i) => {
      const n = left.filter((q) => q.kind === m.kind).length;
      const all = grains.filter((q) => q.kind === m.kind).length;
      const y = 40 + i * 26;
      parts.push(svg('circle', { cx: 290, cy: y - 4, r: 5, fill: m.color, stroke: COL.ink, 'stroke-width': 0.5 }),
        label(300, y, `${m.kind}`, { size: 'small' }),
        label(392, y, `${n} of ${all}`, { size: 'small', anchor: 'end', soft: n === 0 }),
        label(300, y + 11, `specific gravity ${m.sg}`, { size: 'small', soft: true }));
    });
    redraw(g, ...parts);
    if (!open) return;
    const lightLeft = left.some((q) => ['quartz', 'feldspar', 'mica'].includes(q.kind));
    const goldLeft = left.some((q) => q.kind === 'gold');
    f.readout.textContent = swirl === 0
      ? 'A pan of stream gravel under water. Swirl it harder and harder.'
      : !goldLeft
        ? 'Too hard: the swirl has thrown the gold out with the rest. Ease off.'
        : lightLeft
          ? `The ${left.some((q) => q.kind === 'mica') ? 'mica flakes and ' : ''}light grains are going over the lip first, whatever their size. Keep going.`
          : left.some((q) => q.kind === 'garnet') ? 'Only the heavy grains are left: black magnetite sand, red garnet, and the flecks of gold that stay put under it all.' : 'Black sand and gold. Swirl much harder and even the gold goes.';
    if (!lightLeft && goldLeft) t.done();
  };

  const s = slider('Swirl', { min: 0, max: 10, step: 0.5, value: 0, show: (v) => (v === 0 ? 'still' : v < 3 ? 'gentle' : v < 6 ? 'steady' : v < 9 ? 'hard' : 'violent'), onInput: (v) => { swirl = v; paint(); }, color: 'water' });
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'A pan of gravel is swirled under water until most of it has gone over the lip. Which grains are left?',
    options: ['The biggest grains', 'The grains heaviest for their size', 'The roundest grains'],
    answer: 1,
    why: ['Size matters less than density: a big quartz grain goes before a small speck of gold.', 'Grains that are dense for their size settle fastest and stay in the pan.', 'Shape matters, but only a little next to density.'],
    sliders: [s],
    after: () => { open = true; paint(); },
  });
  return f.node;
});
