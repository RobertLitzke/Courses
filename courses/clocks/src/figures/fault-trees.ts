// Lesson 1, The trees on the San Andreas: a tilted trunk's lopsided rings
// (still), and coring trees at different distances from a fault to find the
// year an earthquake first shows, against a dry year that every tree shares.

import { svg } from 'didactics/dom';
import { label, line, redraw, small, still } from 'didactics/draw';
import { makeRng, type Rng } from 'didactics/rng';
import { COL, figure, frame, pick, slider, startRng, tint, wrapped } from './kit';

const W = 400;

// ---- A tilted trunk (still) ---------------------------------------------------------------------------

export const tiltStill = () => {
  const s = still(W, 262);
  const cx = 120;
  const cy = 146;
  const parts: SVGElement[] = [];
  // Rings from the outside in: the outer ones (after the tilt) are pushed up,
  // because the wide compression wood is added on the lower side.
  const before = 9;
  const after = 7;
  const rings: { r: number; dy: number; tilted: boolean }[] = [];
  let r = 4;
  for (let i = 0; i < before; i++) { r += 6; rings.push({ r, dy: 0, tilted: false }); }
  let dy = 0;
  for (let i = 0; i < after; i++) { r += 7; dy += 4.2; rings.push({ r, dy, tilted: true }); }
  const outer = rings[rings.length - 1];
  parts.push(svg('circle', { cx, cy: cy - outer.dy, r: outer.r + 6, fill: COL.bark }));
  for (let i = rings.length - 1; i >= 0; i--) {
    const g = rings[i];
    const ccy = cy - g.dy;
    // Late wood at the outer edge of each ring; in the tilted years it is
    // the broad reddish compression wood on the lower side.
    parts.push(svg('circle', { cx, cy: ccy, r: g.r, fill: g.tilted ? '#b5653f' : COL.late }));
    const inner = i > 0 ? rings[i - 1] : { r: 4, dy: 0 };
    parts.push(svg('circle', { cx, cy: ccy - (g.tilted ? 2.4 : 0), r: g.r - (g.tilted ? 2.2 : 1.6), fill: COL.early }));
    if (i === 0) parts.push(svg('circle', { cx, cy, r: inner.r, fill: COL.early }));
  }
  parts.push(svg('circle', { cx, cy, r: 2.5, fill: '#4a3420' }));
  // The pith sits low in the slice: the wood above it is thin, below it thick.
  parts.push(
    line(cx, cy, 236, 60, COL.soft, 0.8), small(240, 64, 'Pith: the first year’s centre'),
    line(cx + 30, cy + 30, 236, 112, COL.soft, 0.8), small(240, 116, 'Even rings: the years', { fill: COL.wood }), small(240, 130, 'before the tilt', { fill: COL.wood }),
    line(cx + 20, cy + 85, 236, 176, COL.soft, 0.8), small(240, 180, 'Wide compression wood', { fill: '#b5653f', bold: true }), small(240, 194, 'on the lower side, from', { fill: '#b5653f' }), small(240, 208, 'the year of the tilt on', { fill: '#b5653f' }),
    line(cx, cy - 60, 236, 22, COL.soft, 0.8), small(240, 26, 'Upper side: thin rings', { soft: true }),
    small(14, 254, 'The trunk leans down the page: its lower side is at the bottom.', { soft: true }),
  );
  s.svg.append(...parts);
  return { node: s.node };
};

// ---- Witness trees -----------------------------------------------------------------------------------

export const FIRST = 1800;
export const LAST = 1840;

export interface WitnessTree {
  /** Metres from the fault. */
  distance: number;
  name: string;
  /** Ring widths, FIRST to LAST, 1 = an average year. */
  rings: number[];
}

export interface WitnessCase {
  /** The first ring that shows the earthquake (it struck the winter before). */
  quake: number;
  /** The very dry summer. */
  drought: number;
  /** The region's master series. */
  master: number[];
  trees: WitnessTree[];
}

/** How much a tree this far from the fault is set back by the earthquake, 0 (not at all) to 1. */
export const harm = (distance: number) => (distance <= 5 ? 0.85 : distance <= 20 ? 0.7 : distance <= 50 ? 0.12 : 0);

/** Growth after damage: very thin at first, back to normal over about fifteen years. */
const setback = (years: number, h: number) => (years < 0 ? 1 : 1 - h * Math.exp(-years / 7));

export const TREE_SPOTS: readonly { distance: number; name: string }[] = [
  { distance: 0, name: 'On the fault' },
  { distance: 15, name: '15 m' },
  { distance: 40, name: '40 m' },
  { distance: 300, name: '300 m' },
  { distance: 1500, name: '1.5 km' },
];

