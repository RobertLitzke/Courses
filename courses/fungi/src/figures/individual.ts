// Lesson 14, How big is one fungus?: the pairing test in a dish (a still), and
// a map of samples from a forest, grouped into individuals by how many genetic
// markers are compared.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { span } from '../../../../models/diagram-art/src/type';
import { figure, guessFirst, slider } from './kit';
import { INK, LOOK, stipple } from './look';
import { net } from './pieces';

const W = 400;

// ---- The pairing test (still) ------------------------------------------------------------------------

export const pairingStill = () => {
  const s = LOOK.still(W, 246);
  const cy = 122;
  const dish = (cx: number, same: boolean): SVGElement[] => {
    const id = `fungi-pair-${same ? 'one' : 'two'}`;
    const half = (k: number) => {
      const x = cx + k * 28;
      const n = net(x, cy, { from: 0, to: Math.PI * 2, threads: 26, reach: () => 42, seed: same ? 31 + k : 41 + k });
      const color = same || k < 0 ? '#a8854a' : '#7f6a58';
      // Two strangers stop at the line between them; one individual's threads carry on across it.
      return svg('g', { 'clip-path': `url(#${id}${same ? '' : k})` },
        svg('circle', { cx: x, cy, r: 50, fill: same || k < 0 ? '#efdcb6' : '#dcccb8', opacity: 0.9 }),
        svg('path', { d: n.fine, stroke: color, 'stroke-width': 0.8, fill: 'none', opacity: 0.8 }), svg('path', { d: n.main, stroke: color, 'stroke-width': 1.3, fill: 'none' }),
        svg('circle', { cx: x, cy, r: 6, fill: color }));
    };
    const clip = (name: string, x: number, w: number) => svg('clipPath', { id: name }, svg('rect', { x, y: cy - 60, width: w, height: 120 }));
    return [
      svg('defs', {}, ...(same ? [clip(id, cx - 94, 188)] : [clip(`${id}-1`, cx - 94, 93), clip(`${id}1`, cx + 1, 93)])),
      svg('circle', { cx: cx + 2, cy: cy + 4, r: 83, fill: INK.ink, opacity: 0.1 }),
      svg('circle', { cx, cy, r: 82, fill: '#fffaf2', stroke: '#bfa79f', 'stroke-width': 2 }),
      half(-1), half(1),
      ...(same ? [] : [svg('path', { d: `M${cx},${cy - 43} q-3,14 1,28 t-1,30 t0,28`, stroke: '#4a2b22', 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }), stipple([cx - 8, cy - 42, 16, 84], () => 0.6, '#4a2b22', { size: 1.4, gap: 2.4, opacity: 0.7 })]),
    ];
  };
  s.svg.append(...dish(101, true), ...dish(299, false),
    LOOK.ink(101, 28, 'Same individual', { as: 'title', anchor: 'middle' }), LOOK.ink(299, 28, 'Two individuals', { as: 'title', anchor: 'middle' }),
    LOOK.ink(101, 222, 'the threads fuse', { anchor: 'middle' }), LOOK.soft(101, 237, 'and make one colony', { anchor: 'middle' }),
    LOOK.ink(299, 222, 'a dark line where they meet', { anchor: 'middle' }), LOOK.soft(299, 237, 'threads that touched died', { anchor: 'middle' }));
  return { node: s.node };
};

// ---- The forest map -----------------------------------------------------------------------------------

/** Five individuals and their versions at eight genetic markers. A is the giant. */
export const GENOTYPES: Record<string, readonly number[]> = {
  A: [1, 1, 1, 1, 1, 1, 1, 1],
  B: [1, 2, 1, 1, 2, 1, 1, 2],
  C: [1, 1, 2, 1, 1, 1, 2, 1],
  D: [2, 1, 1, 1, 1, 2, 1, 1],
  E: [1, 1, 1, 2, 1, 1, 1, 1],
};

/** Where each individual is: which one, if any, a sample at grid cell (i, j) of a 10 by 8 grid finds. */
export function owner(i: number, j: number): string | null {
  const dx = (i - 4.6) / 3.6;
  const dy = (j - 3.8) / 2.6;
  if (dx * dx + dy * dy < 1) return 'A';
  if (i <= 1 && j <= 2) return 'B';
  if (i >= 8 && j <= 1) return 'C';
  if (i >= 8 && j >= 6) return 'D';
  if (i <= 1 && j >= 6) return 'E';
  return null;
}

export interface Sample { i: number; j: number; who: string }

