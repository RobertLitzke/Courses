// Branch M1, A spore print and a microscope: spore prints of four colors,
// and measuring spores to tell two lookalike mushrooms apart.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, slider } from './kit';
import { INK, LOOK, spores } from './look';
import { spore } from './pieces';

const W = 400;

/** Two lookalike species: mean spore length and spread, in micrometers. */
export const LOOKALIKES = [
  { name: 'Species A', mean: 8.2, sd: 0.8 },
  { name: 'Species B', mean: 8.7, sd: 0.8 },
] as const;

const rnd = (i: number, salt: number) => {
  const s = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** The first `n` spores measured from the unknown mushroom (really species B), in micrometers. */
export function measured(n: number): number[] {
  const b = LOOKALIKES[1];
  return Array.from({ length: n }, (_, i) => {
    const u = Math.max(1e-6, rnd(i, 9));
    const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd(i, 109));
    return Math.round((b.mean + b.sd * z) * 10) / 10;
  });
}

/** Mean of the spores measured and the half-width of a rough 95% range for that mean. */
export function meanRange(xs: number[]): { mean: number; half: number } {
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  return { mean, half: (2 * 0.8) / Math.sqrt(xs.length) };
}

/** Which species the measured mean points to, or null while the range still covers both. */
export function verdict(xs: number[]): number | null {
  if (!xs.length) return null;
  const { mean, half } = meanRange(xs);
  const fits = LOOKALIKES.map((s) => Math.abs(s.mean - mean) <= half);
  return fits[0] === fits[1] ? null : fits[0] ? 0 : 1;
}

