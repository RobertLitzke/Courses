// Lesson 1, The trees on the San Andreas: a tilted trunk's lopsided rings
// (still), and coring trees at different distances from a fault to find the
// year an earthquake first shows, against a dry year that every tree shares.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { makeRng, type Rng } from 'didactics/rng';
import { COL, figure, pick, slider, startRng } from './kit';
import { INK, inked, LOOK, through } from './look';

const W = 400;

// ---- A tilted trunk (still) ---------------------------------------------------------------------------

export const tiltStill = () => {
  const s = LOOK.still(W, 300);
  const [cx, pith] = [122, 104];
  const [even, lopsided] = [8, 7];
  // Each ring's outer edge. After the tilt a ring is thin on the upper side and
  // wide on the lower, so its circle is larger and sits lower than the last.
  const rings: { r: number; y: number; tilted: boolean }[] = [];
  let [r, y] = [4, pith];
  for (let i = 0; i < even; i++) rings.push({ r: r += 6, y, tilted: false });
  for (let i = 0; i < lopsided; i++) rings.push({ r: r += 7.8, y: y += 5.2, tilted: true });
  const round = (cy: number, radius: number, seed: number): P[] => Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    const k = 1 + 0.008 * Math.sin(a * 3 + seed) + 0.006 * Math.sin(a * 5 + 1);
    return [cx + Math.cos(a) * radius * k, cy + Math.sin(a) * radius * k];
  });
  const outer = rings[rings.length - 1];
  const red = '#b5653f';
  s.svg.append(svg('path', { d: through(round(outer.y, outer.r + 8, 1), true), fill: '#6d543f' }), inked(round(outer.y, outer.r + 8, 1), INK, 2.4, true));
  for (let i = rings.length - 1; i >= 0; i--) {
    const g = rings[i];
    s.svg.append(svg('path', { d: through(round(g.y, g.r, 1), true), fill: g.tilted ? red : COL.late }),
      // The pale wood inside it, up against the ring's upper side: what is left below is compression wood.
      svg('path', { d: through(round(g.y - (g.tilted ? 3.6 : 0), g.r - (g.tilted ? 4.6 : 1.5), 1), true), fill: COL.early }));
  }
  const tiltRing = rings[even - 1];
  s.svg.append(svg('circle', { cx, cy: pith, r: 2.6, fill: '#4a3420' }), svg('circle', { cx, cy: tiltRing.y, r: tiltRing.r + 0.6, fill: 'none', stroke: INK, 'stroke-width': 1.8, 'stroke-dasharray': '4 3' }),
    ...LOOK.tag([cx + 28, 34], [252, 32], 'Upper side', ['thin rings']),
    ...LOOK.tag([cx, pith], [252, 80], 'Pith', ['the first year’s center']),
    ...LOOK.tag([cx + 40, pith + 33], [252, 128], 'Dashed: the tilt', ['8 even rings before it,', '7 lopsided ones since']),
    ...LOOK.tag([cx + 44, 212], [252, 200], 'Lower side', ['wide bands of dense,', 'reddish wood that push', 'the trunk back upright'], { color: LOOK.deep(red) }),
    LOOK.soft(14, 290, 'The trunk leans toward the bottom of the page.'));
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

/** A pine beside its name: `on` for the one being cored. */
const pine = (x: number, y: number, on: boolean) => svg('g', { opacity: on ? 1 : 0.55 },
  svg('path', { d: `M${x - 2},${y}v-8h4v8Z`, fill: COL.bark }),
  svg('path', { d: `M${x},${y - 34}l9,14h-4l7,12h-24l7,-12h-4Z`, fill: COL.leaf, stroke: INK, 'stroke-width': on ? 1.4 : 0 }));

