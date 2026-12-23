// Lesson 11: an ophiolite, a slice of old ocean floor now on land, drawn as a
// column from the sea-floor sediment down to the mantle, with the copper ore
// where the sea-floor hot springs left it. The layers are drawn to a rough
// scale only; labels on the right name each and say how it formed. Fixed seed.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { DUSK, cream, mix, pale, still } from './art';

const W = 400;
const H = 412;

export function ophioliteStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H, DUSK);
  const rng = makeRng(11);
  const [x0, w, top] = [16, 176, 96];
  const layers: { h: number; fill: string; name: string; subs: string[] }[] = [
    { h: 20, fill: '#a5825a', name: 'sea-floor mud and chert', subs: ['umber and plankton silica'] },
    { h: 68, fill: '#333a3c', name: 'pillow lava', subs: ['basalt that erupted', 'under water'] },
    { h: 66, fill: '#4d5557', name: 'sheeted dikes', subs: ['the cracks that fed the', 'lava, side by side'] },
    { h: 78, fill: '#6d7168', name: 'gabbro', subs: ['the magma chamber,', 'cooled slowly'] },
    { h: 66, fill: '#3f6a49', name: 'serpentinite', subs: ['mantle peridotite,', 'altered by water'] },
  ];
  s.append(cream(12, 24, 'Old ocean floor, now on land', { as: 'title' }), svg('clipPath', { id: 'ophio' }, svg('rect', { x: x0, y: 40, width: w, height: 354, rx: 6 })));
  const g = svg('g', { 'clip-path': 'url(#ophio)' }, svg('rect', { x: x0, y: 40, width: w, height: top - 40, fill: '#2b5a7c' }), svg('rect', { x: x0, y: 40, width: w, height: 22, fill: '#3b7296' }));
  s.append(g, pale(x0 + 8, 56, 'sea water in,', { color: '#a9dcff' }), pale(x0 + 8, 71, 'hot water out', { color: '#ffc08a' }));
  let y = top;
  layers.forEach((L, i) => {
    g.append(svg('rect', { x: x0, y, width: w, height: L.h + 1, fill: L.fill }));
    if (i === 0) for (let k = 0; k < 3; k++) g.append(svg('path', { d: `M${x0},${y + 5 + k * 6} q44,${k % 2 ? 3 : -3} 88,0 t88,0`, fill: 'none', stroke: '#7d5f3d', 'stroke-width': 1.2 }));
    if (i === 1) for (let r = 0; r < 4; r++) for (let c = -1; c < 7; c++) {
      const [cx, cy, rx] = [x0 + 14 + c * 29 + (r % 2) * 15, y + 8 + r * 18, 14.5 + rng() * 2];
      g.append(svg('ellipse', { cx, cy, rx, ry: 10, fill: '#22282a' }), svg('ellipse', { cx, cy: cy - 0.8, rx: rx - 2, ry: 8, fill: '#596467' }), svg('ellipse', { cx: cx - 3, cy: cy - 3, rx: 6, ry: 2.6, fill: '#7d898c', opacity: 0.7 }));
    }
    if (i === 2) for (let k = 0, x = x0; x < x0 + w; k++) { const d = 7 + rng() * 8; g.append(svg('rect', { x, y, width: d, height: L.h, fill: ['#444c4e', '#5b6466', '#4f585a'][k % 3] }), svg('rect', { x, y, width: 1.6, height: L.h, fill: '#2b3133' })); x += d; }
    if (i === 3) for (let k = 0; k < 330; k++) {
      const [x, q, r] = [x0 + rng() * w, y + 2 + rng() * (L.h - 4), 1.8 + rng() * 2.2];
      g.append(svg('path', { d: `M${x - r},${q} l${r},${-r * 0.8} l${r},${r * 0.7} l${-r * 0.8},${r} Z`, fill: rng() < 0.5 ? '#e2decf' : '#2c3431' }));
    }
    if (i === 4) for (let k = 0; k < 11; k++) g.append(svg('path', { d: `M${x0},${y + 4 + k * 6.4} q40,${(rng() - 0.5) * 13} 88,0 t88,${(rng() - 0.5) * 6}`, fill: 'none', stroke: k % 3 ? '#5f9366' : '#b9d9a8', 'stroke-width': 1.4, opacity: 0.8 }));
    const ly = y + L.h / 2 - (i === 0 ? 4 : i === 1 ? 8 : 14);
    s.append(svg('line', { x1: x0 + w + 4, x2: 212, y1: y + L.h / 2, y2: ly, stroke: '#fbeedb', 'stroke-width': 1.2 }), cream(217, ly + 4, L.name), ...L.subs.map((t, n) => pale(217, ly + 19 + n * 14, t)));
    y += L.h;
  });
  // Water drawn down through the hot rock, back up at the chimney, leaving the ore.
  const [ox, oy] = [x0 + 96, top + 20];
  const flow = (d: string, c: string) => svg('path', { d, fill: 'none', stroke: c, 'stroke-width': 3.2, 'stroke-linecap': 'round', 'stroke-dasharray': '1 6' });
  const [cold, hot] = ['#8fd3ff', '#ff9a4a'];
  const barb = (x: number, y: number, up: boolean, c: string) => svg('path', { d: `M${x - 6},${y + (up ? 7 : -7)} L${x},${y} L${x + 6},${y + (up ? 7 : -7)}`, fill: 'none', stroke: c, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  for (const k of [-1, 1]) g.append(flow(`M${ox + k * 66},${top - 8} C${ox + k * 70},${oy + 40} ${ox + k * 68},${oy + 88} ${ox + k * 34},${oy + 104}`, cold), barb(ox + k * 68, oy + 52, false, cold), flow(`M${ox + k * 28},${oy + 104} C${ox + k * 12},${oy + 100} ${ox + k * 4},${oy + 80} ${ox + k * 3},${oy + 30}`, hot));
  g.append(barb(ox, oy + 34, true, hot));
  g.append(svg('path', { d: `M${ox - 32},${oy - 4} Q${ox},${oy - 14} ${ox + 32},${oy - 4} Q${ox + 18},${oy + 24} ${ox},${oy + 26} Q${ox - 18},${oy + 24} ${ox - 32},${oy - 4} Z`, fill: '#d9a93a' }), svg('path', { d: `M${ox - 22},${oy + 2} Q${ox},${oy - 6} ${ox + 20},${oy + 1}`, fill: 'none', stroke: '#fbe08a', 'stroke-width': 2.4 }),
    svg('path', { d: `M${ox - 8},${oy - 8} L${ox - 4},${oy - 34} L${ox + 4},${oy - 34} L${ox + 8},${oy - 8} Z`, fill: '#1d1a20' }),
    ...[0, 1, 2].map((k) => svg('path', { d: `M${ox},${oy - 36} q${-7 - k * 3},-12 ${2 + k * 2},-20 q${9 + k * 2},-7 ${k * 5},-16`, fill: 'none', stroke: mix('#1d1a20', '#6a7d8a', k * 0.3), 'stroke-width': 7 - k * 1.5, 'stroke-linecap': 'round', opacity: 0.6 })));
  s.append(svg('line', { x1: ox + 24, y1: oy, x2: 212, y2: 56, stroke: '#ffd257', 'stroke-width': 1.4 }), cream(217, 58, 'copper ore', { as: 'title', color: '#ffd257' }), pale(217, 74, 'left by a hot spring'));
  s.append(pale(x0 + w / 2, H - 5, 'a few miles from top to bottom', { anchor: 'middle' }));
  return { node };
}
