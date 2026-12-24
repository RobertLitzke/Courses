// The field guide's plates (Didactics field-guide.ts): one drawing for each
// lesson, in the bridge's borrowed looks (figures/look.ts), so a plate
// costs no image file. Two kinds:
//
// `profiles`: soil profiles side by side on Geology's limestone ground, one
// for each yearly rain in `rains` (mm), each with its white carbonate layer
// at the depth Retallack's fit gives (figures/shadow-stone.ts), or none
// where the rain washes it out, on one scale of depth.
//
// `still`: one of the course's stills, by name: `wind-belts`, `dip-needle`,
// `road-cut` and `varve`.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { COL } from './figures/kit';
import { LOOK } from './figures/look';
import { FIGS as dunes } from './figures/fossil-dunes';
import { FIGS as winds } from './figures/ice-winds';
import { FIGS as mud } from './figures/lake-mud';
import { depthFromRain } from './figures/shadow-stone';

const profiles: PlateDrawing = (o) => {
  const rains = (Array.isArray(o.rains) ? o.rains : []).map(Number).slice(0, 4);
  const DEEP = 130;
  const [W, top, per] = [360, 50, 1.5];
  const H = top + DEEP * per + 40;
  const art = sheet(W, H, ...LOOK.paper, LOOK.grain);
  const x0 = 56;
  const gap = 14;
  const cw = (W - x0 - 12 - gap * (rains.length - 1)) / Math.max(1, rains.length);
  const Y = (cm: number) => top + cm * per;
  // The depth scale, down the left.
  for (const cm of [0, 40, 100]) {
    art.svg.append(svg('path', { d: `M${x0 - 6},${Y(cm)}H${W - 12}`, stroke: COL.grid, 'stroke-width': 1 }), LOOK.soft(x0 - 10, Y(cm) + 4, `${cm} cm`, { anchor: 'end' }));
  }
  rains.forEach((rain, i) => {
    const x = x0 + i * (cw + gap);
    const d = depthFromRain(rain);
    art.svg.append(
      svg('rect', { x, y: Y(0), width: cw, height: DEEP * per, fill: '#a87a52' }),
      svg('rect', { x, y: Y(0), width: cw, height: 16, fill: '#5e3f28' }),
      ...Array.from({ length: 9 }, (_, k) => svg('path', { d: `M${x + 4 + k * ((cw - 8) / 8)},${Y(0)}l${(k % 3) - 1},${-5 - (k % 3)}`, stroke: LOOK.deep(COL.plant), 'stroke-width': 1.5 })),
      LOOK.ink(x + cw / 2, 20, `${rain.toLocaleString('en-US')} mm`, { anchor: 'middle', as: 'title' }),
      LOOK.soft(x + cw / 2, 36, 'of rain a year', { anchor: 'middle' }),
    );
    if (d === null) {
      art.svg.append(LOOK.cream(x + cw / 2, Y(60), 'no carbonate:', { anchor: 'middle', as: 'note' }), LOOK.cream(x + cw / 2, Y(60) + 15, 'washed out', { anchor: 'middle', as: 'note' }));
    } else {
      art.svg.append(
        svg('rect', { x: x + 2, y: Y(d) - 7, width: cw - 4, height: 14, fill: '#fffaf0', opacity: 0.35 }),
        ...Array.from({ length: 7 }, (_, k) => svg('circle', { cx: x + 7 + k * ((cw - 14) / 6), cy: Y(d) + ((k * 5) % 9) - 4, r: 2.6 + (k % 3) * 0.7, fill: '#ffffff', stroke: '#cbbf9f', 'stroke-width': 0.7 })),
      );
    }
  });
  if (typeof o.foot === 'string') art.svg.append(LOOK.soft(W / 2, H - 12, o.foot, { anchor: 'middle' }));
  art.svg.setAttribute('aria-label', rains.map((r) => { const d = depthFromRain(r); return `${r} mm a year: ${d === null ? 'no carbonate' : `carbonate at ${Math.round(d)} cm`}`; }).join('; '));
  return art.node;
};

const STILLS: Readonly<Record<string, () => { node: HTMLElement }>> = {
  'wind-belts': dunes['wind-belts'],
  'dip-needle': dunes['dip-needle'],
  'road-cut': winds['road-cut'],
  varve: mud.varve,
};

const still: PlateDrawing = (o) => {
  const make = STILLS[String(o.still)];
  if (!make) throw new Error(`No still ${String(o.still)}`);
  const { node } = make();
  return node.querySelector('.fig-drawing') ?? node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { profiles, still };