export const SAMPLES: readonly Sample[] = (() => {
  const out: Sample[] = [];
  for (let j = 0; j < 8; j++) for (let i = 0; i < 10; i++) {
    const who = owner(i, j);
    if (who && (i * 7 + j * 3) % 5 !== 0) out.push({ i, j, who });
  }
  return out;
})();

/** Group the samples by identical genotype over the first `n` markers; returns a group key per sample. */
export function groups(n: number): string[] {
  return SAMPLES.map((s) => GENOTYPES[s.who].slice(0, n).join(''));
}

const PALETTE = ['#a8643a', '#3f9a9a', '#7a4e8a', '#c98a2e', '#5f8f4a'];

export const mapFigure = figure(['markers'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 4);
  const g = svg('g');
  f.svg.append(g);
  let n = 1;
  let sawOne = false;
  const cell = 21;
  const [x0, y0] = [22, 48];
  const paint = () => {
    const keys = groups(n);
    const many = (k: string) => keys.filter((x) => x === k).length;
    const order = [...new Set(keys)].sort((a, b) => many(b) - many(a));
    const color = (k: string) => PALETTE[order.indexOf(k) % PALETTE.length];
    const giant = many(order[0]);
    const truth = SAMPLES.filter((s) => s.who === 'A').length;
    redraw(g,
      LOOK.ink(12, 24, 'The forest, from above'),
      svg('rect', { x: 10, y: 34, width: 214, height: 174, rx: 6, fill: '#cfd8b4' }),
      stipple([12, 36, 210, 170], () => 0.3, '#4d6b35', { size: 1.6, gap: 6, seed: 3, opacity: 0.4 }),
      ...SAMPLES.flatMap((s, k) => {
        const [x, y] = [x0 + s.i * cell, y0 + s.j * cell];
        return [svg('circle', { cx: x, cy: y, r: 8.6, fill: color(keys[k]), stroke: '#fffaf2', 'stroke-width': 1.2 }), LOOK.cream(x, y + 4.2, `${order.indexOf(keys[k]) + 1}`, { anchor: 'middle', color: '#ffffff' })];
      }),
      span(x0, 222, x0 + cell * 5, 222, INK.ink), LOOK.soft(x0 + cell * 5 + 8, 226, '300 m'),
      LOOK.soft(12, 250, 'each dot a sample from a root or stump'),
      // What tells the groups apart: the version each carries at every marker compared.
      LOOK.ink(236, 42, `${order.length}`, { as: 'figure' }), LOOK.ink(260, 42, order.length === 1 ? 'individual seen' : 'individuals seen'),
      LOOK.soft(236, 62, n === 1 ? 'version at 1 marker' : `versions at ${n} markers`),
      ...order.flatMap((k, i) => {
        const y = 82 + i * 28;
        return [
          svg('circle', { cx: 244, cy: y, r: 8.6, fill: color(k) }), LOOK.cream(244, y + 4.2, `${i + 1}`, { anchor: 'middle', color: '#ffffff' }),
          ...[...k].map((v, m) => svg('rect', { x: 259 + m * 11.6, y: y - 7, width: 9.4, height: 14, rx: 2, fill: v === '1' ? '#fffaf2' : INK.ink, stroke: INK.ink, 'stroke-width': 1.1 })),
          LOOK.ink(388, y + 4, `${many(k)}`, { anchor: 'end' }),
        ];
      }),
      ...(order.length < 5 ? [LOOK.soft(388, 82 + order.length * 28, 'samples', { anchor: 'end' })] : [LOOK.soft(388, 221, 'samples', { anchor: 'end' })]),
    );
    if (!open()) return;
    if (n >= 5) sawOne = true;
    f.readout.textContent = n === 1
      ? `Compared at one marker, ${giant} samples look alike. But many unrelated fungi share a version of any one gene, so this proves little.`
      : giant > truth
        ? `With ${n} markers some neighbors split off, but the largest group still holds samples from more than one fungus. Compare more.`
        : `With ${n} markers every neighbor has split off, and ${giant} samples still match at every one: a single fungus spread across the middle of the forest.`;
    if (sawOne) t.done();
  };
  const ms = slider('Markers compared', 1, 8, 1, n, (v) => `${v}`, (v) => { n = v; paint(); }, 'hypha');
  f.controls.append(ms.node);
  const open = guessFirst(t, f, {
    ask: 'Fungus samples from all over a forest have the same version of one gene. Are they one individual?',
    options: ['Not necessarily', 'Yes, certainly'],
    answer: 0,
    sliders: [ms],
    after: () => paint(),
  });
  paint();
  return f.node;
});
