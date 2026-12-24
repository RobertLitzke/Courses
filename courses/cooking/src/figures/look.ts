// The look of Kitchen Theory: a printed cookbook illustration.
// 1. The light ground is enamel white with an olive cast, for charts and things on a board. The dark ground is
//    the course's deep olive, a kitchen wall in shadow, for anything on the stove or in the oven.
// 2. Material: gouache. A thing is one rich flat color, one darker shape on its lower right, one pale stroke on
//    its upper left (`gouache` on canvas, `dab` in SVG). No outlines, no gradients on food.
// 3. Pots, ovens and food are cut open. The cut edge is a flat face with a pale line, and the science is inside.
// 4. Heat has one ramp (`heat`): blue for cold, pale straw, amber, then red. A chart line of temperature is
//    colored by the same ramp as the thing it measures. Around a flame there is a warm glow and nowhere else.
// 5. Lines: data 2.6, axes 1.2, dashed thresholds 1.2, leaders 1.3. Round ends.
// 6. Blue is water, straw yellow is oil, brown is browning and savoriness; the rest as COL in kit.ts.
// 7. A marquee is one pan or pot, large and cut open, with its chart printed on the front of the stove below it.
// 8. Avoid: utensils and scenery that do no work, steam over words, food shaded like a photograph, and meat.

import { svg } from 'didactics/dom';
import { look } from '../../../../models/diagram-art/src/look';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';

/** The words' colors, for lines that go with them. */
export const INK = { soft: '#585b45', cream: '#f8f1da', pale: '#cfd0ae' } as const;

export const LOOK = look({
  paper: ['#f6f6ea', '#e3e6d0'],
  dusk: ['#2b3118', '#444c27'],
  ink: COL.ink,
  ...INK,
  grain: 0.5,
});

const HEAT = [[0, COL.cold], [0.2, '#86a9b8'], [0.36, '#ecdfae'], [0.6, COL.warm], [1, COL.hot]] as const;
const hex = (s: string) => `#${s.match(/\d+/g)!.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;

/** The color of heat, `f` 0 (cold) to 1 (as hot as the figure goes). As #rrggbb, so it can be mixed again. */
export function heat(f: number): string {
  const k = Math.max(0, Math.min(1, f));
  const i = Math.max(1, HEAT.findIndex(([at]) => at >= k));
  const [[a, from], [b, to]] = [HEAT[i - 1], HEAT[i]];
  return hex(mix(from, to, (k - a) / (b - a)));
}

/** The heat ramp as an SVG gradient between two points: use it with `fill="url(#id)"`. `value` gives each stop's heat, 0 to 1. */
export function heatGradient(id: string, from: readonly [number, number], to: readonly [number, number], value: (k: number) => number = (k) => k, stops = 20): SVGElement {
  return svg('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: from[0], y1: from[1], x2: to[0], y2: to[1] },
    ...Array.from({ length: stops + 1 }, (_, i) => svg('stop', { offset: i / stops, 'stop-color': heat(value(i / stops)) })));
}

/** One thing in gouache on a canvas: flat color, its shadow inside the lower right edge. `lift` is how wide the shadow is. */
export function gouache(c: Ctx, path: Path2D, color: string, lift = 2.5, shade = 0.3): void {
  c.save();
  c.clip(path);
  c.fillStyle = mix(color, '#2a2412', shade);
  c.fill(path);
  c.translate(-lift * 0.7, -lift);
  c.fillStyle = color;
  c.fill(path);
  c.restore();
}

/** The same in SVG, for everyday figures: a path in flat color with its shadow, and a highlight stroke along `shine`. */
export function dab(d: string, color: string, shine = '', lift = 2): SVGElement {
  const id = `dab-${++dabs}`;
  return svg('g', {},
    svg('clipPath', { id }, svg('path', { d })),
    svg('g', { 'clip-path': `url(#${id})` },
      svg('path', { d, fill: mix(color, '#2a2412', 0.3) }),
      svg('path', { d, fill: color, transform: `translate(${-lift * 0.7} ${-lift})` })),
    ...(shine ? [svg('path', { d: shine, fill: 'none', stroke: '#fffdf2', 'stroke-width': 1.8, 'stroke-linecap': 'round', opacity: 0.75 })] : []));
}
let dabs = 0;

