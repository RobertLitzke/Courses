// The look of Fabric & Form. Lines are yarn and fills are cloth.
//
// 1. Light ground: undyed linen, a cool gray-white with a faint weave in it. For charts, maps and flat drawings.
// 2. Dark ground: cloth out of a deep indigo vat. For yarn, looms and anything lit, and for every marquee.
// 3. Material: yarn. A line that stands for thread is round, lit from the upper left and carries the slant of its
//    twist (`yarn` on a canvas, `strand` in SVG). A bar or area is yarn laid side by side, or a plain weave (`threads`, `woven`).
// 4. Line weights: yarn 5 to 9 units, chart rules 1, leaders 1.3. No outlines round shapes: a darker edge of the same dye instead.
// 5. Measures and "how it was before" are tailor's marks: a running stitch (`stitch`), cream on indigo, ink on linen.
// 6. Colors keep their meanings in kit.ts: warp indigo, weft pale, one followed yarn rose (`yarn`), cloth blue, the reader's hand weld orange (`you`).
// 7. A marquee is one piece of cloth or one machine, close enough to see the threads, on plain indigo with one soft light.
// 8. Avoid: texture on anything smaller than about 10 units, texture behind words, scenery, fringes and frills as ornament.

import { svg } from 'didactics/dom';
import { look } from '../../../../models/diagram-art/src/look';
import { fade, mix } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';

export const LOOK = look({
  paper: ['#eff1ec', '#dce1dc'],
  dusk: ['#141a44', '#28356f'],
  ink: '#1f2540',
  soft: '#525a70',
  cream: '#f5f0e2',
  pale: '#c3cbe4',
  grain: 0.45,
});

export type Pt = readonly [x: number, y: number];

/** Yarns of one dye and one thickness, painted together: a dark edge, the round body, the light on it and the slant of the twist. */
export function yarn(c: Ctx, lines: readonly (readonly Pt[])[], wide: number, color: string, o: { twist?: 'S' | 'Z'; cap?: CanvasLineCap; edge?: number } = {}): void {
  const run = () => {
    c.beginPath();
    for (const pts of lines) pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  };
  const stroke = (style: string, w: number, off = 0) => {
    c.save();
    c.translate(-off * 0.7, -off);
    run();
    c.strokeStyle = style;
    c.lineWidth = w;
    c.stroke();
    c.restore();
  };
  c.save();
  c.lineCap = o.cap ?? 'round';
  c.lineJoin = 'round';
  stroke(fade('#0a0d26', 0.6), wide + (o.edge ?? 1.8));
  stroke(mix(color, '#0d1130', 0.38), wide);
  stroke(color, wide * 0.72, wide * 0.1);
  stroke(mix(color, '#ffffff', 0.42, 0.75), wide * 0.26, wide * 0.2);
  // The plies: short strokes leaning across the yarn. With the yarn upright they run like the middle of a Z, or of an S.
  const lean = o.twist === 'S' ? 1 : -1;
  const every = wide * 0.62;
  c.beginPath();
  for (const pts of lines) {
    let left = every / 2;
    for (let i = 1; i < pts.length; i++) {
      const [[x0, y0], [x1, y1]] = [pts[i - 1], pts[i]];
      const len = Math.hypot(x1 - x0, y1 - y0);
      if (!len) continue;
      const [ux, uy] = [(x1 - x0) / len, (y1 - y0) / len];
      let at = left;
      for (; at < len; at += every) {
        const [x, y] = [x0 + ux * at, y0 + uy * at];
        const [a, b] = [wide * 0.34, wide * 0.4 * lean];
        c.moveTo(x - ux * a - uy * b, y - uy * a + ux * b);
        c.lineTo(x + ux * a + uy * b, y + uy * a - ux * b);
      }
      left = at - len;
    }
  }
  c.lineCap = 'butt';
  c.strokeStyle = mix(color, '#0d1130', 0.6, 0.55);
  c.lineWidth = Math.max(0.5, wide * 0.11);
  c.stroke();
  c.restore();
}

