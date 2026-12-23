// Lesson 9: an agate cut in half, as a still. Drawn: a rounded nodule with a
// rough rind, concentric bands of chalcedony laid down from the outside in,
// each following the shape of the one before, then a hollow centre lined with
// small quartz crystals where the silica-bearing water ran slower and the
// crystals had room to grow. A small inlet channel marks where the solutions
// may have come in. Bands from a fixed seed, so the drawing never changes.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { DUSK, cream, fade, mix, pale, still } from './art';

const W = 400;
const H = 262;

/** A smooth closed curve round (cx, cy), its radius wandering by `wobble`. */
function blob(cx: number, cy: number, r: number, wobble: number[], k: number): string {
  const n = wobble.length;
  const at = (i: number) => { const a = ((i % n) / n) * Math.PI * 2; const q = r * (1 + wobble[i % n] * k); return [cx + Math.cos(a) * q * 1.18, cy + Math.sin(a) * q]; };
  const mid = (a: number[], b: number[]) => `${((a[0] + b[0]) / 2).toFixed(1)},${((a[1] + b[1]) / 2).toFixed(1)}`;
  return `M${mid(at(0), at(1))} ${wobble.map((_, i) => `Q${at(i + 1).map((v) => v.toFixed(1)).join(',')} ${mid(at(i + 1), at(i + 2))}`).join(' ')} Z`;
}

export function agateStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H, DUSK);
  const rng = makeRng(17);
  const wobble = Array.from({ length: 13 }, () => rng() - 0.5);
  const [cx, cy] = [128, 142];
  s.append(cream(12, 24, 'An agate cut in half', { as: 'title' }),
    svg('ellipse', { cx, cy: cy + 104, rx: 104, ry: 9, fill: '#120a16', opacity: 0.45 }),
    svg('path', { d: blob(cx, cy, 100, wobble, 0.26), fill: '#5d432c' }), svg('path', { d: blob(cx - 1, cy - 2, 96, wobble, 0.26), fill: '#8a6846' }));
  // The bands, each following the one outside it, wide ones and hairlines by turns.
  const tones = ['#d9c6a8', '#b98557', '#efe6d4', '#9b5c37', '#e3d3b6', '#c89362', '#f4ecdd', '#864a2c', '#dcc7a4', '#b57647', '#f1e7d5', '#a4633b', '#e9dcc2'];
  let r = 91;
  tones.forEach((c, i) => {
    s.append(svg('path', { d: blob(cx, cy, r, wobble, 0.26 + i * 0.012), fill: c }), svg('path', { d: blob(cx, cy, r - 1.8, wobble, 0.26 + i * 0.012), fill: 'none', stroke: mix(c, '#4a2412', 0.35), 'stroke-width': 0.8, opacity: 0.7 }));
    r -= 3.6 + (i % 3) * 1.6;
  });
  // The last space, lined with quartz points.
  s.append(svg('path', { d: blob(cx, cy, r + 1, wobble, 0.4), fill: '#e8edf2' }), svg('path', { d: blob(cx, cy, r * 0.62, wobble, 0.4), fill: '#4a4660' }));
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * Math.PI * 2;
    const [ox, oy] = [Math.cos(a) * 1.18, Math.sin(a)];
    const tip = r * (0.3 + rng() * 0.2);
    const w = 5;
    s.append(svg('path', { d: `M${cx + ox * r * 0.86 - oy * w},${cy + oy * r * 0.86 + ox * w} L${cx + ox * tip},${cy + oy * tip} L${cx + ox * r * 0.86 + oy * w},${cy + oy * r * 0.86 - ox * w} Z`, fill: i % 2 ? '#f7fafc' : '#c4cedb', stroke: '#8f9bb0', 'stroke-width': 0.5 }));
  }
  s.append(svg('path', { d: `M${cx - 78},${cy - 48} Q${cx - 40},${cy - 92} ${cx + 30},${cy - 88}`, fill: 'none', stroke: fade('#ffffff', 0.28), 'stroke-width': 9, 'stroke-linecap': 'round' }));
  const tag = (x: number, y: number, ty: number, n: string, name: string, subs: string[]) => s.append(
    svg('path', { d: `M${x},${y} L254,${ty - 4}`, stroke: '#241a2c', 'stroke-width': 3, opacity: 0.6 }), svg('path', { d: `M${x},${y} L254,${ty - 4}`, stroke: '#fbeedb', 'stroke-width': 1.2 }), svg('circle', { cx: x, cy: y, r: 3, fill: '#fbeedb' }),
    cream(258, ty, `${n} ${name}`), ...subs.map((t, i) => pale(258, ty + 16 + i * 15, t)));
  tag(cx + 92, cy - 48, 62, '1', 'rind', ['wall of the old hole']);
  tag(cx + 62, cy - 8, 122, '2', 'bands', ['chalcedony, laid', 'from the outside in']);
  tag(cx + 18, cy + 12, 196, '3', 'quartz crystals', ['in the last open space']);
  return { node };
}
