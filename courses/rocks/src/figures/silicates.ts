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
// which the caption says rather than the drawing.
// Goal 'all': look at all five structures.

import { svg } from 'didactics/dom';
import { label, line, redraw } from 'didactics/draw';
import { COL, choices, figure, frame } from './kit';

export type Structure = 'isolated' | 'chain' | 'double' | 'sheet' | 'framework';
export const STRUCTURES: Structure[] = ['isolated', 'chain', 'double', 'sheet', 'framework'];

export const ABOUT: Record<Structure, { name: string; minerals: string; breaks: string; angles: number[] }> = {
  isolated: { name: 'Single tetrahedra', minerals: 'olivine, garnet', breaks: 'Each tetrahedron is held to the next only through metal atoms, about equally in every direction: no cleavage, and grains break unevenly.', angles: [] },
  chain: { name: 'Single chains', minerals: 'pyroxenes such as augite', breaks: 'The chains break apart between each other: two cleavages at about 87° and 93°, so a broken crystal is nearly square in section.', angles: [87] },
  double: { name: 'Double chains', minerals: 'amphiboles such as hornblende; some grow as fibres', breaks: 'Wider chains break apart at a slant: two cleavages at about 56° and 124°, a diamond-shaped section. Grown very long and thin, the chains make fibres.', angles: [56] },
  sheet: { name: 'Sheets', minerals: 'micas, talc, serpentine, clays', breaks: 'Strong sheets held together by weak bonds between them: one perfect cleavage, so the crystal peels.', angles: [0] },
  framework: { name: 'Frameworks', minerals: 'quartz; feldspar', breaks: 'Every oxygen is shared in three dimensions. Quartz has no cleavage at all; feldspar cleaves in two directions, along planes where its tucked-in metal atoms sit.', angles: [] },
};

const W = 400;
const H = 210;

/** A tetrahedron seen from above: a triangle pointing up or down, with its silicon. */
function tet(x: number, y: number, s: number, up: boolean): SVGElement[] {
  const h = (s * Math.sqrt(3)) / 2;
  const pts = up ? [[x, y - (2 * h) / 3], [x - s / 2, y + h / 3], [x + s / 2, y + h / 3]] : [[x, y + (2 * h) / 3], [x - s / 2, y - h / 3], [x + s / 2, y - h / 3]];
  return [
    svg('polygon', { points: pts.map((p) => p.join(',')).join(' '), fill: 'rgba(91,127,168,0.18)', stroke: COL.strong, 'stroke-width': 1.2 }),
    ...pts.map(([px, py]) => svg('circle', { cx: px, cy: py, r: 2.6, fill: COL.oxygen })),
    svg('circle', { cx: x, cy: y, r: 2, fill: COL.silicon }),
  ];
}

function structureDrawing(s: Structure): SVGElement[] {
  const out: SVGElement[] = [];
  const size = 22;
  const h = (size * Math.sqrt(3)) / 2;
  if (s === 'isolated') {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      out.push(...tet(40 + i * 44, 60 + j * 46, size, (i + j) % 2 === 0));
      if (i < 3) out.push(svg('circle', { cx: 62 + i * 44, cy: 83 + j * 46, r: 4, fill: COL.metal }));
    }
  } else if (s === 'chain' || s === 'double') {
    const rows = s === 'chain' ? [60, 140] : [52, 52 + h, 140, 140 + h];
    rows.forEach((y, r) => {
      for (let i = 0; i < 7; i++) out.push(...tet(30 + i * size / 1 + (r % 2 ? size / 2 : 0) + (s === 'double' && r % 2 ? 0 : 0), y, size, (i + r) % 2 === 0));
    });
    // Metal atoms between the chains, where they break apart.
    for (let i = 0; i < 6; i++) out.push(svg('circle', { cx: 40 + i * 26, cy: s === 'chain' ? 100 : 105, r: 4, fill: COL.metal }));
    out.push(line(20, s === 'chain' ? 100 : 105, 200, s === 'chain' ? 100 : 105, COL.weak, 1.4, { 'stroke-dasharray': '4 3' }));
  } else if (s === 'sheet') {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) out.push(...tet(28 + i * size + (r % 2 ? size / 2 : 0) - (r % 2 ? 0 : 0), 52 + r * h, size, (i + r) % 2 === 0));
    out.push(label(110, 168, 'the next sheet sits on top, held weakly', { size: 'small', anchor: 'middle', soft: true }));
    out.push(line(20, 180, 200, 180, COL.weak, 1.4, { 'stroke-dasharray': '4 3' }));
  } else {
    for (let r = 0; r < 5; r++) for (let i = 0; i < 8; i++) out.push(...tet(28 + i * size + (r % 2 ? size / 2 : 0), 46 + r * h, size, (i + r) % 2 === 0));
    out.push(label(110, 190, 'and more layers linked above and below', { size: 'small', anchor: 'middle', soft: true }));
  }
  return out;
}

