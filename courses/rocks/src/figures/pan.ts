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
import { redraw } from 'didactics/draw';
import { COL, figure, guessFirst, slider } from './kit';
import { frame, ink, soft } from './art';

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
const H = 244;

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
    const [cx, cy] = [118, 128];
    const parts: SVGElement[] = [
      ink(12, 24, 'In the pan', { as: 'title' }),
      svg('ellipse', { cx, cy: cy + 10, rx: 110, ry: 84, fill: COL.ink, opacity: 0.2 }),
      svg('ellipse', { cx, cy, rx: 109, ry: 86, fill: '#454b55' }),
      svg('ellipse', { cx, cy: cy - 1, rx: 104, ry: 81, fill: '#7d868f' }),
      svg('ellipse', { cx, cy: cy + 2, rx: 95, ry: 71, fill: '#4f6d85' }),
      svg('ellipse', { cx, cy: cy + 8, rx: 78, ry: 55, fill: '#5d7f98' }),
      // The swirl, stronger with the slider.
      ...[0, 1, 2].map((i) => svg('path', { d: `M${cx - 84 + i * 16},${cy - 8 + i * 6} A${84 - i * 16},${58 - i * 11} 0 0 1 ${cx + 40 - i * 8},${cy - 48 + i * 10}`, fill: 'none', stroke: '#d8ecf5', 'stroke-width': 1 + swirl * 0.25, 'stroke-linecap': 'round', opacity: swirl ? 0.15 + swirl * 0.04 : 0 })),
    ];
    for (const q of left) {
      const heavy = settling(q) > 2.5;
      const x = cx + q.x * 82 * (heavy ? 1 - gather * 0.6 : 1);
      const y = cy + 4 + q.y * 58 * (heavy ? 1 - gather * 0.6 : 1) + (heavy ? gather * 30 : 0);
      const [rx, ry] = q.flat ? [q.r * 1.5, q.r * 0.75] : [q.r * 1.1, q.r];
      parts.push(svg('ellipse', { cx: x + 0.8, cy: y + 1.2, rx, ry, fill: '#14202b', opacity: 0.4 }), svg('ellipse', { cx: x, cy: y, rx, ry, fill: colour(q.kind) }));
    }
    // What is left of each, in order of density: the light rows empty first.
    parts.push(ink(244, 24, 'left in the pan', { as: 'title' }), soft(244, 41, 'times as dense as water', { as: 'note' }));
    [...PAN_MINERALS].sort((a, b) => a.sg - b.sg).forEach((m, i) => {
      const n = left.filter((q) => q.kind === m.kind).length;
      const all = grains.filter((q) => q.kind === m.kind).length;
      const y = 62 + i * 31;
      parts.push(
        svg('circle', { cx: 250, cy: y - 4, r: 5.5, fill: m.color, stroke: COL.ink, 'stroke-width': 0.7 }),
        ink(261, y, m.kind, { color: n ? COL.ink : COL.soft }), soft(388, y, `${m.sg}`, { anchor: 'end' }),
        svg('rect', { x: 244, y: y + 6, width: 144, height: 7, rx: 3.5, fill: COL.ink, opacity: 0.12 }),
        ...(n ? [svg('rect', { x: 244, y: y + 6, width: Math.max(5, (144 * n) / all), height: 7, rx: 3.5, fill: m.kind === 'quartz' ? '#8e979e' : m.color })] : []));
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
          : left.some((q) => q.kind === 'garnet') ? 'Only the heavy grains are left: black magnetite sand, red garnet, and the flecks of gold that stay put under it all.' : !left.some((q) => q.kind === 'magnetite') ? 'Only the gold is left. Swirl much harder and even that goes.' : 'Black sand and gold. Swirl much harder and even the gold goes.';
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
