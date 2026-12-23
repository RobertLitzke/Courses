// The Geology course's look: the land with its front cut away.
//
// 1. LIGHT is pale limestone, only just warm (Rob: a deeper buff reads as sand). Sections, maps, charts and anything read for a number stand on it.
// 2. DARK is dusk above and heat below. Molten rock, the deep Earth and every marquee stand on it.
// 3. Material: rock is laid on in washes, bed over bed. Each bed is one flat color with a dry brush
//    dragged along its upper edge (`bed` in SVG, `dryBrush` on a canvas). Nothing else gets the brush.
// 4. Lines: 1.6 for the surface or contact a figure turns on, 1.2 for axes, 0.8 and pale inside a bed.
//    A dashed line is something that is no longer there, or a level such as the sea.
// 5. Colors mean what they mean in COL (kit.ts). Words in a color use `deep(key)`, dark enough for the light ground.
// 6. Up and down are always an arrow and a number too, never green and red alone.
// 7. A marquee: a low evening sky, the cut face in the lower two thirds, one warm light where the action
//    is, one big number at the top left. Its beds move when the reader does something.
// 8. Avoid any ground strong enough to pass for a bed of rock, violet dusk (Rocks has it), outlines round beds, rock symbols as wallpaper,
//    and scenery in an everyday figure.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { look } from '../../../../models/diagram-art/src/look';
import { fade, mix, sweep } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { COL, type ColorKey } from './kit';

/** The dark brown of words and fine lines on the light ground, and its quieter partner. */
export const INK = '#2b2118';
export const SOFT = '#5d4431';

export const LOOK = look({
  paper: ['#faf4e8', '#f1e7d5'], dusk: ['#232a45', '#74392e'],
  ink: INK, soft: SOFT, cream: '#fdeed4', pale: '#dfcbb8', grain: 0.55,
});

type Points = readonly (readonly [number, number])[];

/** A palette color dark enough for words on the light ground. */
export const deep = (key: ColorKey): string => mix(COL[key], INK, 0.5);

/** The hairs of one stroke of a dry brush along a bed's edge: how far in, how thick, how strong, where the paint skips. */
function hairs(seed: number): { off: number; width: number; alpha: number; dash: number[]; start: number }[] {
  const rng = makeRng(seed * 31 + 7);
  return [0.5, 1.9, 3.4].map((off, i) => ({
    off, width: 1.3 - i * 0.3, alpha: 0.6 - i * 0.16, start: rng() * 90,
    dash: Array.from({ length: 6 }, (_, k) => (k % 2 ? 2 + rng() * (5 + i * 9) : (46 - i * 13) * (0.35 + rng()))),
  }));
}

/** A bed in SVG: a flat wash between two lines, both given left to right, with the brush along its top. `brush` 0 to 1 is how strongly. */
export function bed(top: Points, base: Points, fill: string, seed = 1, brush = 1): SVGElement {
  const line = top.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const back = base.slice().reverse().map(([x, y]) => `${x.toFixed(1)},${(y + 0.5).toFixed(1)}`).join(' ');
  return svg('g', {},
    svg('polygon', { points: `${line} ${back}`, fill }),
    ...hairs(seed).map((h) => svg('polyline', {
      points: line, transform: `translate(0 ${h.off})`, fill: 'none', stroke: mix(fill, '#fff4dc', 0.62), 'stroke-opacity': (h.alpha * brush).toFixed(2),
      'stroke-width': h.width.toFixed(2), 'stroke-dasharray': h.dash.map((d) => d.toFixed(1)).join(' '), 'stroke-dashoffset': h.start.toFixed(1),
    })));
}

/** The same brush on a canvas, along a line that is a bed's upper edge. `light` is the #rrggbb of the paint. */
export function dryBrush(c: Ctx, top: Points, light: string, seed = 1, brush = 1): void {
  c.save();
  c.strokeStyle = light;
  for (const h of hairs(seed)) {
    sweep(c, top.map(([x, y]) => [x, y + h.off] as const));
    c.setLineDash(h.dash);
    c.lineDashOffset = h.start;
    c.lineWidth = h.width;
    c.strokeStyle = fade(light, h.alpha * brush);
    c.stroke();
  }
  c.restore();
}
