// Branch M2, Names written in DNA: barcode reads from a spoonful of soil,
// grouped into kinds by how alike they must be, and how many of the kinds
// have a name.
//
// For: work out how the rule for being alike sets the count of kinds: too
// strict splits them, too loose lumps them.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { span } from '../../../../models/diagram-art/src/type';
import { figure, slider } from './kit';
import { INK, LOOK } from './look';

const W = 400;

const rnd = (i: number, salt: number) => {
  const s = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * The true kinds in the sample: where each sits on a map where one unit is
 * one percent difference in the barcode, how many reads it gave, and whether
 * a reference collection has it under a name.
 */
export const KINDS: readonly { x: number; y: number; reads: number; named: boolean }[] = [
  { x: 4, y: 4, reads: 12, named: true }, { x: 9, y: 4.5, reads: 6, named: true },
  { x: 16, y: 3, reads: 9, named: false }, { x: 24, y: 5, reads: 5, named: false },
  { x: 31, y: 3.5, reads: 8, named: true }, { x: 35, y: 6, reads: 4, named: false },
  { x: 5, y: 13, reads: 7, named: false }, { x: 12, y: 15, reads: 10, named: false },
  { x: 15.5, y: 12, reads: 4, named: false }, { x: 22, y: 14, reads: 6, named: true },
  { x: 29, y: 16, reads: 3, named: false }, { x: 36, y: 13, reads: 7, named: false },
  { x: 8, y: 22, reads: 5, named: false }, { x: 19, y: 22, reads: 8, named: false },
  { x: 27, y: 22.5, reads: 4, named: false }, { x: 34, y: 21, reads: 6, named: false },
];

/** Every read: its kind and its place, scattered up to about a percent from its kind's centre. */
export const READS: readonly { kind: number; x: number; y: number }[] = KINDS.flatMap((k, ki) =>
  Array.from({ length: k.reads }, (_, j) => {
    const i = ki * 20 + j;
    const a = rnd(i, 1) * Math.PI * 2;
    const r = 0.25 + rnd(i, 2) * 0.75;
    return { kind: ki, x: k.x + r * Math.cos(a), y: k.y + r * Math.sin(a) };
  }),
);

/** Group the reads: two reads join a group if they differ by less than (100 - similarity) percent. Returns a group id per read. */
export function cluster(similarity: number): number[] {
  const cut = 100 - similarity;
  const parent = READS.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < READS.length; i++) {
    for (let j = i + 1; j < READS.length; j++) {
      if (Math.hypot(READS[i].x - READS[j].x, READS[i].y - READS[j].y) < cut) parent[find(i)] = find(j);
    }
  }
  return READS.map((_, i) => find(i));
}

/** Groups found, and how many of them contain a named kind. */
export function tally(similarity: number): { groups: number; named: number } {
  const ids = cluster(similarity);
  const groups = new Map<number, boolean>();
  ids.forEach((id, i) => groups.set(id, (groups.get(id) ?? false) || KINDS[READS[i].kind].named));
  return { groups: groups.size, named: [...groups.values()].filter(Boolean).length };
}

const PALETTE = ['#a8643a', '#7a4e8a', '#3d7ea6', '#4f8a3c', '#c98a2e', '#d0507a', '#3156a8', '#5e4130', '#6f9f5a', '#b9975b', '#3f9a9a', '#8b6f4e'];

/** The joins that hold the groups together: for each group, the fewest and shortest that reach every read in it. */
export function joins(similarity: number): [number, number][] {
  const cut = 100 - similarity;
  const parent = READS.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const near: [number, number, number][] = [];
  for (let i = 0; i < READS.length; i++) for (let j = i + 1; j < READS.length; j++) { const d = Math.hypot(READS[i].x - READS[j].x, READS[i].y - READS[j].y); if (d < cut) near.push([d, i, j]); }
  return near.sort((a, b) => a[0] - b[0]).flatMap(([, i, j]) => { const [a, b] = [find(i), find(j)]; if (a === b) return []; parent[a] = b; return [[i, j] as [number, number]]; });
}

export const barcodeFigure = figure(['groups'], (_ctx, t) => {
  const f = LOOK.frame(W, 330, 3);
  const g = svg('g');
  f.svg.append(g);
  let sim = 97;
  let sawSplit = false;
  let sawLump = false;
  const U = 9; // drawing units to one percent of difference
  const X = (u: number) => 16 + u * U;
  const Y = (u: number) => 6 + u * U;
  const paint = () => {
    const ids = cluster(sim);
    const order = [...new Set(ids)];
    const color = (i: number) => PALETTE[order.indexOf(ids[i]) % PALETTE.length];
    const { groups, named } = tally(sim);
    const cut = 100 - sim;
    const cell = (x: number, value: number, words: readonly string[], c: string = INK.ink) => [LOOK.ink(x, 290, `${value}`, { as: 'figure', color: c }), ...words.map((w, i) => LOOK.soft(x, 306 + i * 14, w))];
    redraw(g,
      svg('rect', { x: 8, y: 8, width: 384, height: 218, rx: 6, fill: '#ffffff', opacity: 0.42 }),
      ...joins(sim).map(([i, j]) => svg('path', { d: `M${X(READS[i].x)},${Y(READS[i].y)}L${X(READS[j].x)},${Y(READS[j].y)}`, stroke: color(i), 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.3 })),
      ...READS.map((r, i) => svg('circle', { cx: X(r.x).toFixed(1), cy: Y(r.y).toFixed(1), r: 3.4, fill: color(i), stroke: '#fffaf2', 'stroke-width': 0.7 })),
      ...KINDS.filter((k) => k.named).map((k) => svg('circle', { cx: X(k.x), cy: Y(k.y), r: 14.5, fill: 'none', stroke: INK.ink, 'stroke-width': 1.4, 'stroke-dasharray': '3 3' })),
      // The rule itself, to the map's own scale.
      ...(cut > 0 ? [span(14, 244, 14 + cut * U, 244, INK.ink)] : []),
      LOOK.ink(cut > 0 ? 22 + cut * U : 14, 248, cut > 0 ? `closer than ${cut}% join` : 'no two reads may differ'),
      svg('circle', { cx: 302, cy: 244, r: 7, fill: 'none', stroke: INK.ink, 'stroke-width': 1.4, 'stroke-dasharray': '3 3' }), LOOK.soft(313, 248, 'a named kind'),
      ...cell(14, groups, [groups === 1 ? 'group' : 'groups', '= kinds counted']), ...cell(142, KINDS.length, ['true kinds', 'in the soil'], INK.soft), ...cell(238, named, ['with a', 'name']), ...cell(312, groups - named, ['without', 'a name']),
    );
    if (sim >= 99.5) sawSplit = true;
    if (sim <= 91) sawLump = true;
    f.readout.textContent = sim >= 99
      ? 'Asking for near-identical barcodes splits every kind into many groups, because reads differ a little within a kind and through reading errors.'
      : sim <= 93 || groups < KINDS.length * 0.75
        ? 'A loose rule lumps closely related kinds together, and the count falls below the truth.'
        : groups > KINDS.length * 1.5
        ? 'A strict rule splits some kinds in two or more, and the count rises above the truth.'
        : 'Around 97 percent, the usual rule of thumb for fungal barcodes, the groups match the true kinds fairly well. Most of them have no name.';
    if (sawSplit && sawLump) t.done();
  };
  const ss = slider('Alike enough to be one kind', 88, 100, 0.5, sim, (v) => `${v}%`, (v) => { sim = v; paint(); }, 'spore');
  f.controls.append(ss.node);
  paint();
  return f.node;
});
