// A bridge has no look of its own. A figure about the soil or a store of carbon
// takes Dirt's (the pale green of a seed packet, torn soil with grains pressed
// into it); a figure about the rot and its fungi takes Fungi's (plum-brown
// dark, the fungus as thread with a pale core). The values and the small
// tools are copied from those two courses' look.ts.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { look } from '../../../../models/diagram-art/src/look';
import { wander } from '../../../../models/diagram-art/src/paint';
import { COL } from './kit';

export const LOOK = look({
  paper: ['#eff2dc', '#dae2ba'], ink: COL.ink, soft: '#575138', // Dirt
  dusk: ['#2c1922', '#452b36'], cream: '#fbefe2', pale: '#dcc6ca', // Fungi
  grain: 0.48,
});

/** The soil itself, light to dark, and the light core of a thread. */
export const EARTH = { pale: '#a98a62', mid: '#8b6f4e', dark: '#4a3424' } as const;
export const PALE_THREAD = '#efdcc0';
/** The reader's own place on a scale, as in Dirt. */
export const YOU = '#d98a3c';

export type Pt = readonly [number, number];
const f1 = (v: number) => v.toFixed(1);
export const pathOf = (pts: readonly Pt[]): string => `M${pts.map((p) => p.map(f1).join(',')).join('L')}Z`;

/** A box of soil, compost or wood with torn edges, `rough` units deep. The same seed tears it the same way. */
export function torn(x: number, y: number, w: number, h: number, seed: number, rough = 2): string {
  const tear = wander(seed, 6);
  let along = 0;
  const pts: Pt[] = [];
  const side = (x0: number, y0: number, dx: number, dy: number, len: number) => {
    for (let d = 0; d < len; d += 5) {
      const k = tear((along += 5)) * rough;
      pts.push([x0 + dx * d + dy * k, y0 + dy * d - dx * k]);
    }
  };
  side(x, y, 1, 0, w);
  side(x + w, y, 0, 1, h);
  side(x + w, y + h, -1, 0, w);
  side(x, y + h, 0, -1, h);
  return pathOf(pts);
}

/** One uneven stone of four to six sides, `r` across from its middle. */
function grain(x: number, y: number, r: number, rng: () => number): string {
  const n = 4 + Math.floor(rng() * 3);
  const turn = rng() * 6.3;
  return pathOf(Array.from({ length: n }, (_, i) => {
    const a = turn + (i / n) * Math.PI * 2;
    const d = r * (0.75 + rng() * 0.4);
    return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85] as const;
  }));
}

/** Grains pressed into a box of soil: `sand` as stones, `fine` as flecks, each a share from 0 to 1. */
export function grit(x: number, y: number, w: number, h: number, sand: number, fine: number, seed: number): SVGElement {
  const rng = makeRng(seed);
  const some = (n: number, r0: number, r1: number) => Array.from({ length: Math.round(n) }, () => grain(x + 3 + rng() * (w - 6), y + 3 + rng() * (h - 6), r0 + (r1 - r0) * rng() ** 2, rng)).join('');
  const area = (w * h) / 100;
  return svg('g', {},
    svg('path', { d: some(area * fine * 5, 0.6, 1.3), fill: '#c3a57a', opacity: 0.8 }),
    svg('path', { d: some(area * sand * 2.4, 1.8, 4.4), fill: '#dcb873', opacity: 0.9 }));
}

/** Fungal thread along a path: buff, with a pale core once it is wide enough to be a cord. */
export function thread(d: string, width = 1, color: string = COL.hypha): SVGElement {
  const line = (stroke: string, w: number) => svg('path', { d, stroke, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  return width < 2 ? line(color, width) : svg('g', {}, line(color, width), line(PALE_THREAD, width * 0.4));
}

/** A thread that forks as it searches: from (x, y) heading `turn` (0 is right, a quarter circle is down) for about `reach` units. */
export function branching(x: number, y: number, turn: number, reach: number, seed: number, forks = 3): string {
  const rng = makeRng(seed);
  let d = '';
  const grow = (x0: number, y0: number, a0: number, len: number, left: number) => {
    let [px, py, a] = [x0, y0, a0];
    d += `M${f1(px)},${f1(py)}`;
    for (let i = 0; i < Math.max(2, len / 7); i++) {
      a += (rng() - 0.5) * 0.8 + (a0 - a) * 0.25;
      px += Math.cos(a) * 7;
      py += Math.sin(a) * 7;
      d += `L${f1(px)},${f1(py)}`;
      if (left && rng() < 0.42) { const here = d; d = ''; grow(px, py, a + (rng() < 0.5 ? -0.8 : 0.8), len * 0.45, left - 1); d = here + d + `M${f1(px)},${f1(py)}`; }
    }
  };
  grow(x, y, turn, reach, forks);
  return d;
}

/** A chip of wood `w` by `h` about (x, y), turned, with its grain showing. */
export function chip(x: number, y: number, w: number, h: number, turn: number, color: string = '#a67c4e'): SVGElement {
  return svg('g', { transform: `translate(${f1(x)} ${f1(y)}) rotate(${f1(turn)})` },
    svg('path', { d: `M${-w / 2},${-h * 0.35} L${-w * 0.32},${-h / 2} L${w / 2},${-h * 0.42} L${w * 0.44},${h / 2} L${-w * 0.46},${h * 0.42} Z`, fill: color, stroke: '#4a2f1b', 'stroke-width': 0.9, 'stroke-linejoin': 'round' }),
    svg('path', { d: `M${-w * 0.36},${-h * 0.1} H${w * 0.38} M${-w * 0.3},${h * 0.2} H${w * 0.3}`, stroke: '#4a2f1b', 'stroke-width': 0.7, opacity: 0.55 }));
}
