// The Bats course's look: night, with sound drawn as light.
//
// - Dark ground (`dusk`, violet night): scenes where a bat is flying. Things are dim until a sound reaches them.
// - Light ground (`paper`, a pale moonlit lilac): sonograms, charts, maps, timelines, anything read by its numbers.
// - The material is the wavefront: a bright fine edge with two or three fainter lines trailing it, never a solid cone.
//   On the light ground the same sound is a stroke of ink with a soft halo of itself (`chirp`).
// - An echo lights the thing it comes from (`lit`). What no echo has reached stays a dim outline.
// - Lines: 2.6 to 4 for a sound on a chart, 1.2 for a wavefront, 0.8 for grid and scale. No black outlines on shapes.
// - Violet is the bat's own call, teal the echo coming back, amber the moth, coral a miss or a touch, always with a mark
//   as well as the color. On the dark ground use NIGHT, on the light ground COL, and DEEP for colored words.
// - A marquee is one dark place seen plainly, with one or two bats as its only bright shapes and its record underneath.
// - Avoid: moons, stars or trees behind a chart, glow on anything that is not sound, and more than one call in the air
//   where one would explain it.

import { svg } from 'didactics/dom';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { fade, glow } from '../../../../models/diagram-art/src/paint';
import { look } from '../../../../models/diagram-art/src/look';
import { COL } from './kit';

export const LOOK = look({
  paper: ['#efebf5', '#d9d1e6'],
  dusk: ['#1a1136', '#3b2658'],
  ink: '#241c36',
  soft: '#5a5070',
  cream: '#f6eeff',
  pale: '#cdbfe8',
  grain: 0.5,
});

/** The course's colors as light, for the dark ground. */
export const NIGHT = { call: '#c9a2ff', echo: '#63e2d6', moth: '#ffcf7a', hit: '#ff9a7d' } as const;
/** The same colors dark enough for words on the light ground. */
export const DEEP = { call: '#6638a6', echo: '#176966', moth: '#8a5a12' } as const;

/**
 * A wavefront on the dark ground, `r` out from (x, y): its bright edge and the
 * fainter lines behind it. `half` is how far it spreads either side of `dir`
 * (radians); it is brightest straight ahead.
 */
export function wave(c: Ctx, x: number, y: number, r: number, color: string, strength = 1, dir = 0, half = Math.PI): void {
  if (r <= 1 || strength <= 0.02) return;
  c.lineCap = 'round';
  [1, 0.5, 0.28].forEach((a, i) => {
    const at = r - i * 5.5;
    if (at < 1) return;
    for (const [part, k, w] of half < 3 ? [[1, 0.45, 1.3], [0.7, 0.5, 1.8], [0.35, 0.6, 2.3]] : [[1, 1, 1.5]]) {
      c.strokeStyle = fade(color, Math.min(1, a * k * strength));
      c.lineWidth = w;
      c.beginPath();
      c.arc(x, y, at, dir - half * part, dir + half * part);
      c.stroke();
    }
  });
}

/** Light on a thing an echo has just come from. */
export function lit(c: Ctx, x: number, y: number, r: number, color: string, strength = 1): void {
  if (strength <= 0.02) return;
  glow(c, x, y, r * 4.5, color, 0.75 * strength);
  c.fillStyle = fade(color, Math.min(1, 0.4 + strength));
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}

type P = readonly [number, number];

/** A sound on the light ground, through points: a stroke with a soft halo, as a sonogram prints it. */
export function chirp(pts: readonly P[], color: string, width = 3.6): SVGElement {
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const line = (w: number, o: number) => svg('path', { d, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: o });
  return svg('g', {}, line(width * 3, 0.13), line(width * 1.8, 0.2), line(width, 1));
}

export interface ScaleOptions {
  x: number; y: number; w: number; h: number;
  xmax: number; ymax: number;
  xticks: readonly number[]; yticks: readonly number[];
  xname: string; yname: string;
  /** How far under the plot the x numbers stand, when lanes sharing the scale lie between. Default 0. */
  drop?: number;
}

/** A chart's grid and numbers on the light ground, both scales from zero. */
export function scales(o: ScaleOptions) {
  const X = (v: number) => o.x + (v / o.xmax) * o.w;
  const Y = (v: number) => o.y + o.h - (v / o.ymax) * o.h;
  const foot = o.y + o.h + (o.drop ?? 0);
  const rule = (d: string, a: number) => svg('path', { d, stroke: COL.bat, 'stroke-width': 0.8, opacity: a });
  const parts = [
    ...o.yticks.flatMap((t) => [rule(`M${o.x},${Y(t)} H${o.x + o.w}`, t ? 0.17 : 0.6), LOOK.soft(o.x - 6, Y(t) + 4, String(t), { anchor: 'end' })]),
    ...o.xticks.flatMap((t) => [rule(`M${X(t)},${foot} v5`, 0.6), LOOK.soft(X(t), foot + 18, String(t), { anchor: 'middle' })]),
    ...(o.drop ? [rule(`M${o.x},${foot} H${o.x + o.w}`, 0.6)] : []),
    LOOK.soft(o.x - 6, o.y - 10, o.yname, { anchor: 'end' }),
    LOOK.soft(o.x + o.w, foot + 33, o.xname, { anchor: 'end' }),
  ];
  return { X, Y, parts };
}