export const witnessFigure = figure(['found'], (_ctx, t) => {
  const c = witnessCase(t.card ? startRng(t) : makeRng(LESSON_SEED));
  const f = LOOK.frame(W, 290, 4);
  const g = svg('g');
  let at = 0;
  let year = FIRST + 1;
  const seen = new Set<number>([0]);
  const [left, wide] = [14, 372];
  const bw = wide / (LAST - FIRST + 1);
  const X = (y: number) => left + (y - FIRST) * bw;
  // Where each tree stands on the strip map: the fault runs up through the first.
  const spots = [60, 138, 208, 284, 358];
  const red = LOOK.deep(COL.quake);
  const [masterFoot, coreFoot, tall] = [136, 226, 34];
  const top = (w: number) => Math.min(1.5, w) * tall;
  const bars = (ws: readonly number[], base: number, color: string) => ws.map((w, i) => svg('rect', { x: X(FIRST + i) + 0.5, y: base - top(w), width: bw - 1, height: top(w), fill: w < 0.45 ? INK : color }));
  f.svg.append(
    svg('path', { d: `M14,52H386`, stroke: COL.rock, 'stroke-width': 5 }), svg('path', { d: 'M56,58l7,-9l-8,-8l9,-10l-6,-9l5,-10', fill: 'none', stroke: red, 'stroke-width': 2.2 }), LOOK.ink(50, 24, 'fault', { anchor: 'end', color: red }),
    LOOK.ink(left, 92 - 6, 'Master series: trees across the region'), ...bars(c.master, masterFoot, '#b59a72'), svg('path', { d: `M${left},${masterFoot}h${wide}`, stroke: INK, 'stroke-width': 1.2 }), g,
    svg('path', { d: `M${left},${coreFoot}h${wide}`, stroke: INK, 'stroke-width': 1.2 }),
    ...[1800, 1810, 1820, 1830, 1840].map((y) => LOOK.soft(X(y) + bw / 2 + (y === 1800 ? 8 : y === 1840 ? -6 : 0), coreFoot + 16, String(y), { anchor: 'middle' })),
    LOOK.soft(left, 266, 'Black: a very thin ring. Line: the master series again.'), LOOK.soft(left, 281, 'A model: made-up widths, one tree at each distance.'));
  const paint = () => {
    const tree = c.trees[at];
    const step = c.master.map((w, i) => `${i ? 'L' : 'M'}${X(FIRST + i).toFixed(1)},${(coreFoot - top(w)).toFixed(1)}h${bw.toFixed(1)}`).join('');
    redraw(g,
      ...c.trees.flatMap((tr, i) => [pine(spots[i], 51, i === at), LOOK.soft(spots[i] + (i ? 0 : 4), 68, i ? tr.name : 'on the fault', { anchor: 'middle', ...(i === at ? { as: 'name', color: INK } : {}) })]),
      LOOK.ink(left, 170, `Core from the tree ${tree.distance === 0 ? 'on the fault' : `${tree.name} from the fault`}`),
      ...bars(tree.rings, coreFoot, COL.late), svg('path', { d: step, fill: 'none', stroke: INK, 'stroke-width': 1, opacity: 0.6 }),
      // The year chosen, marked on both series and not across the title between them.
      ...[[92, masterFoot], [176, coreFoot]].map(([y0, y1]) => svg('rect', { x: X(year) - 0.5, y: y0, width: bw + 1, height: y1 - y0, fill: COL.quake, 'fill-opacity': 0.2, stroke: red, 'stroke-width': 1.4 })));
    const near = [...seen].some((i) => c.trees[i].distance <= 20);
    const far = [...seen].some((i) => c.trees[i].distance >= 300);
    let say: string;
    if (year === c.drought) say = `${year} is thin in every core and in the master: a dry summer across the whole region, not damage to the trees on the fault.`;
    else if (year === c.quake && near && far) say = `Right. The trees on the fault go thin from ${year} for years, while the trees far off grow on. The ground broke in the winter between the ${year - 1} and ${year} growing seasons.`;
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
