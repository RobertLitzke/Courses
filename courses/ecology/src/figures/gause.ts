// Lesson 6, Gause's bottles: two species on one food, and MacArthur's
// warblers sharing a spruce.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { block, chart, deep, para, path, rule, spot, thread } from './chart';
import { COL, figure, guessFirst, player, rk4, slider, toggles } from './kit';
import { LOOK } from './look';
import { shape } from './shapes';

const W = 400;

export interface Pair {
  /** How much the two kinds' diets overlap, 0 to 1: how much each crowds the other, compared with its own kind. */
  overlap: number;
  /** Conditions swing back and forth, favouring each kind in turn. */
  swings: boolean;
  /** Only one kind in the tube: 'a', 'b', or both when absent. */
  alone?: 'a' | 'b';
}

/** Two kinds of Paramecium in a tube, by day, from 2 of each: A grows faster and packs more in on the shared food. */
export function tube(p: Pair, days: number): number[][] {
  const dt = 0.02;
  const out: number[][] = [];
  let y = [p.alone === 'b' ? 0 : 2, p.alone === 'a' ? 0 : 2];
  for (let i = 0; i <= days / dt; i++) {
    if (i % 5 === 0) out.push(y);
    const t = i * dt;
    const swing = p.swings ? 0.45 * Math.sin((2 * Math.PI * t) / 6) : 0;
    const ka = 200 * (1 + swing);
    const kb = 150 * (1 - swing);
    y = rk4(([a, b]) => [
      1.1 * a * (1 - (a + p.overlap * b) / ka),
      0.8 * b * (1 - (b + p.overlap * a) / kb),
    ], y, dt).map((v) => Math.max(0, v));
  }
  return out;
}

/** Places for the cells in the drop, the same all the time. */
const PLACES = (() => {
  const rng = makeRng(1934);
  return Array.from({ length: 56 }, (_, k) => [Math.sqrt((k + 0.5) / 56) * 0.86, k * 2.39996, rng() * 360] as const).sort((a, b) => (a[2] * 7) % 11 - (b[2] * 7) % 11);
})();

/**
 * What the reader should be able to work out: two kinds that crowd each other
 * as hard as they crowd themselves cannot both last, and a little less overlap
 * lets both stay. The drop shows how many of each are in it on the chosen day.
 */
