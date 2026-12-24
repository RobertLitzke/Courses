// Lesson 4, organic matter and compost: a heap built a bucket at a time with
// its carbon-to-nitrogen ratio, and buckets of grass, leaves and wood chips
// rotting away into humus over the years. The hot heap and the ways to
// compost of lesson 5 are in hot-heap.ts.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { contrast } from '../../../../../models/diagram-art/src/tone';
import { heapRatio, MATERIAL_IDS, MATERIALS, remains, verdict, VERDICTS, type Material } from '../../core/compost';
import { COL, figure } from './kit';
import { LOOK } from './look';
import { f1, layer } from './pieces';

/** Each material's color in the bin: browns in browns, greens in greens. */
export const HUE: Record<Material, string> = {
  leaves: '#a0652d', straw: '#dbbc68', chips: '#c49a6c', cardboard: '#b89a74',
  grass: '#6fa040', scraps: '#8db04a', manure: '#5b4a2e', coffee: '#3d2a1c',
};

/** The one word that stands for each on the scale. */
const LAST: Record<Material, string> = { leaves: 'leaves', straw: 'straw', chips: 'chips', cardboard: 'cardboard', grass: 'grass', scraps: 'scraps', manure: 'manure', coffee: 'coffee' };

const MIN_R = 10;
const MAX_R = 400;

/** The bands of the gauge, from the top: what a heap in each does. */
const BANDS: { from: number; to: number; say: string; fill: string }[] = [
  { from: 80, to: MAX_R, say: 'far too brown', fill: '#c9ab84' },
  { from: 40, to: 80, say: 'brown: slow', fill: '#ddcaa6' },
  { from: 20, to: 40, say: 'balanced', fill: '#8fb56a' },
  { from: MIN_R, to: 20, say: 'green: smelly', fill: '#d3dc96' },
];

// ---- The heap -----------------------------------------------------------------

/**
 * For: working out which buckets balance a heap, and why a few greens go with
 * many browns. The bin on the left, bucket by bucket; on the right the
 * carbon-to-nitrogen scale, with each material in the bin at its own ratio
 * and the heap's mark somewhere between them.
 */
export const heapFigure = figure(['hot'], (_ctx, t) => {
  const W = 400;
  const H = 252;
  const f = LOOK.frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  const layers: Material[] = [];
  const [bx, by, bw, bh] = [16, 26, 132, 198];
  const [gx, gw, gy, gh] = [262, 18, 54, 172];
  const Y = (r: number) => gy + gh * (1 - Math.log(r / MIN_R) / Math.log(MAX_R / MIN_R));

  const paint = () => {
    const parts: Partial<Record<Material, number>> = {};
    for (const m of layers) parts[m] = (parts[m] ?? 0) + 1;
    const ratio = heapRatio(parts);
    const lh = bh / 12;
    const shapes: SVGElement[] = [svg('rect', { x: bx, y: by, width: bw, height: bh, fill: '#ffffff', opacity: 0.4 })];
    const floor = by + bh;
    // Neighbors of one kind lie as one layer, named once.
    const seen = layers.slice(-12);
    for (let i = 0; i < seen.length;) {
      let j = i;
      while (seen[j + 1] === seen[i]) j++;
      const [y0, h] = [floor - (j + 1) * lh, (j - i + 1) * lh];
      const m = seen[i];
      shapes.push(
        svg('path', { d: layer(bx + 1, y0, bw - 2, h, 70 + layers.length - seen.length + i, 1.7), fill: HUE[m] }),
        LOOK.ink(bx + bw / 2, y0 + h / 2 + 4.5, MATERIALS[m].name.toLowerCase(), { anchor: 'middle', as: 'note', color: contrast(HUE[m], '#ffffff') > 4.2 ? '#ffffff' : COL.ink }),
      );
      for (let k = i + 1; k <= j; k++) shapes.push(svg('path', { d: `M${bx + 3},${f1(floor - k * lh)}h8m${bw - 22},0h8`, stroke: '#ffffff', 'stroke-width': 1, opacity: 0.6 }));
      i = j + 1;
    }
    // The bin: slats at the sides and a floor.
    shapes.push(
      svg('path', { d: `M${bx - 3},${by - 8}V${floor + 3}H${bx + bw + 3}V${by - 8}`, fill: 'none', stroke: '#8a6440', 'stroke-width': 6, 'stroke-linejoin': 'round' }),
      LOOK.ink(bx + bw / 2, floor + 20, `${layers.length} bucket${layers.length === 1 ? '' : 's'}`, { anchor: 'middle' }),
    );
    shapes.push(LOOK.ink(390, 18, 'carbon to nitrogen', { anchor: 'end' }));
    for (const b of BANDS) {
      const good = b.say === 'balanced';
      shapes.push(
        svg('rect', { x: gx, y: f1(Y(b.to)), width: gw, height: f1(Y(b.from) - Y(b.to)), fill: b.fill }),
        LOOK.ink(gx + gw + 26, (Y(b.from) + Y(b.to)) / 2 + 4, b.say, good ? { color: LOOK.deep(COL.good) } : { as: 'note', color: LOOK.color.soft }),
      );
    }
    for (const r of [10, 20, 40, 80, 400]) shapes.push(svg('line', { x1: gx + gw, y1: f1(Y(r)), x2: gx + gw + 4, y2: f1(Y(r)), stroke: COL.ink, 'stroke-width': 1 }), LOOK.soft(gx + gw + 6, Y(r) + 4, String(r)));
    // Each material at its own ratio, names pushed apart where they crowd.
    const own = MATERIAL_IDS.filter((m) => parts[m]).sort((a, b) => MATERIALS[b].cn - MATERIALS[a].cn);
    const at = own.map((m) => Y(MATERIALS[m].cn));
    for (let k = 0; k < 40; k++) at.forEach((v, i) => { if (i && v - at[i - 1] < 14) { const d = (14 - (v - at[i - 1])) / 2; at[i] += d; at[i - 1] -= d; } });
    own.forEach((m, i) => {
      const y = Y(MATERIALS[m].cn);
      shapes.push(svg('path', { d: `M${gx - 14},${f1(at[i])}L${gx - 3},${f1(y)}`, stroke: LOOK.color.soft, 'stroke-width': 1 }), svg('circle', { cx: gx - 2, cy: f1(y), r: 3.6, fill: HUE[m], stroke: '#fff', 'stroke-width': 1 }),
        LOOK.soft(gx - 17, at[i] + 4, `${LAST[m]} ${MATERIALS[m].cn}`, { anchor: 'end' }));
    });
    if (ratio !== null) {
      const y = Y(Math.max(MIN_R, Math.min(MAX_R, ratio)));
      shapes.push(
        svg('path', { d: `M${gx - 4},${f1(y)}h${gw + 8}`, stroke: '#ffffff', 'stroke-width': 7 }), svg('path', { d: `M${gx - 4},${f1(y)}h${gw + 8}`, stroke: COL.ink, 'stroke-width': 3.6 }),
        LOOK.ink(390, 36, `this heap: ${Math.round(ratio)} to 1`, { as: 'title', anchor: 'end' }),
      );
    }
    redraw(g, ...shapes);
    const v = verdict(ratio);
    f.readout.textContent = ratio === null ? VERDICTS.empty : `About ${Math.round(ratio)} to 1. ${VERDICTS[v]}`;
    if (t.goal === 'hot' && v === 'hot' && layers.length >= 3) t.done();
  };

  const add = (m: Material) => {
    layers.push(m);
    paint();
  };
  const row = (kind: 'brown' | 'green') => el('div.chips', {},
    el('span.chip-label', {}, kind === 'brown' ? 'Browns:' : 'Greens:'),
    MATERIAL_IDS.filter((m) => MATERIALS[m].kind === kind).map((m) => el('button.chip', { type: 'button', onclick: () => add(m) }, `+ ${MATERIALS[m].name.toLowerCase()}`)));
  const empty = el('button.btn.btn-small.btn-ghost', { type: 'button', onclick: () => { layers.length = 0; paint(); } }, 'Empty the bin');
  f.controls.append(row('brown'), row('green'), empty);
  paint();
  return f.node;
});

