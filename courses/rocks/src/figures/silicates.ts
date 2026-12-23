// Lesson 8: the silicate builder. Every common rock-forming mineral is built
// from the same unit, a silicon atom inside four oxygens (a tetrahedron,
// drawn from above as a triangle with the silicon at its centre). How the
// tetrahedra share oxygens sets the structure, and the structure sets how the
// mineral breaks: isolated tetrahedra (olivine, garnet: no cleavage), single
// chains (pyroxenes: two cleavages at about 87° and 93°), double chains
// (amphiboles: two at about 56° and 124°, and sometimes fibres), sheets
// (micas, talc, serpentine, clays: one cleavage) and frameworks (quartz: none;
// feldspar: two, where its potassium, sodium or calcium sit). On the right,
// the section a broken crystal shows across its length, with its cleavage
// directions dashed in the weak-bond orange. Frameworks are strong in every
// direction; feldspar's cleavage comes from the atoms tucked into its gaps,
// so quartz and feldspar are drawn side by side.
// Goal 'all': look at all five structures.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { choices, figure } from './kit';
import { DUSK, cream, frame, mix, pale } from './art';

export type Structure = 'isolated' | 'chain' | 'double' | 'sheet' | 'framework';
export const STRUCTURES: Structure[] = ['isolated', 'chain', 'double', 'sheet', 'framework'];

export const ABOUT: Record<Structure, { name: string; minerals: string; breaks: string; angles: number[] }> = {
  isolated: { name: 'Single tetrahedra', minerals: 'olivine, garnet', breaks: 'Each tetrahedron is held to the next only through metal atoms, about equally in every direction: no cleavage, and grains break unevenly.', angles: [] },
  chain: { name: 'Single chains', minerals: 'pyroxenes such as augite', breaks: 'The chains break apart between each other: two cleavages at about 87° and 93°, so a broken crystal is nearly square in section.', angles: [87] },
  double: { name: 'Double chains', minerals: 'amphiboles such as hornblende; some grow as fibres', breaks: 'Wider chains break apart at a slant: two cleavages at about 56° and 124°, a diamond-shaped section. Grown very long and thin, the chains make fibres.', angles: [56] },
  sheet: { name: 'Sheets', minerals: 'micas, talc, serpentine, clays', breaks: 'Strong sheets held together by weak bonds between them: one perfect cleavage, so the crystal peels.', angles: [0] },
  framework: { name: 'Frameworks', minerals: 'quartz, feldspar', breaks: 'Every oxygen is shared in three dimensions. Quartz has no cleavage at all; feldspar cleaves in two directions, along planes where its tucked-in metal atoms sit.', angles: [] },
};

const W = 400;
const H = 262;

const SPLIT = '#ffb070';
const METAL = '#cfd5de';
/** Where the structure comes apart: the weak direction, in one orange everywhere. */
const splits = (x1: number, y1: number, x2: number, y2: number, width = 2) => svg('line', { x1, y1, x2, y2, stroke: SPLIT, 'stroke-width': width, 'stroke-dasharray': '6 4', 'stroke-linecap': 'round' });

/** A tetrahedron seen from above: a triangle pointing up or down, its silicon under the middle. */
function tet(x: number, y: number, s: number, up: boolean): SVGElement[] {
  const h = (s * Math.sqrt(3)) / 2;
  const k = up ? 1 : -1;
  const pts = [[x, y - (k * 2 * h) / 3], [x - s / 2, y + (k * h) / 3], [x + s / 2, y + (k * h) / 3]];
  return [
    svg('polygon', { points: pts.map((p) => p.join(',')).join(' '), fill: '#7fa3d0', 'fill-opacity': 0.55, stroke: '#d7e4f5', 'stroke-width': 1.1, 'stroke-linejoin': 'round' }),
    ...pts.map(([px, py]) => svg('circle', { cx: px, cy: py, r: 3.6, fill: '#e2776f' })),
    svg('circle', { cx: x, cy: y, r: 2.6, fill: '#2c3f63' }),
  ];
}

const metal = (x: number, y: number) => svg('circle', { cx: x, cy: y, r: 5.2, fill: METAL, stroke: '#3a3550', 'stroke-width': 0.8 });

