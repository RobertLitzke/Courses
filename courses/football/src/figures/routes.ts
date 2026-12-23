// Lesson 4: the route tree, a still. Ten routes from one receiver split
// out on the left, numbered as many teams do (the Air Coryell way): odd
// numbers break toward the sideline, even numbers toward the middle, and the
// higher numbers are mostly the deeper routes. 9 is straight up the field.
// Numbering differs from team to team.

import { svg } from 'didactics/dom';
import { tilt, tiltedField, path, TURF } from 'playboard/tilt';
import { stillSheet } from '../../../../models/diagram-art/src/sheet';
import { words } from '../../../../models/diagram-art/src/type';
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

const TOWARD = { side: '#ffd257', middle: '#ffffff' } as const;

export function routeTreeStill(): { node: HTMLElement } {
  const [W, H] = [400, 372];
  const v = tilt([-12.5, 15, -3.4, 23.6], W, H, { far: 0.92 });
  const art = stillSheet(W, H, TURF);
  const add = (...e: SVGElement[]) => art.svg.append(...e);
  add(tiltedField(v, COL));
  // The depths, which are half of what a route is.
  for (const y of [5, 10, 15, 20]) add(words(W - 8, v.at(0, y)[1] - 4, y === 20 ? '20 yards' : String(y), { as: 'note', anchor: 'end', color: '#dfe9e4' }));
  for (const r of TREE) {
    const color = r.n === '9' ? '#ffffff' : Number(r.n) % 2 ? TOWARD.side : TOWARD.middle;
    const pts = r.pts.map(([x, y]) => v.at(x, y));
    add(svg('path', { d: path(v, r.pts), fill: 'none', stroke: color, 'stroke-width': 2.8, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    const [a, b] = [pts[pts.length - 2], pts[pts.length - 1]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    add(svg('path', { d: `M${b[0] + ux * 3} ${b[1] + uy * 3}L${b[0] - ux * 7 - uy * 5} ${b[1] - uy * 7 + ux * 5}L${b[0] - ux * 7 + uy * 5} ${b[1] - uy * 7 - ux * 5}Z`, fill: color }));
    const [lx, ly] = r.at ? v.at(...r.at) : [b[0] + ux * 13, b[1] + uy * 13 + 4];
    add(words(lx, ly, `${r.n} ${r.name}`, { as: 'name', anchor: r.at ? 'end' : ux > 0.3 ? 'start' : ux < -0.3 ? 'end' : 'middle', color }));
  }
  const [cx, cy] = v.at(0, -1);
  add(
    svg('ellipse', { cx, cy: cy + 3, rx: 12, ry: 10, fill: '#101f3d' }),
    svg('ellipse', { cx, cy, rx: 12, ry: 10, fill: COL.offense, stroke: '#0f1420', 'stroke-opacity': 0.5 }),
    words(cx, cy + 4.5, 'X', { as: 'name', anchor: 'middle', edge: 'none', color: '#ffffff' }),
    words(10, H - 7, '← odd: toward the sideline', { color: TOWARD.side }),
    words(W - 10, H - 7, 'even: toward the middle →', { anchor: 'end' }),
  );
  return { node: art.node };
}