function section(s: Structure): SVGElement[] {
  const cx = 320;
  const cy = 110;
  const out: SVGElement[] = [label(cx, 36, 'broken across', { size: 'small', anchor: 'middle', soft: true })];
  const a = ABOUT[s].angles;
  if (s === 'isolated' || s === 'framework') {
    out.push(svg('path', { d: `M${cx - 40},${cy} q10,-45 45,-42 q40,8 35,40 q-5,42 -40,40 q-38,-2 -40,-38 Z`, fill: s === 'isolated' ? COL.olivine : COL.quartz, stroke: COL.ink, 'stroke-width': 1.2 }));
    out.push(svg('path', { d: `M${cx - 15},${cy + 10} q10,-12 25,0`, fill: 'none', stroke: COL.soft }));
  } else if (s === 'sheet') {
    out.push(svg('rect', { x: cx - 50, y: cy - 30, width: 100, height: 60, fill: COL.mica, stroke: COL.ink }));
    for (let i = 1; i < 8; i++) out.push(line(cx - 50, cy - 30 + i * 7.5, cx + 50, cy - 30 + i * 7.5, COL.weak, 1.2, { 'stroke-dasharray': '4 3' }));
  } else {
    // A prism section bounded by the two cleavages.
    const ang = (a[0] * Math.PI) / 180;
    const r = 44;
    const p = [[cx, cy - r * Math.cos(ang / 2)], [cx + r * Math.sin(ang / 2), cy], [cx, cy + r * Math.cos(ang / 2)], [cx - r * Math.sin(ang / 2), cy]];
    if (s === 'chain') {
      // Pyroxene: nearly square, corners cut.
      out.push(svg('polygon', { points: `${cx - 30},${cy - 40} ${cx + 30},${cy - 40} ${cx + 42},${cy - 28} ${cx + 42},${cy + 28} ${cx + 30},${cy + 40} ${cx - 30},${cy + 40} ${cx - 42},${cy + 28} ${cx - 42},${cy - 28}`, fill: '#2c3324', stroke: COL.ink }));
      for (let i = -2; i <= 2; i++) out.push(line(cx - 30 + i * 12, cy - 30, cx + 30 + i * 12, cy + 30, COL.weak, 1.1, { 'stroke-dasharray': '3 3' }), line(cx + 30 + i * 12, cy - 30, cx - 30 + i * 12, cy + 30, COL.weak, 1.1, { 'stroke-dasharray': '3 3' }));
    } else {
      out.push(svg('polygon', { points: p.map((q) => q.join(',')).join(' '), fill: COL.hornblende, stroke: COL.ink }));
      for (let i = -2; i <= 2; i++) {
        // Lines parallel to each pair of opposite sides: the two cleavage directions.
        const along = (a: number[], b: number[], k: number) => line(a[0] + (cx - a[0]) * k, a[1] + (cy - a[1]) * k, b[0] + (cx - b[0]) * k, b[1] + (cy - b[1]) * k, COL.weak, 1.1, { 'stroke-dasharray': '3 3' });
        out.push(along(p[0], p[1], (i + 2) / 4), along(p[1], p[2], (i + 2) / 4));
      }
    }
    out.push(label(cx, cy + 64, `cleavages at ${a[0]}° and ${180 - a[0]}°`, { size: 'small', anchor: 'middle' }));
  }
  return out;
}

export const silicatesFigure = figure(['all'], (_ctx, t) => {
  const f = frame(W, H, 4);
  const g = svg('g');
  f.svg.append(g);
  const seen = new Set<Structure>();
  const paint = (s: Structure) => {
    seen.add(s);
    redraw(g, label(16, 18, `${ABOUT[s].name}: ${ABOUT[s].minerals}`, { bold: true }), ...structureDrawing(s), ...section(s));
    f.readout.textContent = ABOUT[s].breaks;
    if (seen.size === STRUCTURES.length) t.done();
  };
  const pick = choices(STRUCTURES.map((s) => ABOUT[s].name), (i) => paint(STRUCTURES[i]));
  f.controls.append(pick.node);
  pick.pick(0);
  return f.node;
});
