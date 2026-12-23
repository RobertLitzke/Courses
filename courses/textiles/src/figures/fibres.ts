// Lesson 2: the four old fibres as a microscope shows them. The reader should
// be able to match a fibre's shape to how it behaves: cotton's flat twisted
// ribbon grips its neighbors, wool's scales catch, silk's smooth three-sided
// rod shines. Each is drawn along its length with its cross-section beside
// it, on the dark ground, lit from the upper left. A still: nothing changes.

import { svg } from 'didactics/dom';
import { blend } from '../../../../models/diagram-art/src/tone';
import { LOOK } from './look';
import { lit } from './pieces';

const [W, H] = [400, 376];
const [X0, X1, CX] = [16, 306, 354];
const DARK = '#0d1130';
type P = [number, number];
const poly = (pts: P[]) => pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
const xs = (step: number) => Array.from({ length: Math.floor((X1 - X0) / step) + 1 }, (_, i) => X0 + i * step);

/** Cotton: a flat ribbon that turns over every so often, showing one face and then the other, with the collapsed hollow as a line down it. */
function cotton(y: number): SVGElement[] {
  const dye = '#e6dcc2';
  const faces = [lit(dye), lit(blend(dye, DARK, 0.2))];
  const LONG = 58;
  const at = (x: number) => 14 * Math.cos(((x - X0) / LONG) * Math.PI);
  const parts: SVGElement[] = faces.map((f) => f.defs);
  for (let k = 0; k <= 5; k++) {
    const from = X0 + (k - 0.5) * LONG;
    const span = Array.from({ length: 21 }, (_, i) => from + (i / 20) * LONG).filter((x) => x >= X0 && x <= X1);
    parts.push(svg('polygon', { points: poly([...span.map((x): P => [x, y - Math.abs(at(x)) - 1.6]), ...span.reverse().map((x): P => [x, y + Math.abs(at(x)) + 1.6])]), fill: faces[k % 2].url }));
  }
  parts.push(svg('path', { d: `M${xs(4).map((x) => `${x},${(y + at(x) * 0.25).toFixed(1)}`).join('L')}`, fill: 'none', stroke: '#8d7a56', 'stroke-width': 1.6, opacity: 0.8 }),
    svg('path', { d: `M${CX - 22},${y - 3} C${CX - 24},${y + 9} ${CX - 8},${y + 11} ${CX},${y + 7} S${CX + 24},${y + 6} ${CX + 22},${y - 4} S${CX + 6},${y - 9} ${CX},${y - 5} S${CX - 20},${y - 12} ${CX - 22},${y - 3} Z`, fill: faces[0].url }),
    svg('path', { d: `M${CX - 13},${y} Q${CX},${y + 4} ${CX + 13},${y}`, fill: 'none', stroke: DARK, 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
  return parts;
}

/** Flax: a straight stiff rod with a cross-mark at each node, and a many-sided section with a small hollow. */
function flax(y: number): SVGElement[] {
  const body = lit('#c3b17c');
  const parts = [body.defs, svg('rect', { x: X0, y: y - 11, width: X1 - X0, height: 22, rx: 2, fill: body.url })];
  for (let x = X0 + 26; x < X1 - 10; x += 48) {
    parts.push(svg('path', { d: `M${x - 4},${y - 11} L${x + 4},${y + 11} M${x + 5},${y - 11} L${x - 3},${y + 11}`, stroke: '#5e4f2c', 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
      svg('rect', { x: x - 5, y: y - 12.5, width: 11, height: 25, rx: 3, fill: '#ffffff', opacity: 0.14 }));
  }
  return [...parts, svg('polygon', { points: poly([[CX - 16, y - 5], [CX - 5, y - 15], [CX + 12, y - 11], [CX + 17, y + 4], [CX + 4, y + 15], [CX - 13, y + 10]]), fill: body.url, 'stroke-linejoin': 'round' }), svg('circle', { cx: CX + 0.5, cy: y, r: 2.6, fill: DARK })];
}

/** Wool: a thick crimped rod under scales that overlap like shingles, all pointing one way. */
function wool(y: number): SVGElement[] {
  const body = lit('#ead8b4');
  const mid = (x: number) => y + 5 * Math.sin((x - X0) / 34);
  const R = 15;
  const parts = [body.defs, svg('polygon', { points: poly([...xs(4).map((x): P => [x, mid(x) - R]), ...xs(4).reverse().map((x): P => [x, mid(x) + R])]), fill: body.url })];
  // From the right, so each scale lies over the root of the next one along.
  xs(13).slice(1).reverse().forEach((x, i) => {
    const m = mid(x);
    parts.push(svg('path', { d: `M${x - 13},${m - R} L${x + 1},${m - R - 1.8} Q${x + 7},${m - 6} ${x + 3 + (i % 3)},${m + 1} Q${x + 6},${m + 8} ${x},${m + R + 1.8} L${x - 13},${m + R} Z`, fill: body.url }),
      svg('path', { d: `M${x + 1},${m - R - 1.8} Q${x + 7},${m - 6} ${x + 3 + (i % 3)},${m + 1} Q${x + 6},${m + 8} ${x},${m + R + 1.8}`, fill: 'none', stroke: '#6d5638', 'stroke-width': 1.5 }));
  });
  return [...parts, svg('circle', { cx: CX, cy: y, r: 18, fill: body.url }), svg('circle', { cx: CX, cy: y, r: 16.6, fill: 'none', stroke: '#6d5638', 'stroke-width': 1.2, 'stroke-dasharray': '11 2.5' })];
}

/** Silk: a smooth, even rod with one clean highlight, three-sided with round corners. */
function silk(y: number): SVGElement[] {
  const body = lit('#efe6d6', { shine: 0.9 });
  const tri = `M${CX},${y - 12} Q${CX + 5},${y - 12} ${CX + 13},${y + 5} Q${CX + 14},${y + 11} ${CX + 8},${y + 11} H${CX - 8} Q${CX - 14},${y + 11} ${CX - 13},${y + 5} Q${CX - 5},${y - 12} ${CX},${y - 12} Z`;
  return [body.defs, svg('rect', { x: X0, y: y - 8.5, width: X1 - X0, height: 17, rx: 8, fill: body.url }), svg('rect', { x: X0 + 6, y: y - 5.4, width: X1 - X0 - 12, height: 3.2, rx: 1.6, fill: '#ffffff' }),
    svg('path', { d: tri, fill: body.url }), svg('path', { d: `M${CX - 4},${y - 5} L${CX - 9},${y + 5}`, stroke: '#ffffff', 'stroke-width': 2.6, 'stroke-linecap': 'round' })];
}

export function fibresStill(): { node: HTMLElement } {
  const s = LOOK.still(W, H, LOOK.dusk);
  const rows: [string, string, (y: number) => SVGElement[]][] = [
    ['Cotton', 'a flattened, twisted ribbon; one cell, about 3 cm long', cotton],
    ['Flax (linen)', 'straight bundles from the stem, with nodes; 25 to 120 cm', flax],
    ['Wool', 'protein hair covered in scales, crimped; 5 to 15 cm', wool],
    ['Silk', 'one smooth filament, several hundred meters long', silk],
  ];
  rows.forEach(([name, note, draw], i) => {
    const y = 22 + i * 91;
    if (i) s.svg.append(svg('line', { x1: X0, y1: y - 17, x2: 384, y2: y - 17, stroke: LOOK.color.pale, 'stroke-width': 0.8, opacity: 0.3 }));
    s.svg.append(LOOK.cream(X0, y, name, { as: 'title' }), LOOK.pale(X0, y + 16, note), ...draw(y + 43));
  });
  s.svg.append(LOOK.pale(384, 22, 'cut across', { anchor: 'end' }));
  return { node: s.node };
}
