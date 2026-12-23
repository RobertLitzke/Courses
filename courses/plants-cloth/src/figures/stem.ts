// Lesson 1, 'stem': a flax stem cut across, ring by ring, with one fiber
// bundle enlarged.
//
// For: finding where the linen fiber sits in the stem, a ring of thick-walled
// bundles between the soft green skin and the sugar tubes, outside the wood.

import { svg } from 'didactics/dom';
import { hexagon } from 'didactics/draw';
import { COL } from './kit';
import { cell, INK, LOOK, pen, through, wash } from './look';

export function stemStill() {
  const [W, H] = [400, 330];
  const s = LOOK.still(W, H);
  const { ink, soft, deep } = LOOK;
  const [cx, cy, R] = [112, 122, 102];
  const ring = (r: number, fill: string, alpha = 1, line = 0) => svg('circle', { cx, cy, r, fill, 'fill-opacity': alpha, stroke: INK, 'stroke-width': line });
  // Small cells round a ring: how many, how far out, how big.
  const cells = (n: number, r: number, size: number, color: string, alpha: number) => Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const d = through(cell(cx + r * Math.cos(a), cy + r * Math.sin(a), size, size, i + 2, 0.4), true);
    return svg('g', {}, wash(d, color, alpha, [0.6, 0.4]), pen(d, 0.7, deep(color)));
  });
  const bundles = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const [x, y] = [cx + (R - 24) * Math.cos(a), cy + (R - 24) * Math.sin(a)];
    return svg('ellipse', { cx: x.toFixed(1), cy: y.toFixed(1), rx: 7.6, ry: 5.6, transform: `rotate(${((a * 180) / Math.PI + 90).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})`, fill: COL.fibre, stroke: INK, 'stroke-width': 1 });
  });
  const pick = -4 * (Math.PI * 2 / 28);
  const [px, py] = [cx + (R - 24) * Math.cos(pick), cy + (R - 24) * Math.sin(pick)];
  // The bundle, close up: thick walls glued with pectin, a pin-hole of space in each.
  const [bx, by] = [312, 62];
  const close: SVGElement[] = [];
  for (const [v, us] of [[-1.73, [-1, 0, 1]], [-0.87, [-1.5, -0.5, 0.5, 1.5]], [0, [-2, -1, 0, 1, 2]], [0.87, [-1.5, -0.5, 0.5, 1.5]], [1.73, [-1, 0, 1]]] as [number, number[]][]) {
    for (const u of us) {
      const [x, y] = [bx + u * 20, by + v * 20];
      close.push(hexagon(x, y, 11.4, { fill: COL.fibre, stroke: COL.pectin, 'stroke-width': 1.8 }, Math.PI / 6), hexagon(x, y, 6.4, { fill: 'none', stroke: '#ffffff', 'stroke-width': 0.8, opacity: 0.6 }, Math.PI / 6), svg('circle', { cx: x, cy: y, r: 1.7, fill: INK }));
    }
  }
  const tags: [string, string, number, string][] = [
    ['skin', '', R - 1, COL.leaf],
    ['cortex', 'soft green cells', R - 11, COL.leaf],
    ['fiber bundles, the bast', '', R - 24, COL.fibre],
    ['phloem', 'carries sugar', R - 36, COL.sugar],
    ['wood', 'the shive', R - 60, COL.wood],
    ['hollow center', '', 10, COL.soft],
  ];
  s.svg.append(
    ring(R, COL.leaf, 0.85, 1.4), ring(R - 4, '#cfe0b4'),
    ...cells(58, R - 9, 8.6, COL.leaf, 0.35), ...cells(48, R - 18, 8.6, COL.leaf, 0.28),
    ...bundles,
    ring(R - 31, COL.sugar, 0.55, 0.8), ...cells(52, R - 35.5, 6.6, COL.sugar, 0.4),
    ring(R - 41, COL.wood, 0.92, 1),
    ...Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * Math.PI * 2; return svg('path', { d: `M${(cx + 24 * Math.cos(a)).toFixed(1)},${(cy + 24 * Math.sin(a)).toFixed(1)} L${(cx + (R - 43) * Math.cos(a)).toFixed(1)},${(cy + (R - 43) * Math.sin(a)).toFixed(1)}`, stroke: '#e8d9bd', 'stroke-width': 0.9, opacity: 0.5 }); }),
    ring(21, LOOK.paper[0], 1, 1),
    // From the ring to the close-up.
    svg('path', { d: `M${px.toFixed(1)},${(py - 11).toFixed(1)} L${bx - 56},12 M${px.toFixed(1)},${(py + 11).toFixed(1)} L${bx - 56},112`, stroke: INK, 'stroke-width': 1, opacity: 0.6 }),
    svg('circle', { cx: px, cy: py, r: 11.5, fill: 'none', stroke: INK, 'stroke-width': 1.8 }),
    svg('rect', { x: bx - 56, y: 12, width: 124, height: 100, rx: 6, fill: '#ffffff', 'fill-opacity': 0.45, stroke: INK, 'stroke-width': 1 }),
    ...close,
    ink(bx + 6, 129, 'One bundle: 10 to 40 cells', { anchor: 'middle' }),
    soft(bx + 6, 144, 'thick walls, a pinhole', { anchor: 'middle' }), soft(bx + 6, 158, 'of space inside', { anchor: 'middle' }),
    // The names, each led to its ring along one radius.
    ...tags.flatMap(([name, more, r], i) => {
      const y = 196 + i * 22;
      const a = 0.9;
      const [x0, y0] = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      const w = name.length * 7.7;
      return [
        svg('path', { d: `M${x0.toFixed(1)},${y0.toFixed(1)} L${212},${y - 4}`, stroke: LOOK.paper[0], 'stroke-width': 3, opacity: 0.6 }),
        svg('path', { d: `M${x0.toFixed(1)},${y0.toFixed(1)} L${212},${y - 4}`, stroke: INK, 'stroke-width': 1.1 }), svg('circle', { cx: x0, cy: y0, r: 2.6, fill: INK }),
        ink(217, y, name, i === 2 ? { color: '#7a5c12' } : {}), ...(more ? [soft(217 + w + 6, y, more)] : []),
      ];
    }),
    soft(cx, 246, 'about 2.5 mm', { anchor: 'middle' }), soft(cx, 260, 'across', { anchor: 'middle' }),
  );
  return { node: s.node };
}
