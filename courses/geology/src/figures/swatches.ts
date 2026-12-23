// Lesson 6: a drawn hand sample of each kind of rock, for the chart of heat and
// depth and the grid of igneous rocks.

import { svg } from 'didactics/dom';
import { hexagon, line } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { blend } from '../../../../models/diagram-art/src/tone';
import { cellsOf, type Pt } from './cells';
import { LOOK } from './look';

export type Texture =
  | 'sediment' | 'layers' | 'grains' | 'shells' | 'slate' | 'phyllite' | 'schist' | 'gneiss' | 'migmatite'
  | 'quartzite' | 'marble' | 'granite' | 'basalt' | 'greenschist' | 'amphibolite' | 'blueschist' | 'melt' | 'diorite' | 'gabbro' | 'rhyolite' | 'andesite';

/** Grains scattered at random: each color with its share, at a grain size in drawing units. */
function speckle(x: number, y: number, w: number, h: number, mix: [string, number][], size: number, seed: number, stretch = 1): SVGElement[] {
  const rng = makeRng(seed);
  const total = mix.reduce((s, [, k]) => s + k, 0);
  const n = Math.round((w * h) / (size * size * 1.3));
  const out: SVGElement[] = [];
  for (let i = 0; i < n; i++) {
    let r = rng() * total;
    const c = mix.find(([, k]) => (r -= k) < 0)?.[0] ?? mix[0][0];
    const s = size * (0.6 + rng() * 0.8);
    out.push(svg('rect', { x: x + rng() * (w - s * stretch), y: y + rng() * (h - s / stretch), width: s * stretch, height: s / stretch, fill: c, rx: s * 0.2 }));
  }
  return out;
}

/** Crystals that grew until they met: no gaps and no round corners. `size` is about how wide each is. */
function crystals(x: number, y: number, w: number, h: number, mix: [string, number][], size: number, seed: number): SVGElement[] {
  const rng = makeRng(seed);
  const total = mix.reduce((s, [, k]) => s + k, 0);
  const [nx, ny] = [Math.round(w / size), Math.round(h / size)];
  const seeds = Array.from({ length: nx * ny }, (_, i): Pt => [((i % nx) + 0.05 + rng() * 0.9) * (w / nx), (Math.floor(i / nx) + 0.05 + rng() * 0.9) * (h / ny)]);
  return cellsOf(seeds, w, h, size * 5).map((cell) => {
    let r = rng() * total;
    const fill = mix.find(([, k]) => (r -= k) < 0)?.[0] ?? mix[0][0];
    return svg('polygon', { points: cell.map(([a, b]) => `${(x + a).toFixed(1)},${(y + b).toFixed(1)}`).join(' '), fill, stroke: blend(fill, '#241d17', 0.4), 'stroke-width': 0.6 });
  });
}

/** Wavy bands across a box, alternating two colors. */
function bands(x: number, y: number, w: number, h: number, a: string, b: string, n: number, wave: number, seed: number): SVGElement[] {
  const rng = makeRng(seed);
  const out: SVGElement[] = [svg('rect', { x, y, width: w, height: h, fill: a })];
  for (let i = 0; i < n; i++) {
    const y0 = y + ((i + 0.5) / n) * h;
    const th = (h / n) * (0.25 + rng() * 0.3);
    const ph = rng() * 6;
    const top: string[] = [];
    const bot: string[] = [];
    for (let k = 0; k <= 20; k++) {
      const xx = x + (k / 20) * w;
      const dy = Math.sin(k / 3 + ph) * wave;
      top.push(`${xx},${Math.max(y, y0 + dy - th / 2)}`);
      bot.unshift(`${xx},${Math.min(y + h, y0 + dy + th / 2)}`);
    }
    out.push(svg('polygon', { points: [...top, ...bot].join(' '), fill: b }));
  }
  return out;
}

