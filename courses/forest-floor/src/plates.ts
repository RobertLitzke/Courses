// The field guide's plates (Didactics field-guide.ts): one drawing for each
// lesson, in the bridge's two borrowed looks (figures/look.ts), so a plate
// costs no image file. Two kinds:
//
// `heap`: a hot compost heap cut through at its peak, on Fungi's plum dark:
// the core, the shell round it and the cool skin, each in the color the
// lesson's heap figure gives who works there (heap-art.ts HUES), with its
// temperature and its workers named. `zones` is a list of [temperature,
// workers, more words], core first.
//
// `still`: one of the course's stills, by name: `rots` (the three rots and
// what each leaves), `grower` (a mushroom farm's compost), `interface`
// (fungi spanning mulch and soil) and `island` (where a forest floor's
// carbon came from).

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { LOOK } from './figures/look';
import { HUES } from './figures/heap-art';
import { growerStill } from './figures/heap';
import { interfaceStill } from './figures/mulch';
import { islandStill } from './figures/humus';
import { rotsStill } from './figures/rots';

const heap: PlateDrawing = (o) => {
  const zones = (Array.isArray(o.zones) ? o.zones : []).slice(0, 3).map((z) => (Array.isArray(z) ? z.map(String) : ['', ''])) as string[][];
  const [W, H] = [360, 250];
  const [cx, base, wide, high] = [88, 214, 78, 150];
  const art = sheet(W, H, ...LOOK.dusk, LOOK.grain);
  const hues = [HUES.bacteria, HUES.warm, HUES.fungi];
  const dome = (k: number) => `M${cx - wide * k},${base} A${wide * k},${high * k} 0 0 1 ${cx + wide * k},${base}Z`;
  // Skin, then shell, then core, each drawn over the last.
  const sizes = [0.46, 0.78, 1];
  for (let i = zones.length - 1; i >= 0; i--) art.svg.append(svg('path', { d: dome(sizes[i]), fill: hues[i], opacity: i === 2 ? 0.55 : 0.85 }));
  art.svg.append(
    svg('path', { d: dome(1), fill: 'none', stroke: LOOK.color.cream, 'stroke-width': 1.2, opacity: 0.7 }),
    svg('path', { d: `M8,${base}H${W - 8}`, stroke: LOOK.color.pale, 'stroke-width': 1.2, opacity: 0.6 }),
  );
  // Each zone's name to the right, skin at the top and core at the bottom, so no leaders cross.
  const at = (r: number, deg: number): [number, number] => [cx + Math.cos((deg * Math.PI) / 180) * r * wide, base - Math.sin((deg * Math.PI) / 180) * r * high];
  const inside = [at(0.25, 25), at(0.62, 38), at(0.9, 52)];
  zones.forEach(([temp, ...who], i) => {
    const y = 176 - i * 68;
    art.svg.append(...LOOK.tag(inside[i], [178, y], temp, who, { dusk: true, color: hues[i] }));
  });
  if (typeof o.foot === 'string') art.svg.append(LOOK.pale(W / 2, H - 12, o.foot, { anchor: 'middle' }));
  art.svg.setAttribute('aria-label', zones.map(([t, w]) => `${t}: ${w}`).join('; '));
  return art.node;
};

const STILLS: Readonly<Record<string, () => { node: HTMLElement }>> = {
  rots: rotsStill,
  grower: growerStill,
  interface: interfaceStill,
  island: islandStill,
};

const still: PlateDrawing = (o) => {
  const make = STILLS[String(o.still)];
  if (!make) throw new Error(`No still ${String(o.still)}`);
  const { node } = make();
  return node.querySelector('.fig-drawing') ?? node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { heap, still };