function structureDrawing(s: Structure): SVGElement[] {
  const out: SVGElement[] = [];
  const size = 26;
  if (s === 'isolated') {
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
      out.push(...tet(30 + i * 43, 66 + j * 42, size, (i + j) % 2 === 0));
      if (i < 4 && j < 3) out.push(metal(51.5 + i * 43, 87 + j * 42));
    }
  } else {
    // A chain: each tetrahedron shares two corners with its neighbors along the chain, and its third points up and down by turns.
    const n = s === 'double' ? 9 : 7;
    const w = 196 / n;
    const tall = (w * Math.sqrt(3)) / 2;
    const row = (y: number, flip: boolean, x0 = 16) => { for (let i = 0; i < n; i++) { const up = (i % 2 === 0) !== flip; out.push(...tet(x0 + (i + 0.5) * w, y + ((up ? -1 : 1) * tall) / 3, w, up)); } };
    if (s === 'chain') {
      for (const y of [68, 128, 188]) row(y, false);
      for (const y of [98, 158]) { out.push(splits(12, y, 214, y)); for (let i = 0; i < 6; i++) out.push(metal(30 + i * 34, y)); }
    } else if (s === 'double') {
      // Two chains joined at the corners that point toward each other.
      for (const y of [62, 164]) { row(y, false); row(y + 2 * tall, true); }
      out.push(splits(12, 132, 214, 132), ...Array.from({ length: 6 }, (_, i) => metal(30 + i * 34, 132)));
    } else {
      if (s === 'sheet') {
        // Two sheets seen edge on: each is two joined nets with their tips held together by metal atoms, and only a few metal atoms sit between one sheet and the next.
        const flat = (y: number, up: boolean) => { for (let i = 0; i < n; i++) out.push(...tet(16 + (i + 0.5) * w, y + ((up ? -1 : 1) * tall) / 3, w, up)); };
        for (const y of [46, 142]) {
          flat(y, false);
          for (let i = 0; i < n - 1; i++) out.push(metal(16 + (i + 1) * w, y + tall + 4));
          flat(y + 2 * tall + 8, true);
        }
        out.push(splits(12, 122, 214, 122), ...[0, 1, 2].map((i) => metal(46 + i * 68, 122)), pale(113, 220, 'two sheets, seen edge on', { anchor: 'middle' }));
        return out;
      }
      // Chain joined to chain without end, and more nets behind.
      for (let r = 0; r < 3; r++) row(74 + r * 2 * tall, r % 2 === 1, 26);
      out.forEach((e) => e.setAttribute('opacity', '0.4'));
      for (let r = 0; r < 3; r++) row(62 + r * 2 * tall, r % 2 === 1);
      out.push(pale(113, 218, 'joined to more behind and in front', { anchor: 'middle' }));
    }
  }
  return out;
}

