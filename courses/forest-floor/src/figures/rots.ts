// Lesson 1, What the rots leave behind: a wooden post in garden soil, rotting
// where its wood is both wet and aired, and a still of the three rots side by
// side with what each leaves.

import { svg } from 'didactics/dom';
import { line, redraw, small, still } from 'didactics/draw';
import { COL, figure, frame, guessFirst, pick, slider, wrapped } from './kit';

const W = 400;

/** The soils a post can stand in: how deep air gets into each (cm). */
export const SOILS = [
  { name: 'Sandy', air: 45, wick: 2 },
  { name: 'Loam', air: 25, wick: 3 },
  { name: 'Clay', air: 10, wick: 4 },
] as const;

/**
 * Water in the wood, as a share of its dry weight, at `z` cm from the soil
 * line (up is positive). Above ground the post dries between rains except
 * where it wicks water up from the soil; below ground it is as wet as the soil.
 */
export function moisture(z: number, soil: number): number {
  const dry = 0.16;
  const wet = 0.7;
  if (z >= 0) return dry + (wet - dry) * Math.exp(-z / SOILS[soil].wick);
  return wet;
}

/** Oxygen in the soil at `z` cm (negative is down), as a share of the air's, with the water table `table` cm down. */
export function oxygen(z: number, soil: number, table: number): number {
  if (z >= 0) return 1;
  if (-z >= table) return 0;
  return Math.exp(z / SOILS[soil].air) * Math.min(1, (table + z) / 8);
}

/**
 * How fast the post rots at `z` cm, 0 to 1. Wood-rotting fungi need the wood
 * wetter than about 25 to 30% of its dry weight (the fibre saturation point)
 * and air to breathe.
 */
export function rotRate(z: number, soil: number, table: number): number {
  const m = moisture(z, soil);
  const water = Math.max(0, Math.min(1, (m - 0.26) / 0.3));
  return water * oxygen(z, soil, table);
}

/** The depth (cm, negative is down) where the post rots fastest. */
export function worst(soil: number, table: number): number {
  let best = 0;
  let at = 0;
  for (let z = 60; z >= -80; z -= 1) {
    const r = rotRate(z, soil, table);
    if (r > best) { best = r; at = z; }
  }
  return at;
}

