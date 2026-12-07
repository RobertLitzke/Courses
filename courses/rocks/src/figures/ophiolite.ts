// Lesson 11: an ophiolite, a slice of old ocean floor now on land, drawn as a
// column from the sea-floor sediment down to the mantle, with the copper ore
// where the sea-floor hot springs left it. The layers are drawn to a rough
// scale only; labels on the right name each and say how it formed. Fixed seed.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { label, line, still } from 'didactics/draw';
import { COL } from './kit';

const W = 400;
const H = 340;

export function ophioliteStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  const rng = makeRng(11);
  const x0 = 40;
  const w = 150;
  const top = 70;
  const layers: { h: number; fill: string; name: string; sub: string }[] = [
    { h: 14, fill: '#8a6a4a', name: 'sea-floor mud and chert', sub: 'umber, and plankton silica' },
    { h: 56, fill: '#3e3f3c', name: 'pillow lava', sub: 'basalt that erupted under water' },
    { h: 56, fill: '#4a4b46', name: 'sheeted dykes', sub: 'the feeders, side by side' },
    { h: 70, fill: '#5d5f55', name: 'gabbro', sub: 'the magma chamber, slowly cooled' },
    { h: 56, fill: '#3f5c3c', name: 'peridotite, now serpentinite', sub: 'the mantle below the crust' },
  ];
  let y = top;
  layers.forEach((L, i) => {
    s.append(svg('rect', { x: x0, y, width: w, height: L.h, fill: L.fill, stroke: COL.ink, 'stroke-width': 0.8 }));
    if (i === 1) {
      // Pillows.
      for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
        const cx = x0 + 14 + c * 25 + (r % 2) * 12;
        const cy = y + 10 + r * 18;
        if (cx < x0 + w - 8) s.append(svg('ellipse', { cx, cy, rx: 12, ry: 8, fill: '#4c4d48', stroke: '#26211d', 'stroke-width': 0.8 }));
      }
    } else if (i === 2) {
      for (let k = 0; k < 15; k++) s.append(line(x0 + 6 + k * 10, y, x0 + 6 + k * 10, y + L.h, '#2f302c', 1.2));
    } else if (i === 3) {
      for (let k = 0; k < 160; k++) s.append(svg('circle', { cx: x0 + 3 + rng() * (w - 6), cy: y + 3 + rng() * (L.h - 6), r: 1.4, fill: rng() < 0.5 ? '#e6e2d6' : '#26342b' }));
    } else if (i === 4) {
      for (let k = 0; k < 9; k++) s.append(svg('path', { d: `M${x0},${y + 6 + k * 6} q40,${(rng() - 0.5) * 10} 75,0 t75,0`, fill: 'none', stroke: '#6f8f5a', 'stroke-width': 1 }));
    }
    const ly = y + L.h / 2;
    s.append(line(x0 + w + 4, ly, 228, ly, COL.soft, 1), label(232, ly - 2, L.name, { bold: true, size: 'small' }), label(232, ly + 11, L.sub, { size: 'small', soft: true }));
    y += L.h;
  });
  // The ore lens at the top of the lavas, with a chimney.
  const oy = top + 14;
  s.append(svg('path', { d: `M${x0 + 70},${oy} q20,22 46,0 Z`, fill: '#b8963a', stroke: COL.ink, 'stroke-width': 0.8 }));
  s.append(svg('path', { d: `M${x0 + 90},${oy} l3,-16 l4,0 l3,16 Z`, fill: '#2a2622', stroke: COL.ink, 'stroke-width': 0.6 }));
  s.append(svg('path', { d: `M${x0 + 95},${oy - 17} q-4,-8 2,-14 q6,-6 0,-12`, fill: 'none', stroke: '#5a5550', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.6 }));
  s.append(line(x0 + 116, oy + 6, 228, top - 32, COL.soft, 1), label(232, top - 34, 'copper ore', { bold: true, size: 'small', fill: '#8a6a1a' }), label(232, top - 21, 'from a sea-floor hot spring', { size: 'small', soft: true }));
  s.append(label(16, 18, 'Old ocean floor on land', { bold: true }));
  s.append(label(x0 + w / 2, H - 6, 'a few kilometres from top to bottom', { size: 'small', soft: true, anchor: 'middle' }));
  return { node };
}