export function swatch(tex: Texture, x: number, y: number, w: number, h: number): SVGElement[] {
  const box = (fill: string) => svg('rect', { x, y, width: w, height: h, fill });
  const lines = (n: number, color: string, width: number, tilt = 0, dash?: string) =>
    Array.from({ length: n }, (_, i) => {
      const yy = y + ((i + 0.5) / n) * h;
      return line(x + 1, yy - tilt / 2, x + w - 1, yy + tilt / 2, color, width, dash ? { 'stroke-dasharray': dash } : {});
    });
  const s = 7 + tex.length;
  switch (tex) {
    case 'sediment': {
      const rng = makeRng(s);
      return [box('#efe3c8'), ...Array.from({ length: 70 }, () => svg('circle', { cx: x + 3 + rng() * (w - 6), cy: y + h * 0.35 + rng() * h * 0.62, r: 1 + rng() * 2.5, fill: ['#b9a27c', '#8b7a66', '#d4a54a'][Math.floor(rng() * 3)] })), LOOK.soft(x + w / 2, y + 16, 'loose', { anchor: 'middle' })];
    }
    case 'layers':
      return [box('#6f675d'), ...lines(9, '#59524a', 2.2), ...lines(9, '#857c70', 0.7).map((l, i) => (l.setAttribute('transform', `translate(0 ${3 + (i % 2)})`), l))];
    case 'grains':
      return [box('#c9a66b'), ...speckle(x, y, w, h, [['#e3c27a', 6], ['#d9b98a', 3], ['#a8865a', 1]], 6, s)];
    case 'shells': {
      const rng = makeRng(s);
      return [box('#cfc6b4'), ...speckle(x, y, w, h, [['#c3b9a5', 1], ['#d9d1c0', 1]], 3, s), ...Array.from({ length: 9 }, () => {
        const cx = x + 10 + rng() * (w - 20);
        const cy = y + 10 + rng() * (h - 20);
        return svg('path', { d: `M${cx - 6},${cy} a6,5 0 0,1 12,0`, fill: 'none', stroke: '#8a7d68', 'stroke-width': 1.6 });
      })];
    }
    case 'slate':
      return [box('#4c5058'), ...lines(16, '#5d626b', 1, -10)];
    case 'phyllite':
      return [box('#6b6f6a'), ...lines(12, '#a7aca3', 1.4, -8, '6 3')];
    case 'schist': {
      const rng = makeRng(s);
      return [box('#8d8a80'), ...speckle(x, y, w, h, [['#d8d4c4', 4], ['#5b5a55', 2]], 5, s, 2.6),
        ...Array.from({ length: 6 }, () => svg('circle', { cx: x + 8 + rng() * (w - 16), cy: y + 8 + rng() * (h - 16), r: 3.5, fill: '#9c2f3a', stroke: '#5e1a22', 'stroke-width': 0.8 }))];
    }
    case 'gneiss':
      return bands(x, y, w, h, '#e7ddd0', '#3e3a3a', 6, 3, s);
    case 'migmatite': {
      const rng = makeRng(s + 3);
      return [...bands(x, y, w, h, '#e7ddd0', '#3e3a3a', 5, 6, s),
        ...Array.from({ length: 5 }, () => svg('ellipse', { cx: x + 10 + rng() * (w - 20), cy: y + 10 + rng() * (h - 20), rx: 6 + rng() * 9, ry: 4 + rng() * 5, fill: '#f3e6e0', opacity: 0.95 }))];
    }
    case 'quartzite': {
      const out = [box('#e9e1d6')];
      for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) out.push(hexagon(x + 6 + c * 13.5 + (r % 2) * 6.5, y + 6 + r * 13, 7.3, { fill: r % 3 === 0 && c % 2 ? '#ddd2c2' : '#f1ebe1', stroke: '#c9bba6', 'stroke-width': 0.7 }));
      return out;
    }
    case 'marble': {
      const out = [box('#f4f1ec')];
      for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) out.push(hexagon(x + 8 + c * 16 + (r % 2) * 8, y + 8 + r * 15, 8.6, { fill: (r + c) % 4 ? '#f6f3ee' : '#e9e5df', stroke: '#d8d2c8', 'stroke-width': 0.7 }));
      out.push(svg('path', { d: `M${x},${y + h * 0.6} C${x + w * 0.3},${y + h * 0.4} ${x + w * 0.6},${y + h * 0.9} ${x + w},${y + h * 0.5}`, fill: 'none', stroke: '#b7b3ad', 'stroke-width': 1.5, opacity: 0.7 }));
      return out;
    }
    case 'granite':
      return crystals(x, y, w, h, [['#e3a99a', 4], ['#f2ece4', 3], ['#a9a7a6', 3], ['#2f2c2c', 1.2]], 10, s);
    case 'diorite':
      return crystals(x, y, w, h, [['#efebe5', 5], ['#2f2c2c', 4], ['#8e8c88', 1]], 9, s);
    case 'gabbro':
      return crystals(x, y, w, h, [['#2a2828', 5], ['#85888e', 3], ['#4d6243', 1]], 9, s);
    case 'rhyolite':
      return [box('#d9b3a8'), ...speckle(x, y, w, h, [['#c99e93', 3], ['#eadbd3', 1], ['#f5f0ea', 0.4]], 2.4, s)];
    case 'andesite':
      return [box('#8c8a86'), ...speckle(x, y, w, h, [['#7b7975', 3], ['#a3a19c', 2], ['#eeeae4', 0.5]], 2.4, s)];
    case 'basalt':
      return [box('#34343a'), ...speckle(x, y, w, h, [['#2a2a2f', 3], ['#4a4a52', 2], ['#6c6f78', 0.4]], 2.2, s)];
    case 'greenschist':
      return [box('#5f7a5b'), ...speckle(x, y, w, h, [['#7d9a74', 3], ['#4c6648', 2], ['#c8c19a', 0.6]], 4, s, 2.8)];
    case 'amphibolite':
      return [box('#2f3a33'), ...speckle(x, y, w, h, [['#1f2723', 4], ['#e9e4d8', 2], ['#3f5047', 2]], 5, s, 2.4)];
    case 'blueschist':
      return [box('#4f6687'), ...speckle(x, y, w, h, [['#3c5274', 3], ['#7e94b3', 2], ['#8a3a44', 0.3]], 4, s, 2.8)];
    case 'melt': {
      const rng = makeRng(s);
      return [box('#e0662f'), svg('rect', { x, y, width: w, height: h * 0.5, fill: '#f29a3d', opacity: 0.6 }),
        ...Array.from({ length: 10 }, () => svg('rect', { x: x + 4 + rng() * (w - 12), y: y + 4 + rng() * (h - 12), width: 4 + rng() * 5, height: 2 + rng() * 3, fill: '#5b2a1b', opacity: 0.7, transform: '' }))];
    }
  }
}
