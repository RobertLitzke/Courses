// Lesson 4: one mineral, many colours, as a still. Three host minerals, each
// colourless when pure, with the trace atoms that colour their gem varieties
// (corundum: chromium for ruby, iron and titanium for blue sapphire; beryl:
// chromium or vanadium for emerald, iron for aquamarine, manganese for
// morganite; quartz: iron with natural radiation for amethyst, aluminium with
// radiation for smoky quartz), and below them two minerals coloured by their
// own copper, which keep their colour in every specimen.

import { svg } from 'didactics/dom';
import { DUSK, cream, mix, pale, still } from './art';

const ROWS: { host: string; gems: [string, string, string][] }[] = [
  { host: 'corundum', gems: [['pure', '#eceef0', ''], ['ruby', '#b0223a', 'chromium'], ['sapphire', '#1f4aa0', 'iron and/titanium']] },
  { host: 'beryl', gems: [['pure', '#eef2ee', ''], ['emerald', '#178a58', 'chromium/or vanadium'], ['aquamarine', '#7fc0d0', 'iron'], ['morganite', '#e9b1b8', 'manganese']] },
  { host: 'quartz', gems: [['rock crystal', '#eef0f2', ''], ['amethyst', '#8e5fae', 'iron and/radiation'], ['smoky', '#6a5a4a', 'aluminum and/radiation']] },
];

const W = 400;
const H = 402;

/** A cut gem seen from the side, its facets lit from the left. */
export function gem(x: number, y: number, fill: string, k = 1): SVGElement {
  const at = (pts: number[][], c: string) => svg('polygon', { points: pts.map(([a, b]) => `${(x + a * k).toFixed(1)},${(y + b * k).toFixed(1)}`).join(' '), fill: c, stroke: c, 'stroke-width': 0.6 });
  const [hi, mid, lo] = [mix(fill, '#ffffff', 0.5), mix(fill, '#ffffff', 0.18), mix(fill, '#140c1c', 0.32)];
  return svg('g', {},
    svg('ellipse', { cx: x, cy: y + 19 * k, rx: 15 * k, ry: 3 * k, fill: '#140c1c', opacity: 0.35 }),
    at([[-14, -11], [-5, -11], [-9, -3], [-20, -3]], hi), at([[-5, -11], [5, -11], [9, -3], [-9, -3]], mid), at([[5, -11], [14, -11], [20, -3], [9, -3]], fill),
    at([[-20, -3], [-9, -3], [0, 17]], mid), at([[-9, -3], [9, -3], [0, 17]], fill), at([[9, -3], [20, -3], [0, 17]], lo));
}

export function gemColoursStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H, DUSK);
  s.append(cream(14, 24, 'One clear mineral, one stray atom, one color', { as: 'title' }));
  const col = (k: number) => 52 + k * 99;
  ROWS.forEach((row, i) => {
    const y = 66 + i * 98;
    s.append(svg('line', { x1: 14, x2: W - 14, y1: y - 31, y2: y - 31, stroke: '#ffffff', opacity: 0.16 }));
    row.gems.forEach(([name, fill, trace], k) => {
      s.append(gem(col(k), y, fill), cream(col(k), y + 34, k ? name : row.host, { anchor: 'middle' }));
      (k ? trace.split('/') : ['pure: clear']).forEach((l, n) => s.append(pale(col(k), y + 48 + n * 13, l, { anchor: 'middle' })));
    });
  });
  const y = 360;
  s.append(
    svg('line', { x1: 14, x2: W - 14, y1: y - 31, y2: y - 31, stroke: '#ffffff', opacity: 0.16 }),
    gem(col(0), y, '#2e8a58'), cream(col(0), y + 34, 'malachite', { anchor: 'middle' }),
    gem(col(1), y, '#2a4a9a'), cream(col(1), y + 34, 'azurite', { anchor: 'middle' }),
    cream(200, y - 2, 'Color built in', { as: 'title' }), pale(200, y + 15, 'copper is part of the mineral,'), pale(200, y + 30, 'so every piece has the color'));
  return { node };
}