export const sporeSizeFigure = figure(['measured'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 4);
  const g = svg('g');
  f.svg.append(g);
  let n = 1;
  const paint = () => {
    const xs = measured(n);
    const { mean, half } = meanRange(xs);
    const show = open();
    const v = verdict(xs);
    const ax = axes(LOOK, { x: 12, y: 30, w: 376, h: 178, across: { from: 5, to: 13, marks: [5, 7, 9, 11, 13], name: 'spore length, micrometers' }, up: { from: 0, to: 1, marks: [] } });
    const tones = [COL.food, COL.matB];
    // Each spore stands on the scale at its length, stacked where lengths repeat.
    const stack = new Map<number, number>();
    const pile = xs.map((x) => { const k = Math.round(x * 5) / 5; const h = stack.get(k) ?? 0; stack.set(k, h + 1); return spore(ax.X(k), 202 - h * 9.6, 4.4, 4.2); });
    redraw(g,
      ...ax.ground,
      LOOK.ink(12, 20, n === 1 ? '1 spore measured' : `${n} spores measured`, { as: 'title' }),
      ...(show ? [LOOK.ink(388, 20, v === null ? 'could be either' : `it is ${LOOKALIKES[v].name}`, { as: 'title', anchor: 'end' })] : []),
      ...LOOKALIKES.flatMap((s, i) => {
        const y = 46 + i * 24;
        const c = LOOK.deep(tones[i]);
        const ruled = show && v !== null && v !== i;
        return [
          svg('rect', { x: ax.X(s.mean - 2 * s.sd), y: y - 7, width: ax.X(s.mean + 2 * s.sd) - ax.X(s.mean - 2 * s.sd), height: 14, rx: 4, fill: tones[i], opacity: ruled ? 0.15 : 0.4 }),
          line(ax.X(s.mean), y - 9, ax.X(s.mean), 208, c, 1.4, { 'stroke-dasharray': '4 3', opacity: ruled ? 0.5 : 1 }), line(ax.X(s.mean), y - 9, ax.X(s.mean), y + 9, c, 3),
          LOOK.ink(ax.X(s.mean - 2 * s.sd) - 7, y + 4, s.name, { anchor: 'end', color: c }),
          ...(i ? [] : [LOOK.soft(ax.X(s.mean + 2 * s.sd) + 10, y + 4, 'line: its mean')]),
        ];
      }),
      // How far off the mean of these spores could still be.
      svg('rect', { x: Math.max(12, ax.X(mean - half)), y: 100, width: ax.X(mean + half) - ax.X(mean - half), height: 14, rx: 4, fill: INK.ink, opacity: 0.28 }),
      line(ax.X(mean), 96, ax.X(mean), 118, INK.ink, 3),
      LOOK.ink(ax.X(mean + half) + 8, 111, `mean ${mean.toFixed(1)} ± ${half.toFixed(1)}`, { edge: LOOK.paper[0] }),
      ...pile,
    );
    if (!open()) return;
    f.readout.textContent = n < 4
      ? 'One spore, or a few, could belong to either species: their sizes overlap. The grey bar is how far the true mean could be from the mean measured so far.'
      : v === null
        ? 'The range for the mean is narrowing, but it still overlaps both species.'
        : `With ${n} spores the mean is pinned down closely enough to rule out species A, even though single spores of the two overlap.`;
    if (n >= 20) t.done();
  };
  const ns = slider('Spores measured', 1, 40, 1, n, (v) => `${v}`, (v) => { n = v; paint(); }, 'spore');
  f.controls.append(ns.node);
  const open = guessFirst(t, f, {
    ask: 'Two lookalike mushrooms differ slightly in spore size. How many spores should you measure to tell which one you have?',
    options: ['Twenty or more', 'One good one', 'Every spore on the slide'],
    answer: 0,
    sliders: [ns],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Spore prints (still) ----------------------------------------------------------------

export const printsStill = () => {
  const s = LOOK.still(W, 304);
  const R = 46;
  const PAPERS = ['#fffaf4', '#231b1f'] as const;
  const prints = [
    { x: 105, y: 78, tone: '#d99bab', gills: 26, text: 'pink', on: 0 },
    { x: 105, y: 202, tone: '#8a4f22', gills: 34, text: 'rusty brown', on: 0 },
    { x: 295, y: 78, tone: '#fbf5ea', gills: 30, text: 'white', on: 1 },
    { x: 295, y: 202, tone: '#a5a45c', gills: 0, text: 'olive brown, from pores', on: 1 },
  ] as const;
  // Spores fall straight down, so the print has a line under every gap between gills, or a dot under every pore.
  const print = (p: (typeof prints)[number], i: number) => {
    const tone = (x: number, y: number) => {
      const d = Math.hypot(x - p.x, y - p.y);
      if (d > R || d < 6) return 0;
      if (!p.gills) { const row = Math.round((y - p.y) / 7); const shift = row % 2 ? 3.8 : 0; const nx = Math.round((x - p.x - shift) / 7.6) * 7.6 + shift; return Math.hypot(x - p.x - nx, y - p.y - row * 7) < 2.4 ? 1 : 0.03; }
      const a = Math.atan2(y - p.y, x - p.x);
      // Shorter gills fit in between the long ones toward the rim.
      const lines = p.gills * (d > R * 0.52 ? 2 : 1);
      return Math.cos(a * lines) > 0.1 ? 0.95 : 0.05;
    };
    const d = spores([p.x - R, p.y - R, 2 * R, 2 * R], tone, 1.25, 11 + i).map(([x, y]) => `M${x.toFixed(1)},${y.toFixed(1)}h0`).join('');
    return svg('path', { d, stroke: p.tone, 'stroke-width': 1.35, 'stroke-linecap': 'round', fill: 'none' });
  };
  s.svg.append(
    svg('rect', { x: 14, y: 13, width: 184, height: 266, rx: 3, fill: INK.ink, opacity: 0.14 }), svg('rect', { x: 206, y: 13, width: 184, height: 266, rx: 3, fill: INK.ink, opacity: 0.14 }),
    svg('rect', { x: 12, y: 10, width: 184, height: 266, rx: 3, fill: PAPERS[0] }), svg('rect', { x: 204, y: 10, width: 184, height: 266, rx: 3, fill: PAPERS[1] }),
    ...prints.map(print),
    ...prints.map((p) => (p.on ? LOOK.cream : LOOK.ink)(p.x, p.y + R + 17, p.text, { anchor: 'middle' })),
    LOOK.soft(105, 295, 'white paper', { anchor: 'middle' }), LOOK.soft(295, 295, 'black paper', { anchor: 'middle' }),
  );
  return { node: s.node };
};
