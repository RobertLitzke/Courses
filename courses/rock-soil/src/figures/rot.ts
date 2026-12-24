// Lesson 1, How rock rots: the three chemical attacks (a still), and jointed
// granite rotting inward from its joints underground, then stripped by
// erosion to leave a tor (Linton's two stages).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { COL, button, figure, player, slider } from './kit';
import { grain, grit, LOOK, pathOf } from './look';

const W = 400;

// ---- The three attacks (still) ----------------------------------------------------------------------

/** Ions carried off to the right of (x, y), in the water. */
const ions = (x: number, y: number, n: number) =>
  Array.from({ length: n }, (_, i) => svg('circle', { cx: x + Math.floor(i / 2) * 10, cy: y + (i % 2) * 11 + Math.floor(i / 2) * 3, r: 3.6, fill: COL.ion }));

export const attacksStill = () => {
  const s = LOOK.still(W, 268);
  const [ink, plum] = [LOOK.color.ink, LOOK.deep(COL.ion)];
  const water = (x: number) => svg('path', { d: `M${x - 54},76q9,-5 18,0t18,0t18,0t18,0t18,0t18,0v52h-108Z`, fill: '#b9d3e2', opacity: 0.6 });
  const off = (x1: number, y: number) => svg('path', { d: `M${x1},${y}h17m-5,-4l5,4l-5,4`, fill: 'none', stroke: plum, 'stroke-width': 1.8 });
  const col = (cx: number, title: string, mineral: string, tone: string, goes: readonly string[], stays: readonly string[]) => [
    LOOK.ink(cx, 24, title, { as: 'title', anchor: 'middle' }), LOOK.ink(cx, 42, mineral, { anchor: 'middle', color: LOOK.deep(tone) }), water(cx),
    LOOK.ink(cx - 54, 152, 'goes', { color: plum }), ...goes.map((t, i) => LOOK.soft(cx - 54, 168 + i * 15, t)),
    LOOK.ink(cx - 54, 219, 'stays', { color: LOOK.deep(tone) }), ...stays.map((t, i) => LOOK.soft(cx - 54, 235 + i * 15, t)),
  ];
  s.svg.append(
    // Calcite: the grain shrinks from its old outline, its ions leaving whole.
    ...col(68, 'Dissolving', 'calcite (marble)', COL.quartz, ['all of it, as ions'], ['nothing']),
    svg('rect', { x: 20, y: 82, width: 54, height: 40, rx: 3, fill: '#fffaf0', 'fill-opacity': 0.4, stroke: ink, 'stroke-width': 1, 'stroke-dasharray': '3 3' }),
    svg('path', { d: 'M36,91l22,-2l7,10l-4,12l-20,3l-9,-9Z', fill: '#fffaf0', stroke: ink, 'stroke-width': 1.3 }), off(70, 102), ...ions(94, 92, 6),
    // Feldspar: the same block, turned to sheets of clay from its cracks.
    ...col(200, 'Hydrolysis', 'feldspar', COL.clay, ['potassium,', 'sodium, calcium'], ['clay']),
    svg('rect', { x: 152, y: 82, width: 54, height: 40, rx: 3, fill: COL.feldspar }), ...[88, 97, 106, 115].map((y, i) => svg('path', { d: `M${152 + (i % 2) * 5},${y}h${49 - (i % 2) * 6}`, stroke: '#8f3d1f', 'stroke-width': 3.4, 'stroke-linecap': 'round' })),
    svg('rect', { x: 152, y: 82, width: 54, height: 40, rx: 3, fill: 'none', stroke: ink, 'stroke-width': 1.3 }), off(209, 102), ...ions(232, 94, 4),
    // Biotite: rust from its edges, pushing its leaves apart.
    ...col(332, 'Oxidation', 'biotite, olivine', COL.iron, ['little: the iron', 'takes up oxygen'], ['rust, and a flake', 'that has swelled']),
    svg('path', { d: 'M296,86q34,-10 68,0v34q-34,10 -68,0Z', fill: '#c9703c' }),
    ...[0, 1, 2, 3].map((i) => svg('path', { d: `M304,${91 + i * 8.6}q26,${(i - 1.5) * 4} 52,0`, stroke: COL.mica, 'stroke-width': 4.6, fill: 'none', 'stroke-linecap': 'round' })),
  );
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

let made = 0;
/** Granite to fill with: gray quartz, pink feldspar and black mica, grown together. */
function granite(): { node: SVGElement; fill: string } {
  const id = `granite-${++made}`;
  const rng = makeRng(8);
  const specks = (n: number, r: number, fill: string) => svg('path', { fill, d: Array.from({ length: n }, () => pathOf(grain(3 + rng() * 34, 3 + rng() * 34, r * (0.7 + rng() * 0.6), rng))).join('') });
  return { fill: `url(#${id})`, node: svg('pattern', { id, width: 40, height: 40, patternUnits: 'userSpaceOnUse' }, svg('rect', { width: 40, height: 40, fill: '#a9a6a3' }), specks(14, 3, '#c9a49a'), specks(12, 2.4, '#c6c4be'), specks(13, 1.5, '#4a4643')) };
}

export const corestonesFigure = figure(['tor'], (ctx, t) => {
  const f = LOOK.frame(W, 292, 4);
  const g = svg('g');
  const px = 28; // units per metre
  const [X0, Y0] = [32, 46];
  const [wide, deep] = [WIDE * px, DEEP * px];
  const rock = granite();
  const grus = svg('g', {}, svg('rect', { x: X0, y: Y0, width: wide, height: deep, fill: '#ecd9ac' }), grit(X0 + 5, Y0 + 4, wide - 10, deep - 8, { sand: 34, silt: 0, clay: 9 }, 5));
  const air = svg('rect', { x: X0 - 1, width: wide + 2, y: 0, height: Y0, fill: LOOK.paper[0] });
  f.svg.append(rock.node, grus, air, g,
    ...[0, 2, 4, 6, 8].map((m) => LOOK.soft(X0 - 5, Y0 + m * px + 4, `${m}`, { anchor: 'end' })), LOOK.soft(X0 + wide, 286, 'meters down on the left; a model, not any one place', { anchor: 'end' }));
  let spacing = 2;
  let kyr = 0;
  let stripped = false;
  const paint = () => {
    const bs = blocks(spacing, kyr);
    const parts: SVGElement[] = [];
    // Below the stripped surface: where the rock is still nearly whole.
    const floor = stripped ? (bs.find((b) => b.inset < 0.12 * Math.min(b.w, b.h))?.y ?? DEEP) : 0;
    air.setAttribute('height', String(Y0 + floor * px));
    const core = (b: Block, dy = 0) => {
      const [cw, ch] = [b.w - 2 * b.inset, b.h - 2 * b.inset];
      if (cw <= 0.05 || ch <= 0.05) return;
      const r = Math.min(cw, ch) / 2 * Math.min(1, (b.inset * 5) / Math.min(b.w, b.h) + (b.inset > 0 ? 0.1 : 0));
      const box = { x: X0 + (b.x + b.inset) * px, y: Y0 + (b.y + b.inset) * px + dy, width: cw * px, height: ch * px, rx: r * px };
      parts.push(svg('rect', { ...box, fill: rock.fill }), svg('rect', { ...box, y: box.y + 0.8, height: Math.max(0.1, box.height - 1.6), fill: 'none', stroke: '#fff6e2', 'stroke-width': 1.4, opacity: kyr ? 0.7 : 0.25, 'stroke-dasharray': `${box.width * 0.9} ${box.width * 3 + box.height * 3}` }), svg('rect', { ...box, fill: 'none', stroke: '#5f5a55', 'stroke-width': kyr ? 0.9 : 0 }));
    };
    const surface = (y: number, color: string, dash = '') => svg('path', { d: `M${X0},${y}H${X0 + wide}`, stroke: color, 'stroke-width': dash ? 1.3 : 3, ...(dash ? { 'stroke-dasharray': dash } : {}) });
    const d = rotDepth(kyr, 0.5);
    const far = d < 1 ? `${Math.round(d * 100)} cm` : `${d.toFixed(1)} m`;
    if (!stripped) {
      bs.forEach((b) => core(b));
      // The joints, where water gets in.
      const dyj = spacing * 0.8;
      let way = '';
      for (let x = spacing; x < WIDE - 1e-9; x += spacing) way += `M${X0 + x * px},${Y0}v${deep}`;
      for (let y = dyj; y < DEEP - 1e-9; y += dyj) way += `M${X0},${Y0 + y * px}h${wide}`;
      parts.push(svg('path', { d: way, stroke: '#cfe6f3', 'stroke-width': 2.6, opacity: 0.7 }), svg('path', { d: way, stroke: LOOK.deep(COL.water), 'stroke-width': 1.3 }));
      parts.push(surface(Y0, COL.organic), LOOK.ink(X0, 22, kyr ? `${Math.round(kyr)} thousand years` : 'Fresh granite', { as: 'title' }), LOOK.soft(X0 + wide, kyr ? 39 : 22, kyr ? `rotted ${far} in from each joint` : 'blue: joints, where water seeps', { anchor: 'end' }), LOOK.soft(X0, 39, 'ground surface'));
    } else {
      // Erosion has carried off the grus above the floor; the cores that were above it settle onto it.
      bs.filter((b) => b.y + b.h > floor + 1e-9).forEach((b) => core(b));
      const cols = new Map<number, Block[]>();
      for (const b of bs.filter((b) => b.y + b.h <= floor + 1e-9)) cols.set(b.x, [...(cols.get(b.x) ?? []), b]);
      for (const col of cols.values()) {
        let top = floor;
        for (const b of [...col].sort((a, c) => c.y - a.y)) {
          if (Math.min(b.w, b.h) - 2 * b.inset <= 0.05) continue;
          const y = top - Math.max(0, b.h - 2 * b.inset);
          core(b, (y - (b.y + b.inset)) * px);
          top = y;
        }
      }
      parts.push(surface(Y0, LOOK.color.soft, '5 4'), surface(Y0 + floor * px, COL.organic), LOOK.soft(X0, 39, 'the old ground surface'), LOOK.ink(X0, 22, `Stripped after ${Math.round(kyr)} thousand years`, { as: 'title' }));
    }
    redraw(g, ...parts);
    const top = bs.filter((b) => b.y < 2);
    const fresh = top.filter((b) => b.core > 0.05);
    const big = Math.max(0, ...fresh.map((b) => b.core));
    f.readout.textContent = stripped
      ? fresh.length
        ? `Erosion has washed the loose grus away. The corestones that were buried in it are left sitting on the fresh rock below, rounded boulders up to ${big.toFixed(1)} m across: a tor.`
        : 'Erosion has washed the grus away, but near the surface every block had rotted right through, so no boulders are left to make a tor. Try wider joints or less time.'
      : kyr === 0
        ? `Fresh granite, cut by joints about ${spacing.toFixed(1)} m apart. Water seeps down the joints. Play the time through.`
        : `Water reaches a corner from several joints at once, so corners rot first and the blocks go round. ${fresh.length} of ${top.length} blocks in the top 2 m still have a fresh core${fresh.length ? `, the largest ${big.toFixed(1)} m across` : ''}. The loose sand is grus.`;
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
