// Pieces for the figures about fronts and the wind round a low: somebody
// standing, seen from above, a numbered badge, and a front's cold air cut through from the side.

import { svg } from 'didactics/dom';
import { pathOf } from '../../../../../models/diagram-art/src/lines';
import { COL } from './kit';
import { INK, LOOK, TONES, type Pt } from './look';

/** The cold air in a slice through a front, upper and lower. */
export const COLD_AIR = ['#a9c5e6', '#8fb0da'] as const;

/** Somebody seen from above, facing `toward` (degrees clockwise from up the page). `arm` reaches out that many units to the left. */
export function watcher(x: number, y: number, toward = 0, arm?: { at: Pt }): SVGElement {
  return svg('g', {},
    ...(arm ? [svg('path', { d: pathOf([[x, y], arm.at]), stroke: INK.ink, 'stroke-width': 6, 'stroke-linecap': 'round' })] : []),
    svg('g', { transform: `translate(${x} ${y}) rotate(${toward})` },
      svg('ellipse', { cx: 0, cy: 2, rx: 17, ry: 7.5, fill: INK.ink }),
      svg('path', { d: 'M-3,-6L0,-11L3,-6Z', fill: COL.warm, stroke: INK.ink, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }),
      svg('circle', { cx: 0, cy: 0, r: 7, fill: COL.warm, stroke: INK.ink, 'stroke-width': 1.5 })));
}

/** A number or a letter in a dark round. */
export const badge = (x: number, y: number, text: string, r = 9): SVGElement => svg('g', {},
  svg('circle', { cx: x, cy: y, r, fill: INK.ink, stroke: TONES.lit, 'stroke-width': 1.2 }),
  LOOK.cream(x, y + 4.4, text, { anchor: 'middle' }));

/** The L or the H of a weather map. */
export const letter = (x: number, y: number, text: 'L' | 'H'): SVGElement => LOOK.ink(x, y + 10, text, { as: 'figure', anchor: 'middle', color: LOOK.deep(text === 'L' ? COL.red : COL.blue) });

/** Cold air in a slice: its shape in two flat tones, the lower one the colder. */
export const coldWedge = (pts: readonly Pt[], ground: number): SVGElement[] => [
  svg('path', { d: pathOf(pts, true), fill: COLD_AIR[0] }),
  svg('path', { d: pathOf(pts.map(([x, y]) => [x, ground - (ground - y) * 0.45] as const), true), fill: COLD_AIR[1] }),
];