export const postFigure = figure(['line'], (_ctx, t) => {
  const f = frame(W, 250, 3);
  const g = svg('g');
  f.svg.append(g);
  let soil = 1;
  let table = 120;
  const tried = new Set<number>();
  const top = 20;
  const ground = 110;
  const px = 2; // drawing units per cm
  const Y = (z: number) => ground - z * px;
  const paint = () => {
    // Until the reader has guessed, the post is drawn plain.
    const shown = open();
    const parts: SVGElement[] = [];
    // Soil, with the water table below it.
    parts.push(svg('rect', { x: 0, y: ground, width: W, height: 250 - ground, fill: COL.soil, opacity: 0.45 }));
    const wt = Math.min(250, Y(-table));
    if (wt < 250) parts.push(svg('rect', { x: 0, y: wt, width: W, height: 250 - wt, fill: COL.water, opacity: 0.35 }), small(390, wt + 14, 'water table', { anchor: 'end', fill: COL.water, bold: true }));
    parts.push(line(0, ground, W, ground, COL.ink, 1.5), small(390, ground - 5, 'soil line', { anchor: 'end', soft: true }));
    // The post, each 2 cm slice shaded by how fast it rots.
    for (let z = (ground - top) / px; z > -(250 - ground) / px; z -= 2) {
      const r = shown ? rotRate(z, soil, table) : 0;
      const c = (a: number, b: number) => Math.round(a + (b - a) * r);
      parts.push(svg('rect', { x: 70, y: Y(z), width: 34, height: 2 * px + 0.4, fill: `rgb(${c(196, 96)}, ${c(160, 58)}, ${c(112, 30)})` }));
    }
    parts.push(svg('rect', { x: 70, y: top, width: 34, height: 230, fill: 'none', stroke: COL.ink, 'stroke-width': 1 }));
    // Profiles beside it: water in the wood and air in the soil.
    const X0 = 150;
    const Wp = 110;
    const prof = (fn: (z: number) => number, col: string) => {
      const pts: string[] = [];
      for (let z = (ground - top) / px; z > -(250 - ground) / px; z -= 1) pts.push(`${X0 + Wp * fn(z)},${Y(z)}`);
      return svg('polyline', { points: pts.join(' '), fill: 'none', stroke: col, 'stroke-width': 2 });
    };
    if (shown) parts.push(
      line(X0, top, X0, 250, COL.grid, 1),
      prof((z) => Math.min(1, moisture(z, soil) / 0.8), COL.water),
      prof((z) => oxygen(z, soil, table), COL.carbon),
      prof((z) => rotRate(z, soil, table), COL.cap),
      small(X0, 12, 'water in the wood', { fill: COL.water, bold: true }),
      small(X0 + 125, 12, 'air in the soil', { fill: COL.carbon, bold: true }),
      small(X0 + 125, 40, 'how fast it rots', { fill: COL.cap, bold: true }),
      ...wrapped(290, 64, `${SOILS[soil].name} soil. Darker wood rots faster.`, 18, { soft: true }),
    );
    redraw(g, ...parts);
    if (!shown) return;
    tried.add(soil);
    const w = worst(soil, table);
    f.readout.textContent = w >= -2
      ? `The post rots fastest right at the soil line, where it is wet enough for fungi and the soil still holds air. ${soil === 0 ? 'In sand, air reaches deeper, so the rot band runs further down.' : ''}`
      : `The rot band sits about ${-w} cm down, the deepest the soil's air reaches before the wood is too short of oxygen.`;
    if (table < 40) f.readout.textContent = 'With the water table high, the buried wood sits in waterlogged soil with no air. It hardly rots below the water; the band is squeezed up to the soil line.';
    if (tried.size >= 2) t.done();
  };
  const sp = pick(SOILS.map((s) => s.name), soil, (i) => { soil = i; paint(); });
  const ts = slider('Water table', 20, 120, 5, table, (v) => `${v} cm down`, (v) => { table = v; paint(); }, 'water');
  f.controls.append(sp.node, ts.node);
  const open = guessFirst(t, f, {
    ask: 'A wooden post stands in a garden bed for ten years. Where does it rot through first?',
    options: ['At the top, in the rain', 'Just at the soil line', 'At its buried foot'],
    answer: 1,
    sliders: [ts],
    buttons: sp.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- The three rots, side by side (still) ------------------------------------------------------------

/** What each rot leaves, for the still and the text. */
export const ROTS = [
  { name: 'White rot', who: 'club fungi, mostly on broadleaf wood', left: 'pale, stringy fibres, then almost nothing', fill: '#e9dcbc' },
  { name: 'Brown rot', who: 'club fungi, mostly on conifer wood', left: 'brown cubes of altered lignin that last', fill: '#8a5a32' },
  { name: 'Soft rot', who: 'sac fungi, in wood too wet or treated for the others', left: 'a soft skin over sound wood', fill: '#b79a72' },
] as const;

export const rotsStill = () => {
  const s = still(W, 244);
  const parts: SVGElement[] = [];
  ROTS.forEach((r, i) => {
    const x = 16 + i * 130;
    parts.push(svg('rect', { x, y: 20, width: 110, height: 90, rx: 4, fill: r.fill, stroke: COL.ink, 'stroke-width': 1 }));
    if (i === 0) for (let k = 0; k < 9; k++) parts.push(line(x + 8 + k * 11, 26, x + 6 + k * 11 + (k % 2) * 4, 104, '#fffaf0', 1.6, { opacity: 0.9 }));
    if (i === 1) {
      for (let k = 1; k < 5; k++) parts.push(line(x + k * 22, 20, x + k * 22 + 2, 110, '#3a2618', 2));
      for (let k = 1; k < 4; k++) parts.push(line(x, 20 + k * 22, x + 110, 22 + k * 22, '#3a2618', 2));
    }
    if (i === 2) {
      parts.push(svg('rect', { x: x + 14, y: 34, width: 82, height: 62, fill: '#c9a878', stroke: 'none' }));
      for (let k = 0; k < 14; k++) parts.push(svg('ellipse', { cx: x + 22 + (k % 7) * 11, cy: 50 + Math.floor(k / 7) * 26, rx: 2.4, ry: 6, fill: '#6b4a2e', opacity: 0.6 }));
    }
    parts.push(small(x + 55, 128, r.name, { anchor: 'middle', bold: true }));
    parts.push(...wrapped(x, 146, r.who, 22, { soft: true }));
    parts.push(...wrapped(x, 186, `Leaves: ${r.left}`, 22));
  });
  s.svg.append(...parts);
  return { node: s.node };
};
