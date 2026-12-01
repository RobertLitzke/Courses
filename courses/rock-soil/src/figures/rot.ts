// Lesson 1, How rock rots: the three chemical attacks (a still), and jointed
// granite rotting inward from its joints underground, then stripped by
// erosion to leave a tor (Linton's two stages).

import { svg } from 'didactics/dom';
import { arrow, label, line, redraw, small, still } from 'didactics/draw';
import { COL, button, figure, frame, player, slider, wrapped } from './kit';

const W = 400;

// ---- The three attacks (still) ----------------------------------------------------------------------

const ions = (cx: number, cy: number, n: number) =>
  Array.from({ length: n }, (_, i) => svg('circle', { cx: cx + (i % 3) * 9 - 9, cy: cy - Math.floor(i / 3) * 9, r: 3, fill: COL.ion }));

export const attacksStill = () => {
  const s = still(W, 196);
  const parts: SVGElement[] = [];
  const col = (cx: number, title: string, mineral: string, rows: string[], tone: string) => {
    parts.push(label(cx, 18, title, { anchor: 'middle', bold: true }));
    parts.push(small(cx, 34, mineral, { anchor: 'middle', fill: tone, bold: true }));
    parts.push(...wrapped(cx - 58, 142, rows.join(' '), 24, { soft: true }, 12));
  };
  // Dissolution: a calcite grain shrinking, its ions leaving whole.
  parts.push(
    svg('rect', { x: 34, y: 66, width: 52, height: 46, rx: 3, fill: '#efece3', stroke: COL.soft, 'stroke-dasharray': '3 3' }),
    svg('rect', { x: 44, y: 76, width: 32, height: 28, rx: 6, fill: '#e6e1d4', stroke: COL.ink, 'stroke-width': 1 }),
    ...ions(100, 92, 5),
    arrow(86, 98, 100, 98, COL.ion, 1.5),
  );
  col(66, 'Dissolving', 'calcite (marble)', ['Goes into the water whole', 'and is carried away.'], COL.soft);
  // Hydrolysis: feldspar becoming clay, its potassium and some silica leaving.
  parts.push(
    svg('rect', { x: 160, y: 66, width: 56, height: 46, rx: 3, fill: COL.feldspar }),
    ...[0, 1, 2, 3].map((i) => line(166, 74 + i * 11, 210, 74 + i * 11, COL.clay, 2.4)),
    svg('rect', { x: 160, y: 66, width: 56, height: 46, rx: 3, fill: 'none', stroke: COL.ink, 'stroke-width': 1 }),
    ...ions(238, 92, 4),
    arrow(216, 98, 230, 98, COL.ion, 1.5),
  );
  col(200, 'Hydrolysis', 'feldspar', ['Loses potassium, sodium or', 'calcium; the rest turns to clay.'], COL.clay);
  // Oxidation: a biotite flake rusting from its edges.
  parts.push(
    svg('rect', { x: 300, y: 70, width: 62, height: 38, rx: 3, fill: COL.mica }),
    svg('rect', { x: 300, y: 70, width: 62, height: 38, rx: 3, fill: 'none', stroke: COL.iron, 'stroke-width': 6 }),
    ...[0, 1, 2].map((i) => line(306, 80 + i * 9, 356, 80 + i * 9, '#57504a', 1)),
  );
  col(332, 'Oxidation', 'biotite, olivine', ['Iron turns to rust-coloured', 'oxide and the flake swells.'], COL.iron);
  parts.push(...wrapped(20, 54, 'Acid water', 20, { soft: true }, 11));
  s.svg.append(...parts);
  return { node: s.node };
};

// ---- Corestones and a tor ---------------------------------------------------------------------------

/** Metres of rock rotted in from each joint after `kyr` thousand years, `depth` metres below the surface (a model). */
export function rotDepth(kyr: number, depth: number): number {
  // About 4 mm per thousand years at the surface, slowing with depth as less water reaches the rock.
  return 0.004 * kyr * Math.exp(-depth / 4);
}

export interface Block { x: number; y: number; w: number; h: number; inset: number; core: number }

const WIDE = 12; // metres across the section
const DEEP = 8; // metres down

/** The blocks between joints `spacing` metres apart (sheet joints a little closer), with each one's fresh core after `kyr`. */
export function blocks(spacing: number, kyr: number): Block[] {
  const out: Block[] = [];
  const dy = spacing * 0.8;
  for (let y = 0; y < DEEP - 1e-9; y += dy) {
    const h = Math.min(dy, DEEP - y);
    for (let x = 0; x < WIDE - 1e-9; x += spacing) {
      const w = Math.min(spacing, WIDE - x);
      const inset = rotDepth(kyr, y + h / 2);
      const core = Math.max(0, Math.min(w, h) - 2 * inset);
      out.push({ x, y, w, h, inset, core });
    }
  }
  return out;
}

