// Lesson 4: the route tree, a still. Ten routes from one receiver split
// out on the left, numbered as many teams do (the Air Coryell way): odd
// numbers break toward the sideline, even numbers toward the middle, and the
// higher numbers are mostly the deeper routes. 9 is straight up the field.
// Numbering differs from team to team.

import { svg } from 'didactics/dom';
import { label, line, polyline, still } from 'didactics/draw';
import { COL } from './kit';

/** Each route as yards from the receiver's spot: x toward the middle of the field, y downfield. */
export const TREE: { n: string; name: string; pts: [number, number][]; at?: [number, number] }[] = [
  { n: '0', name: 'hitch', pts: [[0, 0], [0, 5.5], [0.6, 4.6]], at: [-1, 5] },
  { n: '1', name: 'flat', pts: [[0, 0], [-0.8, 1.5], [-6, 2.6]] },
  { n: '2', name: 'slant', pts: [[0, 0], [0, 2.5], [5.5, 7.5]] },
  { n: '3', name: 'comeback', pts: [[0, 0], [0, 16], [-2.6, 13.4]] },
  { n: '4', name: 'curl', pts: [[0, 0], [0, 12], [0.8, 10.2]] },
  { n: '5', name: 'out', pts: [[0, 0], [0, 10], [-6.5, 10]] },
  { n: '6', name: 'dig', pts: [[0, 0], [0, 13], [9.5, 13]] },
  { n: '7', name: 'corner', pts: [[0, 0], [0, 12], [-6, 18.5]] },
  { n: '8', name: 'post', pts: [[0, 0], [0, 12], [6.5, 19]] },
  { n: '9', name: 'go', pts: [[0, 0], [0, 21]] },
];

export function routeTreeStill(): { node: HTMLElement } {
  const S = 12;
  const X0 = -13, X1 = 14, Y0 = -3, Y1 = 23;
  const W = (X1 - X0) * S, H = (Y1 - Y0) * S;
  const px = (x: number) => (x - X0) * S, py = (y: number) => (Y1 - y) * S;
  const s = still(W, H);
  const parts: SVGElement[] = [svg('rect', { width: W, height: H, fill: COL.turf })];
  for (let y = 5; y < Y1; y += 10) parts.push(svg('rect', { x: 0, y: py(y + 5), width: W, height: 5 * S, fill: COL.turf2 }));
  for (let y = 5; y < Y1; y += 5) parts.push(line(0, py(y), W, py(y), COL.chalk, 1.2, { 'stroke-opacity': 0.6 }));
  parts.push(line(0, py(0), W, py(0), COL.los, 2.5));
  for (const r of TREE) {
    const pts = r.pts.map(([x, y]) => [px(x), py(y)] as [number, number]);
    parts.push(polyline(pts, COL.chalk, 2));
    const [a, b] = [pts[pts.length - 2], pts[pts.length - 1]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    parts.push(svg('path', { d: `M${b[0]} ${b[1]}L${b[0] - ux * 7 - uy * 4.5} ${b[1] - uy * 7 + ux * 4.5}L${b[0] - ux * 7 + uy * 4.5} ${b[1] - uy * 7 - ux * 4.5}Z`, fill: COL.chalk }));
    const lx = r.at ? px(r.at[0]) : b[0] + ux * 11, ly = r.at ? py(r.at[1]) : b[1] + uy * 11 + 4;
    const anchor = r.at ? 'end' : ux > 0.3 ? undefined : ux < -0.3 ? 'end' : 'middle';
    parts.push(label(lx, ly, `${r.n} ${r.name}`, { anchor, bold: true, size: 'small', fill: '#ffffff', halo: COL.turf }));
  }
  parts.push(
    svg('circle', { cx: px(0), cy: py(-1), r: 9, fill: COL.offense, stroke: 'rgba(0,0,0,0.35)' }),
    label(px(0), py(-1) + 3.4, 'X', { anchor: 'middle', bold: true, fill: '#ffffff' }),
    label(px(X0) + 6, py(-2.3), '← sideline', { size: 'small', fill: '#ffffff' }),
    label(px(X1) - 6, py(-2.3), 'middle of the field →', { size: 'small', fill: '#ffffff', anchor: 'end' }),
  );
  s.svg.append(...parts);
  return { node: s.node };
}
