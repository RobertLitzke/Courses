// How the bridge's figures look. A bridge has no look of its own: charts and
// daytime skies are Clouds' gouache, and the night, space and light in the
// dark are Astronomy's star atlas. The values are copied from those two
// courses' figures/look.ts; keep them in step.
//
// - Light ground: Clouds' high-altitude blue down to peach, with its inks.
// - Dark ground: Astronomy's deep blue night, with its cream and pale.
// - A sky seen as a sky is painted in soft bands (`sky`), light at the horizon.

import { svg } from 'didactics/dom';
import { look } from '../../../../models/diagram-art/src/look';

/** The inks as colors, for lines; the words are LOOK.ink(…) and so on. */
export const INK = { ink: '#2a2547', soft: '#5b4f78', cream: '#f5ecd6', pale: '#b4c0de' } as const;

export const LOOK = look({ ...INK, paper: ['#d6e3f8', '#fee3d8'], dusk: ['#0a1030', '#1b2b5b'], grain: 0.5 });

/** Sunlight and starlight on a dark ground, and the warm orange of a thing to notice there (both courses' own). */
export const LIGHT = '#f7cf74';
export const WARM = '#ff9d66';
/** The Earth, as Astronomy draws it. */
export const EARTH = '#3f72ad';

let made = 0;
type Stop = readonly [at: number, color: string, alpha?: number];

/** A gradient to fill with: its element, to put in the drawing, and its `url(#…)`. `at` is x1, y1, x2, y2 in the drawing's own units. */
export function blend(at: readonly [number, number, number, number], stops: readonly Stop[]): { node: SVGElement; fill: string } {
  const id = `sky-blend-${++made}`;
  const [x1, y1, x2, y2] = at;
  return {
    fill: `url(#${id})`,
    node: svg('linearGradient', { id, x1, y1, x2, y2, gradientUnits: 'userSpaceOnUse' }, ...stops.map(([k, color, alpha]) => svg('stop', { offset: k, 'stop-color': color, 'stop-opacity': alpha ?? 1 }))),
  };
}

/** A clip path round `shape`, and what to put in `clip-path`. */
export function clip(...shape: SVGElement[]): { node: SVGElement; path: string } {
  const id = `sky-clip-${++made}`;
  return { node: svg('clipPath', { id }, ...shape), path: `url(#${id})` };
}

/** A sky `w` wide from the top down to `h`: three tones, top to horizon, and broad soft bands of paint across it. */
export function sky(w: number, h: number, tones: readonly [string, string, string], strength = 0.16): SVGElement {
  const g = blend([0, 0, 0, h], [[0, tones[0]], [0.6, tones[1]], [1, tones[2]]]);
  const band = (i: number) => {
    const [y, t] = [h * (0.1 + 0.23 * i), h * 0.06];
    return svg('path', { d: `M0,${y} C${w * 0.3},${y - t * (i % 2 ? 1.4 : 0.2)} ${w * 0.6},${y + t * 0.7} ${w},${y - t * 0.4} v${t * 1.5} C${w * 0.7},${y + t * 2.4} ${w * 0.35},${y + t * 0.9} 0,${y + t * 1.9}Z`, fill: i % 2 ? '#ffffff' : tones[0], opacity: strength });
  };
  return svg('g', { 'aria-hidden': 'true' }, g.node, svg('rect', { x: 0, y: 0, width: w, height: h, fill: g.fill }), ...[0, 1, 2, 3].map(band));
}

/** A soft round light, fading out evenly so that no edge of it can be taken for a ring. */
export function halo(x: number, y: number, r: number, color: string, on = 1): SVGElement {
  const id = `sky-halo-${++made}`;
  return svg('g', {},
    svg('radialGradient', { id }, ...[[0, 0.42], [0.3, 0.24], [0.6, 0.08], [1, 0]].map(([at, a]) => svg('stop', { offset: at, 'stop-color': color, 'stop-opacity': Math.min(1, a * on).toFixed(3) }))),
    svg('circle', { cx: x, cy: y, r, fill: `url(#${id})` }));
}
