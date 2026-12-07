// Lesson 9: an agate cut in half, as a still. Drawn: a rounded nodule with a
// rough rind, concentric bands of chalcedony laid down from the outside in,
// each following the shape of the one before, then a hollow centre lined with
// small quartz crystals where the silica-bearing water ran slower and the
// crystals had room to grow. A small inlet channel marks where the solutions
// may have come in. Bands from a fixed seed, so the drawing never changes.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { label, line, still } from 'didactics/draw';
import { COL } from './kit';

const W = 400;
const H = 230;

function blob(cx: number, cy: number, r: number, wobble: number[], k: number): string {
  const pts = wobble.map((w, i) => {
    const a = (i / wobble.length) * Math.PI * 2;
    const rr = r * (1 + w * k);
    return [cx + Math.cos(a) * rr * 1.25, cy + Math.sin(a) * rr];
  });
  return `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' L')} Z`;
}

export function agateStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  const rng = makeRng(17);
  const wobble = Array.from({ length: 28 }, () => rng() - 0.5);
  const cx = 150;
  const cy = 118;
  s.append(svg('path', { d: blob(cx, cy, 92, wobble, 0.12), fill: '#7a5a3a', stroke: COL.ink, 'stroke-width': 1.5 }));
  const colours = ['#c9b7a0', '#e9e0d2', '#9a6a4a', '#efe8dc', '#b48660', '#dcd2c4', '#8e5a3a', '#f2ece2', '#a87a58', '#e4dccf'];
  for (let i = 0; i < colours.length; i++) {
    const r = 84 - i * 6.5;
    s.append(svg('path', { d: blob(cx, cy, r, wobble, 0.12 + i * 0.01), fill: colours[i], stroke: 'rgba(0,0,0,0.12)', 'stroke-width': 0.6 }));
  }
  // The hollow, lined with quartz points.
  const r0 = 18;
  s.append(svg('path', { d: blob(cx, cy, r0, wobble, 0.2), fill: '#f6f7f8', stroke: '#9aa', 'stroke-width': 0.8 }));
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const x = cx + Math.cos(a) * r0 * 1.2;
    const y = cy + Math.sin(a) * r0 * 0.95;
    s.append(svg('path', { d: `M${x},${y} L${cx + Math.cos(a) * 6},${cy + Math.sin(a) * 5}`, stroke: '#c7ccd0', 'stroke-width': 3, 'stroke-linecap': 'round' }));
  }
  s.append(line(cx + 112, cy - 8, cx + 70, cy - 6, COL.soft, 1));
  const tag = (x: number, y: number, tx: number, ty: number, text: string, sub: string) => s.append(line(x, y, tx - 4, ty - 4, COL.soft, 1), label(tx, ty, text, { bold: true, size: 'small' }), label(tx, ty + 13, sub, { size: 'small', soft: true }));
  tag(cx + 100, cy + 40, 290, 190, 'rind', 'the rough outside');
  tag(cx + 62, cy - 30, 290, 40, 'bands of chalcedony', 'laid down from the outside in');
  tag(cx + 16, cy, 290, 110, 'quartz crystals', 'in the last open space');
  s.append(label(16, 18, 'An agate cut in half', { bold: true }));
  return { node };
}
