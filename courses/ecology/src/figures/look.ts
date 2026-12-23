// The look of Ecology: a field naturalist's landscape. Its style rules:
//
// - Light ground: a pale lichen gray-green page, for charts and flat drawings.
//   Dark ground: spruce and peat, for nights, water, soil and what lies under.
// - Material: land in layers with air between. A hill is darkest along its
//   crest and thins into mist toward its foot. In a chart the same thing is a
//   `ridge`: a population over time is a filled hill under a firm 2.4 line.
// - Animals and plants are small plain silhouettes (silhouettes.ts), shown in
//   numbers, and the drawing says how many each one stands for.
// - Lines: 2.4 for a population, 1.2 for an axis, 1 dashed for a moment or an
//   earlier run. Real counts are dots in ink, never joined up.
// - Colors are COL's: amber eats plants, plum eats animals, green grows, ink
//   is measured, violet is a model that is no one species. On the dark ground
//   use LIT, the same hues raised until they read. Shape or a name goes with
//   every color.
// - A marquee is one place seen from a hill, low light, five ridges at most,
//   with its count over time drawn on the dark ground at the viewer's feet.
// - Avoid outlines round shapes, cartoon faces, scenery that means nothing,
//   and more than one kind of silhouette in a crowd that is to be counted.

import { svg } from 'didactics/dom';
import { look } from '../../../../models/diagram-art/src/look';
import { mix, ramp, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import type { Axes } from './plot';

export const LOOK = look({
  paper: ['#f0f3e6', '#dce3cd'],
  dusk: ['#2b3a33', '#1a2420'],
  ink: '#1f2a28',
  soft: '#50605a',
  cream: '#f1f3e2',
  pale: '#b9c7b4',
  grain: 0.45,
});

/** COL's hues for lines and marks on the dark ground. */
export const LIT = { prey: '#f0b352', plant: '#a9cf8a', lichen: '#c3d39a', predator: '#cf93c4', water: '#8fc4de', data: '#f1f3e2', pale: '#b9c7b4' } as const;

/** The mist that lies between hills. */
export const MIST = '#e3e8d6';

let made = 0;

/** A population over time as a hill: firm along its crest, thinning into air at the foot. */
export function ridge(ax: Axes, pts: readonly (readonly [number, number])[], color: string, o: { width?: number; fill?: number } = {}): SVGElement[] {
  if (pts.length < 2) return [];
  const id = `ridge-${++made}`;
  const { y, h } = ax.o;
  const top = Math.min(...pts.map((p) => ax.Y(p[1])));
  const at = pts.map(([a, b]) => `${ax.X(a).toFixed(1)},${ax.Y(b).toFixed(1)}`);
  return [
    svg('linearGradient', { id, x1: 0, x2: 0, y1: Math.max(y, top), y2: y + h, gradientUnits: 'userSpaceOnUse' },
      svg('stop', { offset: 0, 'stop-color': color, 'stop-opacity': o.fill ?? 0.62 }), svg('stop', { offset: 1, 'stop-color': color, 'stop-opacity': 0.1 })),
    svg('path', { d: `M${ax.X(pts[0][0]).toFixed(1)},${y + h} L${at.join(' L')} L${ax.X(pts[pts.length - 1][0]).toFixed(1)},${y + h} Z`, fill: `url(#${id})` }),
    svg('path', { d: `M${at.join(' L')}`, fill: 'none', stroke: color, 'stroke-width': o.width ?? 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
  ];
}

/** The crest of one hill in a painted scene: where it stands, how much it rolls, how long its rolls are. */
export const crest = (y: number, roll: number, step: number, seed: number): ((x: number) => number) => {
  const w = wander(seed, step, 0.3);
  return (x) => y - w(x) * roll;
};

/** One hill of a painted scene, from its crest down `deep` units, `far` (0 to 1) of the way into the air. */
export function hill(c: Ctx, w: number, top: (x: number) => number, deep: number, color: string, far: number): void {
  const high = Math.min(...Array.from({ length: 21 }, (_, i) => top((i * w) / 20)));
  c.beginPath();
  c.moveTo(0, high + deep);
  for (let x = 0; x <= w; x += 2) c.lineTo(x, top(x));
  c.lineTo(w, high + deep);
  c.closePath();
  c.fillStyle = ramp(c, 0, high, 0, high + deep, [[0, mix(color, MIST, far)], [1, mix(color, MIST, Math.min(1, far + 0.34))]]);
  c.fill();
}