let ids = 0;
/** A pattern fill: its `<defs>` to put in the drawing once, and the fill to use. */
export interface Fill { defs: SVGElement; url: string }
const pattern = (w: number, h: number, ...parts: SVGElement[]): Fill => {
  const id = `tx-${++ids}`;
  return { defs: svg('defs', {}, svg('pattern', { id, width: w, height: h, patternUnits: 'userSpaceOnUse' }, ...parts)), url: `url(#${id})` };
};

/** The linen in the light ground: a rule of hair-thin threads each way, to lay in first. */
export function linen(w: number, h: number): SVGElement {
  const p = pattern(5, 5,
    svg('path', { d: 'M0,.8 H5 M0,3.3 H5', stroke: '#5b6a78', 'stroke-width': 0.5, opacity: 0.13 }),
    svg('path', { d: 'M.8,0 V5 M3.3,0 V5', stroke: '#ffffff', 'stroke-width': 0.7, opacity: 0.45 }));
  return svg('g', { 'aria-hidden': 'true' }, p.defs, svg('rect', { width: w, height: h, fill: p.url }));
}

/** Yarn laid side by side along x, `wide` to a strand: a bar of something counted in yarn. */
export const threads = (color: string, wide = 5.5): Fill => pattern(wide, wide,
  svg('rect', { width: wide, height: wide, fill: color }),
  svg('path', { d: `M0,${wide * 0.8} L${wide},${wide * 0.2}`, stroke: mix(color, '#0d1130', 0.5), 'stroke-width': 0.7, opacity: 0.5 }),
  svg('rect', { y: wide * 0.14, width: wide, height: wide * 0.24, fill: '#ffffff', opacity: 0.22 }),
  svg('rect', { y: wide * 0.86, width: wide, height: wide * 0.14, fill: mix(color, '#0d1130', 0.55) }));

/** A plain weave in one dye: a bar or an area of cloth. */
export const woven = (color: string, wide = 4): Fill => pattern(wide * 2, wide * 2,
  svg('rect', { width: wide * 2, height: wide * 2, fill: mix(color, '#0d1130', 0.28) }),
  ...[[0, 0], [1, 1]].map(([i, j]) => svg('rect', { x: i * wide + 0.3, y: j * wide + 0.7, width: wide - 0.6, height: wide - 1.4, rx: 1.1, fill: mix(color, '#ffffff', 0.16) })),
  ...[[1, 0], [0, 1]].map(([i, j]) => svg('rect', { x: i * wide + 0.7, y: j * wide + 0.3, width: wide - 1.4, height: wide - 0.6, rx: 1.1, fill: color })));

/** A running stitch through points: a measure, a fold, or where something was. */
export const stitch = (pts: readonly Pt[], color: string, o: { wide?: number; closed?: boolean; opacity?: number } = {}): SVGElement =>
  svg('path', { d: `M${pts.map((p) => p.join(',')).join(' L')}${o.closed ? ' Z' : ''}`, fill: 'none', stroke: color, 'stroke-width': o.wide ?? 1.6, 'stroke-linecap': 'round', 'stroke-dasharray': '5 4.5', opacity: o.opacity ?? 1 });

/** One yarn in SVG, along any path: a line on a chart, a tie, a flow of goods. */
export const strand = (d: string, wide: number, color: string): SVGElement => svg('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
  svg('path', { d, stroke: mix(color, '#0d1130', 0.42), 'stroke-width': wide }),
  svg('path', { d, stroke: color, 'stroke-width': wide * 0.72, transform: `translate(0 ${-wide * 0.07})` }),
  svg('path', { d, stroke: mix(color, '#ffffff', 0.45), 'stroke-width': wide * 0.26, 'stroke-dasharray': `${wide * 0.55} ${wide * 0.6}`, transform: `translate(0 ${-wide * 0.16})`, opacity: 0.8 }));

/** The dyes as they look lit, on indigo: the kit's warp and weft, a little brighter so they stand off the ground. */
export const LIT = { warp: '#4d83bd', weft: COL.weft, yarn: '#dd6f82', cloth: '#5d93c9' } as const;