// ---- Rotting away -------------------------------------------------------------

const ROT: Material[] = ['grass', 'leaves', 'chips'];
const ROT_TIMES: [number, string][] = [[0, 'fresh'], [12, 'after 1 year'], [60, 'after 5 years']];

/**
 * For: seeing what rots fast, what lasts, and which material leaves the most
 * humus. A bucket of each, fresh, after a year and after five, split by what
 * is left of each part, against a dashed outline of what went in.
 */
export function rotDiagram(): { node: HTMLElement } {
  const s = LOOK.still(400, 298);
  const PARTS = [
    { name: 'sugars, proteins', key: 'fast', fill: HUE.grass },
    { name: 'cellulose', key: 'middle', fill: HUE.straw },
    { name: 'lignin, the woody part', key: 'slow', fill: HUE.leaves },
    { name: 'humus', key: 'humus', fill: COL.organic },
  ] as const;
  const [x0, cw, bw, bh] = [14, 128, 116, 24];
  ROT_TIMES.forEach(([, when], j) => s.svg.append(LOOK.ink(x0 + j * cw, 22, when)));
  ROT.forEach((m, i) => {
    const y = 48 + i * 62;
    s.svg.append(LOOK.ink(x0, y - 5, MATERIALS[m].name, { as: 'title' }));
    ROT_TIMES.forEach(([months], j) => {
      const r = remains(m, months);
      const bx = x0 + j * cw;
      let x = bx;
      PARTS.forEach((p, k) => {
        const w = bw * r[p.key];
        if (w > 0.4) s.svg.append(svg('path', { d: layer(x, y + 1, w, bh - 2, 20 + i * 9 + j * 3 + k, 0.9), fill: p.fill }));
        x += w;
      });
      s.svg.append(svg('rect', { x: bx, y, width: bw, height: bh, fill: 'none', stroke: LOOK.color.soft, 'stroke-width': 1.1, 'stroke-dasharray': '4 3' }));
      if (months) s.svg.append(LOOK.ink(bx + bw, y + bh + 14, `${Math.round((1 - r.gone) * 100)}% left`, { anchor: 'end', as: 'note' }));
    });
  });
  PARTS.forEach((p, i) => {
    const [lx, ly] = [14 + (i % 2) * 166, 242 + Math.floor(i / 2) * 18];
    s.svg.append(svg('rect', { x: lx, y: ly - 10, width: 12, height: 12, rx: 2, fill: p.fill }), LOOK.ink(lx + 18, ly, p.name, { as: 'note' }));
  });
  s.svg.append(LOOK.soft(14, 284, 'Dashed: what went in. The gap was breathed out or eaten.'));
  return { node: s.node };
}
