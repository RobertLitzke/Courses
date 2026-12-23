// Pieces the seeding figures share: the airplane, a droplet, and the two
// grounds that say seeding got it right or overdid it.

import { svg } from 'didactics/dom';
import { COL } from './kit';
import { INK } from './look';

/** Ground for a result that seeding wants (a hole, crystals big enough to fall), and for one it overshoots. */
export const [JUST_RIGHT, TOO_MUCH] = ['#a9d9bd', '#d9c9ea'];

/** A small propeller airplane flying right, its middle at 0, 0. */
export const airplane = (at?: string): SVGElement => svg('g', at ? { transform: at } : {},
  svg('path', { d: 'M20,0Q16,-5 6,-5L-14,-3L-22,-12H-26L-23,0L-24,3Q0,6 14,4Q20,3 20,0Z', fill: INK.ink }),
  svg('path', { d: 'M4,1L-8,11H-13L-6,1Z', fill: '#574a80' }), svg('path', { d: 'M9,-3h5l2,3h-7Z', fill: '#cfe0f7' }),
  svg('ellipse', { cx: 21, cy: 0, rx: 1.4, ry: 8, fill: '#8d7fb0' }));

/** A cloud droplet: a white bead with a teal rim. */
export const droplet = (x: number, y: number, r: number): SVGElement => svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r, fill: '#ffffff', stroke: COL.dew, 'stroke-width': 1.2 });