export const corestonesFigure = figure(['tor'], (ctx, t) => {
  const f = frame(W, 250, 3);
  const g = svg('g');
  f.svg.append(g);
  const px = 25; // pixels per metre
  const X0 = 50;
  const Y0 = 34;
  let spacing = 2;
  let kyr = 0;
  let stripped = false;
  const paint = () => {
    const bs = blocks(spacing, kyr);
    const parts: SVGElement[] = [];
    // Below the stripped surface: where the rock is still nearly whole.
    const floor = stripped ? (bs.find((b) => b.inset < 0.12 * Math.min(b.w, b.h))?.y ?? DEEP) : 0;
    // Grus fills the section above the floor; rock below it.
    parts.push(svg('rect', { x: X0, y: Y0, width: WIDE * px, height: DEEP * px, fill: COL.sandPale }));
    for (let i = 0; i < 90; i++) {
      const gx = X0 + ((i * 53) % (WIDE * px));
      const gy = Y0 + ((i * 37) % (DEEP * px));
      parts.push(svg('circle', { cx: gx, cy: gy, r: 1.2, fill: COL.sand, opacity: 0.6 }));
    }
    const core = (b: Block, dx = 0, dy = 0) => {
      const cw = Math.max(0, b.w - 2 * b.inset);
      const ch = Math.max(0, b.h - 2 * b.inset);
      if (cw <= 0.05 || ch <= 0.05) return null;
      const r = Math.min(cw, ch) / 2 * Math.min(1, (b.inset * 5) / Math.min(b.w, b.h) + (b.inset > 0 ? 0.1 : 0));
      return svg('rect', { x: X0 + (b.x + b.inset) * px + dx, y: Y0 + (b.y + b.inset) * px + dy, width: cw * px, height: ch * px, rx: r * px, fill: COL.rock, stroke: COL.ink, 'stroke-width': 0.6 });
    };
    if (!stripped) {
      for (const b of bs) { const c = core(b); if (c) parts.push(c); }
      // The joints, where water gets in.
      const dyj = spacing * 0.8;
      for (let x = spacing; x < WIDE - 1e-9; x += spacing) parts.push(line(X0 + x * px, Y0, X0 + x * px, Y0 + DEEP * px, COL.water, 1, { 'stroke-dasharray': '4 3' }));
      for (let y = dyj; y < DEEP - 1e-9; y += dyj) parts.push(line(X0, Y0 + y * px, X0 + WIDE * px, Y0 + y * px, COL.water, 1, { 'stroke-dasharray': '4 3' }));
      parts.push(line(X0, Y0, X0 + WIDE * px, Y0, COL.organic, 3));
      parts.push(small(X0, Y0 - 6, 'ground surface', { soft: true }));
    } else {
      // Erosion has carried off the grus above the floor; the cores that were above it settle onto it.
      const above = bs.filter((b) => b.y + b.h <= floor + 1e-9);
      const below = bs.filter((b) => b.y + b.h > floor + 1e-9);
      parts.push(svg('rect', { x: X0, y: Y0, width: WIDE * px, height: floor * px, fill: COL.paper }));
      for (const b of below) { const c = core(b); if (c) parts.push(c); }
      // Each column's cores stack on the floor, bottom first.
      const cols = new Map<number, Block[]>();
      for (const b of above) cols.set(b.x, [...(cols.get(b.x) ?? []), b]);
      for (const col of cols.values()) {
        let top = floor;
        for (const b of [...col].sort((a, c) => c.y - a.y)) {
          const cw = Math.min(b.w, b.h) - 2 * b.inset;
          if (cw <= 0.05) continue;
          const ch = Math.max(0, b.h - 2 * b.inset);
          const y = top - ch;
          const c = core(b, 0, (y - (b.y + b.inset)) * px);
          if (c) parts.push(c);
          top = y;
        }
      }
      parts.push(line(X0, Y0 + floor * px, X0 + WIDE * px, Y0 + floor * px, COL.organic, 2));
      parts.push(small(X0 + WIDE * px + 4, Y0 + floor * px + 4, 'new', { soft: true }), small(X0 + WIDE * px + 4, Y0 + floor * px + 15, 'surface', { soft: true }));
    }
    parts.push(svg('rect', { x: X0, y: Y0, width: WIDE * px, height: DEEP * px, fill: 'none', stroke: COL.ink, 'stroke-width': 1 }));
    parts.push(small(X0 + WIDE * px + 6, Y0 + DEEP * px, `${DEEP} m`, { soft: true }));
    parts.push(small(X0 - 6, Y0 + DEEP * px + 14, 'A model, not to any one place.', { soft: true }));
    redraw(g, ...parts);
    const fresh = bs.filter((b) => b.core > 0.05 && b.y < 2);
    const top = bs.filter((b) => b.y < 2);
    const big = Math.max(0, ...fresh.map((b) => b.core));
    const d = rotDepth(kyr, 0.5);
    f.readout.textContent = stripped
      ? fresh.length
        ? `Erosion has washed the loose grus away. The corestones that were buried in it are left sitting on the fresh rock below, rounded boulders up to ${big.toFixed(1)} m across: a tor.`
        : 'Erosion has washed the grus away, but near the surface every block had rotted right through, so no boulders are left to make a tor. Try wider joints or less time.'
      : kyr === 0
        ? `Fresh granite, cut by joints about ${spacing.toFixed(1)} m apart. Water seeps down the joints. Play the time through.`
        : `After ${Math.round(kyr)} thousand years, the granite near the surface has rotted about ${d < 1 ? `${Math.round(d * 100)} cm` : `${d.toFixed(1)} m`} in from each joint. ${fresh.length} of ${top.length} blocks in the top 2 m still have a fresh core${fresh.length ? `, the largest ${big.toFixed(1)} m across` : ''}.`;
    stripBtn.disabled = kyr < 40;
    stripBtn.textContent = stripped ? 'Bury it again' : 'Strip away the grus';
    if (stripped && fresh.length) t.done();
  };
  const js = slider('Joint spacing', 1, 4, 0.5, spacing, (v) => `${v.toFixed(1)} m`, (v) => { spacing = v; paint(); }, 'water');
  const ts = slider('Time', 0, 300, 5, kyr, (v) => `${Math.round(v)} thousand years`, (v) => { kyr = v; paint(); }, 'iron');
  const play = player(ts, ctx, { seconds: 10 });
  const stripBtn = button('Strip away the grus', () => { stripped = !stripped; paint(); });
  f.controls.append(js.node, ts.node, play.node, stripBtn);
  paint();
  return f.node;
});