/** The end of a broken crystal, seen along its length, with the ways it splits. */
function section(s: Structure): SVGElement[] {
  const [cx, cy] = [314, 122];
  const a = ABOUT[s].angles;
  const out: SVGElement[] = [svg('ellipse', { cx, cy: cy + 60, rx: 56, ry: 7, fill: '#120a16', opacity: 0.35 })];
  const words2 = (one: string, two: string) => out.push(cream(cx, 204, one, { anchor: 'middle', color: a.length ? SPLIT : undefined }), pale(cx, 220, two, { anchor: 'middle' }));
  if (s === 'framework') {
    // The two common ones break differently: quartz in curves, feldspar on two flat planes.
    const [q, p, y] = [278, 352, 112];
    return [
      ...[q, p].map((x) => svg('ellipse', { cx: x, cy: y + 38, rx: 34, ry: 6, fill: '#120a16', opacity: 0.35 })),
      svg('path', { d: `M${q - 31},${y + 4} q4,-36 33,-37 q33,3 30,32 q-4,36 -33,36 q-30,-3 -30,-31 Z`, fill: '#c9d2da' }),
      svg('path', { d: `M${q - 10},${y + 16} q11,-12 26,-3 M${q - 7},${y + 24} q10,-10 20,-2 M${q + 3},${y - 16} q10,1 12,12`, fill: 'none', stroke: '#5d6070', 'stroke-width': 1.8 }),
      svg('rect', { x: p - 31, y: y - 31, width: 62, height: 64, fill: '#d99a84', stroke: '#f6d3c4', 'stroke-width': 1.5 }),
      ...[-10, 10].flatMap((k) => [splits(p + k, y - 29, p + k, y + 31, 1.8), splits(p - 29, y + 1 + k, p + 29, y + 1 + k, 1.8)]),
      cream(q, 172, 'quartz', { anchor: 'middle' }), pale(q, 188, 'no split', { anchor: 'middle' }),
      cream(p, 172, 'feldspar', { anchor: 'middle' }), pale(p, 188, 'two splits', { anchor: 'middle', color: SPLIT }),
    ];
  }
  if (s === 'isolated') {
    const color = '#9aae45';
    out.push(svg('path', { d: `M${cx - 48},${cy + 6} q6,-52 50,-54 q50,4 46,46 q-6,54 -50,54 q-46,-4 -46,-46 Z`, fill: color }),
      svg('path', { d: `M${cx - 38},${cy - 6} q12,-36 42,-36 q-18,14 -20,40 z`, fill: '#ffffff', opacity: 0.32 }),
      svg('path', { d: `M${cx - 14},${cy + 22} q16,-18 38,-4 M${cx - 10},${cy + 32} q14,-14 30,-3 M${cx + 6},${cy - 22} q14,2 18,18`, fill: 'none', stroke: mix(color, '#1a1420', 0.5), 'stroke-width': 1.8 }));
    words2('no split', 'uneven, curved breaks');
  } else if (s === 'sheet') {
    for (let i = 0; i < 7; i++) {
      const y = cy + 42 - i * 11;
      const lift = i === 6 ? 16 : 0;
      out.push(svg('path', { d: `M${cx - 58},${y} L${cx + 40},${y} L${cx + 62},${y - 9 - lift} L${cx - 34},${y - 9} Z`, fill: i % 2 ? '#4a4038' : '#6a5d50' }), svg('path', { d: `M${cx - 58},${y} L${cx + 40},${y} L${cx + 62},${y - 9 - lift}`, fill: 'none', stroke: SPLIT, 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }));
    }
    words2('one split', 'it peels into flakes');
  } else {
    const ang = (a[0] * Math.PI) / 180;
    const cut = (r: number) => [[cx, cy - r * Math.cos(ang / 2)], [cx + r * Math.sin(ang / 2), cy], [cx, cy + r * Math.cos(ang / 2)], [cx - r * Math.sin(ang / 2), cy]];
    // For the wide angle at the sides the diamond stands on its narrow point.
    const p = s === 'double' ? cut(64).map(([x, y]) => [cx + (y - cy), cy + (x - cx)]) : cut(62);
    const color = s === 'chain' ? '#3d4c3f' : '#2f4a3c';
    const id = `sil-${s}`;
    const pts = p.map((q) => q.map((n) => n.toFixed(1)).join(',')).join(' ');
    out.push(svg('polygon', { points: pts, fill: color, stroke: '#a8c4b0', 'stroke-width': 1.5 }), svg('clipPath', { id }, svg('polygon', { points: pts })));
    const inside = svg('g', { 'clip-path': `url(#${id})` });
    for (const [i, j] of [[0, 1], [1, 2]]) for (let k = 1; k < 4; k++) {
      const [q, r, o] = [p[i], p[j], p[(j + 1) % 4]];
      const [dx, dy] = [((o[0] - r[0]) * k) / 4, ((o[1] - r[1]) * k) / 4];
      inside.append(splits(q[0] + dx, q[1] + dy, r[0] + dx, r[1] + dy, 1.6));
    }
    out.push(inside);
    words2(`two splits, ${a[0]}° and ${180 - a[0]}°`, s === 'chain' ? 'nearly square corners' : 'a slanted diamond');
  }
  return out;
}

export const silicatesFigure = figure(['all'], (_ctx, t) => {
  const f = frame(W, H, 4, DUSK);
  const g = svg('g');
  f.svg.append(g);
  const seen = new Set<Structure>();
  const paint = (s: Structure) => {
    seen.add(s);
    const key = (x: number, color: string, name: string, line = false) => [line ? splits(x - 6, 246, x + 14, 246) : svg('circle', { cx: x, cy: 246, r: 4.6, fill: color }), pale(x + (line ? 20 : 9), 250, name)];
    redraw(g, cream(14, 24, ABOUT[s].name, { as: 'title' }), pale(388, 24, ABOUT[s].minerals.split(';')[0], { anchor: 'end' }), ...structureDrawing(s), ...section(s),
      ...key(20, '#e2776f', 'oxygen'), ...key(92, '#2c3f63', 'silicon'), ...key(160, METAL, 'metal'), ...key(228, SPLIT, 'where it splits', true));
    f.readout.textContent = ABOUT[s].breaks;
    if (seen.size === STRUCTURES.length) t.done();
  };
  const pick = choices(STRUCTURES.map((s) => ABOUT[s].name), (i) => paint(STRUCTURES[i]));
  f.controls.append(pick.node);
  pick.pick(0);
  return f.node;
});
