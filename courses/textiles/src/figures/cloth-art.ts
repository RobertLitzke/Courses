// Cloth close up in SVG, on top of look.ts and pieces.ts: a plain weave in two
// dyes at any pitch, the face of a knit that can be drawn out sideways, and a
// fixed scatter so loose fibers stay where they were from paint to paint.

import { svg } from 'didactics/dom';
import { blend } from '../../../../models/diagram-art/src/tone';
import type { Fill } from './look';

const DARK = '#0d1130';
let ids = 0;

/** A fixed scatter in [0, 1): the same number for the same `i`. */
export const rnd = (i: number): number => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };

const tile = (w: number, h: number, x: number, y: number, ...parts: SVGElement[]): Fill => {
  const id = `cl-${++ids}`;
  return { defs: svg('defs', {}, svg('pattern', { id, width: w, height: h, patternUnits: 'userSpaceOnUse', patternTransform: `translate(${x} ${y})` }, ...parts)), url: `url(#${id})` };
};

/** A plain weave of two dyes: threads `wide` across, `pitch` apart, laid from (x, y). `plies` marks the finer yarns twisted into each thread. */
export function weaveTile(o: { pitch: number; wide: number; warp: string; weft: string; x: number; y: number; plies?: number }): Fill {
  const { pitch: p, wide: w } = o;
  const gap = (p - w) / 2;
  const over = (i: number, j: number, up: boolean): SVGElement[] => {
    const dye = up ? o.warp : o.weft;
    const [x, y, a, b] = up ? [i * p + gap, j * p, w, p] : [i * p, j * p + gap, p, w];
    const shine = up ? { x: x + w * 0.16, y: y + p * 0.14, width: w * 0.24, height: p * 0.72 } : { x: x + p * 0.14, y: y + w * 0.16, width: p * 0.72, height: w * 0.24 };
    const lines = Array.from({ length: (o.plies ?? 1) - 1 }, (_, k) => {
      const at = ((k + 1) / (o.plies ?? 1)) * w;
      return svg('path', { d: up ? `M${x + at - w * 0.12},${y} L${x + at + w * 0.12},${y + p}` : `M${x},${y + at - w * 0.12} L${x + p},${y + at + w * 0.12}`, stroke: blend(dye, DARK, 0.65), 'stroke-width': Math.max(0.5, w * 0.07) });
    });
    return [svg('rect', { x, y, width: a, height: b, rx: w * 0.28, fill: blend(dye, DARK, 0.3) }),
      svg('rect', { x: x + w * 0.06, y: y + w * 0.06, width: a - w * 0.16, height: b - w * 0.16, rx: w * 0.26, fill: dye }),
      svg('rect', { ...shine, rx: w * 0.12, fill: '#ffffff', opacity: 0.32 }), ...lines];
  };
  return tile(2 * p, 2 * p, o.x, o.y,
    svg('rect', { width: 2 * p, height: 2 * p, fill: DARK, opacity: 0.55 }),
    // The thread underneath shows in the gaps, darker.
    ...[0, 1].flatMap((k) => [svg('rect', { x: k * p + gap, width: w, height: 2 * p, fill: blend(o.warp, DARK, 0.45) }), svg('rect', { y: k * p + gap, width: 2 * p, height: w, fill: blend(o.weft, DARK, 0.45) })]),
    ...[[0, 0], [1, 0], [0, 1], [1, 1]].flatMap(([i, j]) => over(i, j, (i + j) % 2 === 0)));
}

/** The face of a plain knit: columns of V stitches, `w` wide and `h` tall each, from (x, y). Draw `w` out and the loops open. */
export function knitTile(w: number, h: number, color: string, x: number, y: number): Fill {
  const thick = Math.min(w * 0.4, h * 0.62);
  const leg = (dy: number, side: 1 | -1) => `M${w / 2 + side * w * 0.33},${dy - h * 0.12} Q${w / 2 + side * w * 0.3},${dy + h * 0.45} ${w / 2 + side * w * 0.07},${dy + h * 0.82}`;
  const all = [-h, 0, h].flatMap((dy) => [leg(dy, -1), leg(dy, 1)]);
  const run = (stroke: string, wide: number, off = 0) => svg('path', { d: all.join(''), fill: 'none', stroke, 'stroke-width': wide, 'stroke-linecap': 'round', transform: `translate(${-off} ${-off})` });
  return tile(w, h, x, y, svg('rect', { width: w, height: h, fill: blend(color, DARK, 0.62) }), run(blend(color, DARK, 0.38), thick), run(color, thick * 0.74, thick * 0.06), run(blend(color, '#ffffff', 0.45), thick * 0.2, thick * 0.18));
}
