// How the bridge's figures look. A bridge has no look of its own: the sky and
// bodies in space are Astronomy's star atlas, and charts and the camera's own
// numbers sit on Photography's gray card. The values and the engraved orb are
// copied from those two courses' figures/look.ts; keep them in step.
//
// - Light ground: Photography's neutral gray card, with its inks.
// - Dark ground: Astronomy's deep blue night, with its cream and pale.
// - What the camera takes in has an amber edge, as in both courses.

import { svg } from 'didactics/dom';
import { look } from '../../../../models/diagram-art/src/look';
import { glow, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { makeRng } from 'didactics/rng';

/** The inks as colors, for lines; the words are LOOK.ink(…) and so on. */
export const INK = { ink: '#23262b', soft: '#535961', cream: '#f5ecd6', pale: '#b4c0de' } as const;

export const LOOK = look({ ...INK, paper: ['#e6e7e8', '#d2d4d6'], dusk: ['#0a1030', '#1b2b5b'], grain: 0.42 });

/** Light and the thing to watch: gold on the night, its darker ink on the card. */
export const GOLD = '#f7cf74';
export const BRASS = '#85520a';
/** Bodies, as Astronomy draws them. */
export const BODY = { moon: '#d9d5c8', earth: '#3f72ad', jupiter: '#cf9063' } as const;
/** The land against a night sky. */
export const LAND = '#070a1c';

let made = 0;

/** The night as a gradient over a part of a drawing: its element, and the fill. */
export function nightFill(y0: number, y1: number): { node: SVGElement; fill: string } {
  const id = `zoom-night-${++made}`;
  return { fill: `url(#${id})`, node: svg('linearGradient', { id, x1: 0, y1: y0, x2: 0, y2: y1, gradientUnits: 'userSpaceOnUse' }, svg('stop', { offset: 0, 'stop-color': LOOK.dusk[0] }), svg('stop', { offset: 1, 'stop-color': LOOK.dusk[1] })) };
}

/** A clip path round `shape`, and what to put in `clip-path`. */
export function clip(...shape: SVGElement[]): { node: SVGElement; path: string } {
  const id = `zoom-clip-${++made}`;
  return { node: svg('clipPath', { id }, ...shape), path: `url(#${id})` };
}

/** A soft round light, fading out evenly. */
export function halo(x: number, y: number, r: number, color: string, on = 1): SVGElement {
  const id = `zoom-halo-${++made}`;
  return svg('g', {},
    svg('radialGradient', { id }, ...[[0, 0.42], [0.3, 0.24], [0.6, 0.08], [1, 0]].map(([at, a]) => svg('stop', { offset: at, 'stop-color': color, 'stop-opacity': Math.min(1, a * on).toFixed(3) }))),
    svg('circle', { cx: x, cy: y, r, fill: `url(#${id})` }));
}

/** A round body lit from `from` (degrees clockwise from the top), its far side shaded by engraved lines. */
export function orb(x: number, y: number, r: number, color: string, from = 0): SVGElement {
  const line = (t: number) => `M0,${-r} A${(r * t).toFixed(2)},${r} 0 0 1 0,${r}`;
  return svg('g', { transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${from + 90})` },
    svg('circle', { r, fill: color }),
    svg('path', { d: `M0,${-r} A${r},${r} 0 0 1 0,${r} A${r * 0.35},${r} 0 0 0 0,${-r}`, fill: '#1a2340', opacity: 0.28 }),
    ...(r < 5 ? [] : (r < 12 ? [0.68] : [0.5, 0.66, 0.79, 0.9])).map((t) => svg('path', { d: line(t), fill: 'none', stroke: '#1a2340', 'stroke-width': 0.7, opacity: 0.55 })));
}

/** The face of the full Moon, `r` round (x, y): the pale highlands and, roughly in their places, the dark plains. */
export function moonFace(x: number, y: number, r: number, color: string = BODY.moon): SVGElement {
  const seas = [[-0.42, -0.42, 0.34, 0.27, -20], [-0.62, 0.02, 0.2, 0.42, 10], [0.18, -0.4, 0.2, 0.19, 0], [0.34, -0.14, 0.24, 0.19, 15], [0.6, -0.3, 0.1, 0.13, 0], [0.56, 0.08, 0.14, 0.2, -10], [-0.22, 0.34, 0.22, 0.15, 0], [-0.48, 0.42, 0.13, 0.12, 0]] as const;
  return svg('g', { transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${r})` },
    svg('circle', { r: 1, fill: color }),
    ...seas.map(([cx, cy, rx, ry, turn]) => svg('ellipse', { rx, ry, fill: '#5d6173', opacity: 0.34, transform: `translate(${cx},${cy}) rotate(${turn})` })),
    svg('circle', { cx: -0.1, cy: 0.68, r: 0.055, fill: '#ffffff', opacity: 0.5 }), svg('circle', { cx: -0.34, cy: -0.14, r: 0.05, fill: '#ffffff', opacity: 0.45 }));
}

/** A line of firs and a ridge along `y`, from `x0` to `x1`: the land by night. */
export function firs(x0: number, x1: number, y: number, bottom: number, seed = 5, tall = 1): SVGElement {
  const rng = makeRng(seed);
  const trees: string[] = [];
  for (let x = x0 + 4; x < x1 - 4; x += 7 + rng() * 10) {
    const h = (12 + rng() * 20) * tall;
    for (let k = 0; k < 3; k++) { const [b, w] = [y + 4 - h * 0.28 * k, h * (0.26 - 0.065 * k)]; trees.push(`M${(x - w).toFixed(1)},${b.toFixed(1)} L${x.toFixed(1)},${(b - h * 0.5).toFixed(1)} L${(x + w).toFixed(1)},${b.toFixed(1)}Z`); }
  }
  return svg('g', { fill: LAND }, svg('path', { d: trees.join(' ') }), svg('path', { d: `M${x0},${y} Q${x0 + (x1 - x0) * 0.3},${y - 6} ${x0 + (x1 - x0) * 0.6},${y + 1} T${x1},${y - 1} V${bottom} H${x0}Z` }));
}

/** The night on a canvas, for a marquee: the ground alone, since the stars on it are the drawing. */
export function night(c: Ctx, w: number, h: number): void {
  c.fillStyle = ramp(c, 0, 0, w * 0.2, h, [[0, LOOK.dusk[0]], [0.6, '#111c47'], [1, '#24386f']]);
  c.fillRect(0, 0, w, h);
  glow(c, w * 0.5, h * 1.02, w * 0.62, '#5d74b8', 0.32, 0.42);
}