/** A valley's trees and its hidden earthquake. The lesson's figure uses seed 1812; a flash card draws afresh. */
export function witnessCase(rng: Rng): WitnessCase {
  const quake = 1806 + Math.floor(rng() * 28);
  let drought = 1803 + Math.floor(rng() * 34);
  while (Math.abs(drought - quake) < 4) drought = 1803 + Math.floor(rng() * 34);
  const master: number[] = [];
  for (let y = FIRST; y <= LAST; y++) {
    let w = 1 + (rng() - 0.5) * 0.6;
    if (y === drought) w = 0.18;
    master.push(w);
  }
  const trees = TREE_SPOTS.map(({ distance, name }) => ({
    distance,
    name,
    rings: master.map((m, i) => Math.max(0.06, m * (0.88 + rng() * 0.24) * setback(FIRST + i - quake, harm(distance)))),
  }));
  return { quake, drought, master, trees };
}

export const LESSON_SEED = 1812;

export const witnessFigure = figure(['found'], (_ctx, t) => {
  const c = witnessCase(t.card ? startRng(t) : makeRng(LESSON_SEED));
  const f = frame(W, 250, 3);
  const g = svg('g');
  f.svg.append(g);
  let at = 0;
  let year = FIRST + 1;
  const seen = new Set<number>([0]);
  const X = (y: number) => 30 + ((y - FIRST) / (LAST - FIRST + 1)) * 356;
  const bw = 356 / (LAST - FIRST + 1);
  // Where each tree stands on the strip map: the fault runs down the middle.
  const spotX = (d: number) => ({ 0: 200, 15: 238, 40: 278, 300: 322, 1500: 364 })[d] ?? 200;
  const bars = (ws: number[], base: number, h: number, color: string, low: string) =>
    ws.map((w, i) => svg('rect', { x: X(FIRST + i), y: base - Math.min(1.5, w) * h, width: bw - 0.7, height: Math.min(1.5, w) * h, fill: w < 0.45 ? low : color }));
  const paint = () => {
    const tree = c.trees[at];
    const treeMarks = c.trees.map((tr, i) => {
      const x = spotX(tr.distance);
      const dot = svg('circle', { cx: x, cy: 26, r: i === at ? 8 : 6, fill: i === at ? COL.leaf : tint(COL.leaf, 0.55), stroke: i === at ? COL.ink : 'none', 'stroke-width': 1.2 });
      return i ? svg('g', {}, dot, small(x, 44, tr.name, { anchor: 'middle', soft: i !== at, bold: i === at })) : dot;
    });
    redraw(g,
      svg('rect', { x: 14, y: 14, width: 372, height: 32, fill: tint(COL.rock, 0.18) }),
      line(200, 12, 200, 48, COL.quake, 2.2, { 'stroke-dasharray': '5 3' }),
      small(196, 58, 'fault', { anchor: 'end', fill: COL.quake }),
      ...treeMarks,
      small(14, 76, 'Master series: trees across the region', { soft: true }),
      ...bars(c.master, 108, 22, COL.wood, COL.ink),
      line(30, 108, 386, 108, COL.ink, 0.8),
      small(14, 128, `Core from the tree ${tree.distance === 0 ? 'on the fault' : `${tree.name} from the fault`}`, { bold: true }),
      ...bars(tree.rings, 162, 22, COL.late, COL.ink),
      line(30, 162, 386, 162, COL.ink, 0.8),
      ...[1800, 1810, 1820, 1830, 1840].map((y) => small(X(y) + bw / 2, 178, String(y), { anchor: 'middle', soft: true })),
      line(X(year), 70, X(year), 166, COL.ink, 1.2, { 'stroke-dasharray': '3 2' }),
      svg('rect', { x: X(year), y: 70, width: bw, height: 96, fill: tint(COL.ink, 0.12) }),
      ...wrapped(14, 198, 'Very thin rings drawn in black. A model: made-up widths, one tree at each distance.', 64, { soft: true }),
      label(14, 238, `Damage first shows in the ${year} ring`, { bold: true }),
    );
    const near = [...seen].some((i) => c.trees[i].distance <= 20);
    const far = [...seen].some((i) => c.trees[i].distance >= 300);
    let say: string;
    if (year === c.drought) say = `${year} is thin in every core and in the master: a dry summer across the whole region, not damage to the trees on the fault.`;
    else if (year === c.quake && near && far) say = `Right. The trees on the fault have a normal ${year - 1} ring and then a run of thin rings from ${year}, while the trees far off grow on. The ground broke in the winter between the ${year - 1} and ${year} growing seasons.`;
    else if (year === c.quake) say = `The trees on the fault go thin from ${year}. ${near ? 'Core a tree well away from the fault' : 'Core a tree on the fault'} to be sure it is not the weather.`;
    else say = 'Core trees near and far from the fault, then set the first ring that shows damage only in the trees on the fault.';
    f.readout.textContent = say;
    if (year === c.quake && near && far) t.done();
  };
  const trees = pick(c.trees.map((tr) => tr.name), at, (i) => { at = i; seen.add(i); paint(); });
  const ys = slider('Damage first shows in', FIRST + 1, LAST, 1, year, (v) => `${v}`, (v) => { year = v; paint(); }, 'quake');
  f.controls.append(trees.node, ys.node);
  paint();
  return f.node;
});
