// Lesson 24: why one number cannot size a body, as a still. Illustrative
// points, not the 1939 to 1940 survey's data: bust and hip girths for 160
// adult women, drawn from a fixed pseudo-random sequence with a realistic
// spread (bust around 90 cm, hips rising with bust but scattered). A band of
// one bust size is shaded, and the range of hips inside it is marked, which
// is what O'Brien's survey found: a single measurement left the rest of the
// body unpredictable.

import { svg } from 'didactics/dom';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, tint } from './kit';
import { linen, LOOK, stitch } from './look';

/** A fixed sequence of points so the picture is the same on every load. */
export function bodies(n = 160): [number, number][] {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
  return Array.from({ length: n }, () => {
    const bust = 90 + 8 * gauss();
    return [bust, 100 + 0.75 * (bust - 90) + 6 * gauss()];
  });
}

export const BAND: [number, number] = [88, 92];

const [W, H] = [400, 330];
const BX: [number, number] = [65, 120];
const HY: [number, number] = [75, 130];

export function bodiesStill(): { node: HTMLElement } {
  const { node, svg: s } = LOOK.still(W, H);
  const a = axes(LOOK, {
    x: 48, y: 62, w: 336, h: 214,
    across: { from: BX[0], to: BX[1], marks: [70, 80, 90, 100, 110, 120], name: 'bust, cm' },
    up: { from: HY[0], to: HY[1], marks: [80, 90, 100, 110, 120, 130], name: 'hips, cm' },
  });
  const pts = bodies().filter(([b, h]) => b > BX[0] && b < BX[1] && h > HY[0] && h < HY[1]);
  const within = ([b]: readonly [number, number]) => b >= BAND[0] && b <= BAND[1];
  const hips = pts.filter(within).map(([, h]) => h);
  const [lo, hi] = [Math.min(...hips), Math.max(...hips)];
  const [x0, x1] = BAND.map(a.X);
  const dye = LOOK.deep(COL.you);
  s.append(linen(W, H), LOOK.ink(16, 25, 'One bust size, many hips', { as: 'title' }), ...a.ground,
    svg('rect', { x: x0, y: a.Y(HY[1]), width: x1 - x0, height: 214, fill: tint(COL.you, 0.2) }),
    stitch([[x0, a.Y(HY[1])], [x0, a.Y(HY[0])]], dye, { wide: 1.3 }), stitch([[x1, a.Y(HY[1])], [x1, a.Y(HY[0])]], dye, { wide: 1.3 }));
  for (const p of pts) s.append(svg('circle', { cx: a.X(p[0]).toFixed(1), cy: a.Y(p[1]).toFixed(1), r: within(p) ? 4 : 3.2, fill: within(p) ? COL.you : LOOK.color.soft, stroke: within(p) ? dye : 'none', 'stroke-width': 0.9, opacity: within(p) ? 1 : 0.42 }));
  // The spread inside the one size, measured off.
  const bx = x1 + 9;
  s.append(svg('path', { d: `M${bx - 4},${a.Y(hi)} H${bx + 4} M${bx},${a.Y(hi)} V${a.Y(lo)} M${bx - 4},${a.Y(lo)} H${bx + 4}`, fill: 'none', stroke: dye, 'stroke-width': 2.4 }),
    LOOK.ink(56, 80, `Bust ${BAND[0]} to ${BAND[1]} cm:`, { color: dye }), LOOK.ink(56, 95, 'one size', { color: dye }),
    LOOK.ink(bx + 9, a.Y(lo) - 2, `Their hips: ${Math.round(lo)} to ${Math.round(hi)} cm`, { color: dye, edge: '#f4f6f2' }));
  return { node };
}
