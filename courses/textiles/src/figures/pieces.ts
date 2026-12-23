// Small pieces of the course's look that several figures share, on top of
// look.ts: the light on a round thing, and an arrow for a step in a process.

import { svg } from 'didactics/dom';
import { blend } from '../../../../models/diagram-art/src/tone';
import { LOOK, type Fill } from './look';

let ids = 0;
/** The light on a rod of one color, from the upper left: lying across the page, or standing (`up`). */
export function lit(color: string, o: { up?: boolean; shine?: number } = {}): Fill {
  const id = `lit-${++ids}`;
  const stops = [[0, blend(color, '#0d1130', 0.3)], [0.28, blend(color, '#ffffff', o.shine ?? 0.38)], [0.55, color], [1, blend(color, '#0d1130', 0.5)]] as const;
  return {
    defs: svg('defs', {}, svg('linearGradient', { id, x1: 0, y1: 0, x2: o.up ? 1 : 0, y2: o.up ? 0 : 1 }, ...stops.map(([at, c]) => svg('stop', { offset: at, 'stop-color': c })))),
    url: `url(#${id})`,
  };
}

/** A weave to lay over any flat color, so a swatch of a dye reads as cloth. */
export function weaveOver(wide = 3): Fill {
  const id = `over-${++ids}`;
  const bump = (i: number, j: number, light: number) => svg('rect', { x: i * wide + 0.2, y: j * wide + 0.2, width: wide - 0.4, height: wide - 0.4, rx: 0.8, fill: light ? '#ffffff' : '#0d1130', opacity: light ? 0.2 : 0.13 });
  return { defs: svg('defs', {}, svg('pattern', { id, width: wide * 2, height: wide * 2, patternUnits: 'userSpaceOnUse' }, bump(0, 0, 1), bump(1, 1, 1), bump(1, 0, 0), bump(0, 1, 0))), url: `url(#${id})` };
}

/** A step from one thing to the next, along any path; `turn` is the way it points at the end, in degrees (0 is right). */
export const step = (d: string, x: number, y: number, turn = 0, color: string = LOOK.color.ink): SVGElement => svg('g', {},
  svg('path', { d, fill: 'none', stroke: color, 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
  svg('path', { d: 'M5,0 L-5,-5 L-2.5,0 L-5,5 Z', transform: `translate(${x} ${y}) rotate(${turn})`, fill: color }));