export const tubeFigure = figure(['coexist'], (ctx, t) => {
  const f = LOOK.frame(W, 252, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  const p: Pair = { overlap: 1, swings: false };
  let day = 0;
  const DAYS = 40;
  const ax = chart({ x: 40, y: 30, w: 226, h: 170, across: { from: 0, to: DAYS, marks: [0, 10, 20, 30, 40], name: 'days' }, up: { from: 0, to: 300, marks: [0, 100, 200, 300], name: 'Cells in a drop' } });
  const paint = () => {
    const runs = tube(p, DAYS);
    const per = runs.length / DAYS;
    const upto = runs.slice(0, Math.round(day * per) + 1);
    const series = (k: number) => upto.map((y, i) => [Math.min(DAYS, i / per), y[k]] as const);
    const now = upto[upto.length - 1];
    const drawn = [0, 1].map((k) => (now[k] < 1 ? 0 : Math.max(1, Math.round(now[k] / 8))));
    const [cx, cy] = [336, 92];
    redraw(g,
      ...ax.ground,
      ...ax.ridge(series(0), COL.prey, { fill: 0.4 }), ...ax.ridge(series(1), COL.rival, { fill: 0.4 }),
      ax.dot(day, now[0], COL.prey), ax.dot(day, now[1], COL.rival),
      ink(cx, 22, `Day ${Math.round(day)}`, { anchor: 'middle' }),
      spot(cx, cy, 58, COL.water, { opacity: 0.2 }), svg('circle', { cx, cy, r: 58, fill: 'none', stroke: COL.water, 'stroke-width': 1.6 }),
      ...PLACES.slice(0, drawn[0] + drawn[1]).map(([d, w, turn], i) => {
        // Kind B takes every so many places, so the two are mixed.
        const b = Math.floor(((i + 1) * drawn[1]) / (drawn[0] + drawn[1])) > Math.floor((i * drawn[1]) / (drawn[0] + drawn[1]));
        return shape('cell', cx + Math.cos(w) * d * 54, cy + Math.sin(w) * d * 54, b ? 12 : 15, b ? COL.rival : COL.prey, { turn });
      }),
      ink(284, 172, `A: ${Math.round(now[0])}`, { color: deep(COL.prey) }), soft(284, 187, 'grows faster'),
      ink(284, 206, `B: ${Math.round(now[1])}`, { color: deep(COL.rival) }),
      soft(392, 240, 'one drawn = 8', { anchor: 'end' }),
    );
    if (!open()) return;
    const bShare = now[1] / 150;
    f.readout.textContent = day < 2
      ? 'Two of each kind in a tube of broth. Press Play.'
      : bShare < 0.05 && day > 15
        ? `Day ${Math.round(day)}: kind B is gone${p.swings ? ', swings or no swings' : ''}. With this much overlap, every cell of A takes food B would have eaten, and A is the better at it.`
        : day >= DAYS - 1 && bShare > 0.2
          ? `Both kinds are still here after ${DAYS} days${p.swings ? '' : ', at steady numbers'}: each crowds its own kind more than the other, so neither can push the other out.`
          : `Day ${Math.round(day)}: ${Math.round(now[0])} of A, ${Math.round(now[1])} of B in a drop.`;
    if (day >= 30 && p.overlap <= 0.7 && bShare > 0.2) t.done();
  };
  const days = slider('Day', 0, DAYS, 0.5, 0, (v) => `${Math.round(v)}`, (v) => { day = v; paint(); }, 'model');
  const play = player(days, ctx, { seconds: 7 });
  const overlap = slider('Diets overlap', 0, 1, 0.05, p.overlap, (v) => `${Math.round(v * 100)}%`, (v) => { p.overlap = v; paint(); }, 'heat');
  const sw = toggles(['Conditions swing'], [false], (on) => { p.swings = on[0]; paint(); });
  f.controls.append(play.node, days.node, overlap.node, sw.node);
  const open = guessFirst(t, f, {
    ask: 'Two kinds of Paramecium eat exactly the same food in the same way. One grows a little faster. After a month in the same tube, what is left?',
    options: ['Both, sharing the food', 'Only one kind', 'Neither'],
    answer: 1,
    reveal: 'done',
    sliders: [days, overlap],
    buttons: sw.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- MacArthur's warblers ------------------------------------------------------------------

/** The five warblers and where in a spruce each fed most, simplified from MacArthur's 1958 drawings. */
const WARBLERS = [
  { name: 'Cape May', where: 'top, outer tips', color: '#c98a2e', zones: ['top-out'] },
  { name: 'Blackburnian', where: 'top, outer and new growth', color: '#c4462f', zones: ['top-in', 'mid-out-high'] },
  { name: 'Black-throated green', where: 'middle, outer', color: '#4f8a3c', zones: ['mid-out'] },
  { name: 'Bay-breasted', where: 'middle, near the trunk', color: '#7a3b6e', zones: ['mid-in'] },
  { name: 'Yellow-rumped', where: 'low branches and ground', color: '#2f7f9a', zones: ['low'] },
] as const;

/**
 * What the reader should be able to work out: five birds of one size and one
 * diet share a tree because each does most of its feeding in a part of its
 * own. Each part of the spruce is tinted for the bird that uses it most.
 */
export const warblerStill = () => {
  const s = LOOK.still(W, 284);
  const { ink } = LOOK;
  const [cx, top] = [112, 14];
  const half = (y: number) => 7 + y * 0.44;
  const zone: Record<string, string> = {};
  for (const w of WARBLERS) for (const z of w.zones) zone[z] = w.color;
  const band = (y0: number, y1: number, inner: boolean, fill: string) => [-1, 1].map((side) => {
    const [a, b] = inner ? [0, 0.45] : [0.45, 1.3];
    const at = (y: number, k: number) => `${(cx + side * half(y) * k).toFixed(1)},${top + y}`;
    return path(`M${at(y0, a)} L${at(y0, b)} L${at(y1, b)} L${at(y1, a)} Z`, fill, { stroke: LOOK.paper[0], 'stroke-width': 1.4 });
  });
  // The outline: eleven tiers of branches, each ending in a tip.
  const tiers = 11;
  const side = (k: number) => Array.from({ length: tiers }, (_, i) => {
    const [y0, y1] = [(i * 236) / tiers, ((i + 1) * 236) / tiers];
    return `L${(cx + k * half(y0) * 0.72).toFixed(1)},${(top + y0 + 1).toFixed(1)} L${(cx + k * half(y1) * 1.06).toFixed(1)},${(top + y1 + 5).toFixed(1)}`;
  });
  const right = side(1);
  const left = side(-1).reverse().map((d) => { const [a, b] = d.slice(1).split(' L'); return `L${b} L${a}`; });
  const outline = `M${cx},${top - 8} ${right.join(' ')} ${left.join(' ')} Z`;
  s.svg.append(
    svg('clipPath', { id: 'warbler-spruce' }, svg('path', { d: outline })),
    block(cx - 4, 240, 8, 34, '#6b4f3a'),
    rule(6, 274, 224, 274, COL.soil, 2.4),
    svg('g', { 'clip-path': 'url(#warbler-spruce)' },
      ...band(0, 62, false, zone['top-out']), ...band(0, 62, true, zone['top-in']),
      ...band(62, 96, false, zone['mid-out-high']), ...band(62, 160, true, zone['mid-in']),
      ...band(96, 160, false, zone['mid-out']),
      ...band(160, 246, false, zone.low), ...band(160, 246, true, zone.low),
      // Branches, sweeping down and out.
      ...Array.from({ length: 44 }, (_, i) => {
        const y = top + 8 + (i >> 1) * 10.6;
        const k = i % 2 ? 1 : -1;
        const out = half(y - top) * 1.1;
        return thread([[cx, y - 6], [cx + k * out * 0.5, y + 1], [cx + k * out, y + 9]], '#1f3325', 1.1, { opacity: 0.32 });
      }),
      rule(cx, top, cx, 250, '#4c3a2a', 3)),
    ...WARBLERS.flatMap((w, i) => {
      const y = 30 + i * 54;
      const to = [[cx + 19, top + 48], [cx + 32, top + 78], [cx + 52, top + 128], [cx + 16, top + 150], [cx + 74, top + 206]][i];
      return [
        rule(to[0], to[1], 232, y - 4, LOOK.paper[0], 3.4), rule(to[0], to[1], 232, y - 4, LOOK.color.ink, 1.2), spot(to[0], to[1], 2.8, LOOK.color.ink),
        shape('bird', 246, y + 3, 21, w.color),
        ink(262, y, w.name, { color: deep(w.color) }),
        ...para(262, y + 15, w.where, 20, { step: 14 }),
      ];
    }),
  );
  return { node: s.node };
};