/** A kitchen wall in shadow, faintly tiled, down to `floor`. For a `still`. */
export function wall(c: Ctx, w: number, floor: number): void {
  c.fillStyle = ramp(c, 0, 0, 0, floor, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, w, floor);
  c.strokeStyle = fade('#171b0a', 0.16);
  c.lineWidth = 1.2;
  c.beginPath();
  for (let y = 34, row = 0; y < floor; y += 40, row++) {
    c.moveTo(0, y); c.lineTo(w, y);
    for (let x = row % 2 ? 40 : 0; x < w; x += 80) { c.moveTo(x, y); c.lineTo(x, y + 40); }
  }
  c.stroke();
}

/** A tongue of flame standing on (x, y), `tall` high, leaning by `lean`. */
export function flame(c: Ctx, x: number, y: number, tall: number, lean = 0): void {
  for (const [k, color, a] of [[1, '#cf5a22', 0.85], [0.7, '#eda43a', 0.95], [0.38, '#fdeeb4', 1]] as const) {
    const [h, w] = [tall * k, Math.min(9, 3 + tall * 0.2) * (0.35 + 0.65 * k)];
    c.beginPath();
    c.moveTo(x - w * 0.6, y);
    c.bezierCurveTo(x - w * 1.3, y - h * 0.35, x - w * 0.3 + lean * 0.5 * k, y - h * 0.6, x + lean * k, y - h);
    c.bezierCurveTo(x + w * 0.5 + lean * 0.4 * k, y - h * 0.6, x + w * 1.3, y - h * 0.35, x + w * 0.6, y);
    c.closePath();
    c.fillStyle = fade(color, a);
    c.fill();
  }
}

/**
 * A gas flame standing on (0, 0) and pointing up, `tall` high: clear blue with a
 * bright cone at its foot, and a soft orange tip that grows with the gas. Light
 * laid on light, with no edge anywhere.
 */
export function gasFlame(c: Ctx, tall: number, lean = 0): void {
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const [at, wide, high, color, a] of [
    [0.42, 7.4, 0.62, '#2b5fd8', 0.6], [0.72, 4.8, 0.42, '#f08a34', 0.5], [0.22, 3.4, 0.34, '#9fd0ff', 0.8],
  ] as const) {
    c.save();
    c.translate(lean * at, -tall * at);
    c.scale(wide / 10, (tall * high) / 10);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 10);
    for (const [k, b] of [[0, 1], [0.35, 0.72], [0.7, 0.22], [1, 0]]) g.addColorStop(k, fade(color, a * b));
    c.fillStyle = g;
    c.fillRect(-10, -10, 20, 20);
    c.restore();
  }
  c.restore();
}

/** Steam rising from a line `x0` to `x1` at height `y`, up to `rise`. `amount` 0 to 1; `run` moves it on. */
export function steam(c: Ctx, x0: number, x1: number, y: number, rise: number, amount: number, run: number): void {
  const n = Math.round(8 + 20 * amount);
  if (amount < 0.02) return;
  for (let i = 0; i < n; i++) {
    const k = (i * 0.7549 + run * (0.16 + (i % 3) * 0.03)) % 1;
    const x = x0 + (x1 - x0) * ((i * 0.5698 + 0.2) % 1) + Math.sin(k * 5 + i * 2) * 13 * k;
    glow(c, x, y - rise * k, 17 + 32 * k, '#f6f1df', 0.26 * Math.min(1, 0.3 + amount) * Math.sin(Math.PI * Math.min(1, k * 0.92 + 0.08)), 1.25);
  }
}
