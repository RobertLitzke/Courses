// The course's look: an engraved star atlas, printed by day and lit at night.
//
// 1. PAPER, a pale blue chart sheet, is for charts, geometry and anything seen
//    from outside. NIGHT, a deep blue, is for the sky and for bodies in space.
//    A window of sky on a paper sheet is a `plate`.
// 2. The material is the burin: round things are shaded by fine curved lines
//    on the side away from the light (`orb`), never by a heavy outline.
// 3. What is measured sits against a graduated edge, dark and light by turns,
//    like the border of a chart (`edge`). Use one edge to a figure.
// 4. Lines: graticule 0.6 and faint, orbits 1, sight lines and paths 1.8.
//    Only the thing the reader moves is thicker. Dashes mean "would have been"
//    or the second of two moments.
// 5. Light is a glow on NIGHT and a pale halo on PAPER (`starMark`).
// 6. Gold (`light`) is light, and the path or measure to watch. Blue is the
//    Earth, amber the Sun, brick a planet, rose a model's prediction.
// 7. A marquee is one body, large, with a thin lit rim, on an almost empty sky.
// 8. Avoid nebulae, star fields that compete with the marks, more than about
//    40 background stars, constellation figures and gold on every line.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { look } from '../../../../models/diagram-art/src/look';
import { glow, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';

/** The inks as colors, for lines and fills; the words are LOOK.ink(…) and so on. */
export const INKS = { ink: '#1a2340', soft: '#4a5776', cream: '#f5ecd6', pale: '#b4c0de' } as const;

export const LOOK = look({
  ...INKS,
  paper: ['#ebf1f7', '#d2deeb'],
  dusk: ['#0a1030', '#1b2b5b'],
  grain: 0.42,
});

/** Gold as it shows on the night, and as ink on the chart sheet. */
export const GOLD = '#f7cf74';
export const BRASS = '#96690c';
/** The graticule on the night and on paper. */
export const LINES = { night: '#7f95cf', paper: '#6f86ad' } as const;

/** A round body lit from `from` (degrees clockwise from the top), its far side shaded by engraved lines. */
export function orb(x: number, y: number, r: number, color: string, from = 0): SVGElement {
  const line = (t: number) => `M0,${-r} A${(r * t).toFixed(2)},${r} 0 0 1 0,${r}`;
  return svg('g', { transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${from + 90})` },
    svg('circle', { r, fill: color }),
    svg('path', { d: `M0,${-r} A${r},${r} 0 0 1 0,${r} A${r * 0.35},${r} 0 0 0 0,${-r}`, fill: INKS.ink, opacity: 0.28 }),
    ...(r < 5 ? [] : (r < 12 ? [0.68] : [0.5, 0.66, 0.79, 0.9])).map((t) => svg('path', { d: line(t), fill: 'none', stroke: INKS.ink, 'stroke-width': 0.7, opacity: 0.55 })));
}

/** A star that matters: a point of light with four short rays. `night` gives it a glow, else a pale halo and an ink edge. */
export function starMark(x: number, y: number, r: number, o: { night?: boolean; hollow?: boolean } = {}): SVGElement {
  const q = r * 0.34;
  const ray = (k: number) => `M0,${-r * k} L${q},${-q} L${r * k},0 L${q},${q} L0,${r * k} L${-q},${q} L${-r * k},0 L${-q},${-q}Z`;
  const [fill, halo] = [GOLD, o.night ? GOLD : '#ffffff'];
  return svg('g', { transform: `translate(${x.toFixed(1)},${y.toFixed(1)})` },
    ...(o.night ? [2.3, 1.6, 1.05] : [1.7, 1.2]).map((k) => svg('circle', { r: r * k, fill: halo, opacity: o.night ? 0.13 : 0.35 })),
    svg('path', { d: ray(1.35), fill: o.hollow ? 'none' : fill, stroke: o.night ? (o.hollow ? fill : 'none') : INKS.ink, 'stroke-width': o.hollow ? 1.3 : 0.9, 'stroke-linejoin': 'round' }));
}

/** A window of night sky on a paper sheet, with a graticule every `step` units out from its middle and `n` faint stars. */
export function plate(x: number, y: number, w: number, h: number, step: number, n = 26, seed = 5): SVGElement {
  const id = `plate-${seed}-${w}-${h}`;
  const rng = makeRng(seed);
  const lines: string[] = [];
  for (let u = (w / 2) % step; u < w; u += step) lines.push(`M${x + u},${y}v${h}`);
  for (let v = step / 2; v < h; v += step / 2) lines.push(`M${x},${y + v}h${w}`);
  return svg('g', {},
    svg('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, svg('stop', { offset: 0, 'stop-color': LOOK.dusk[0] }), svg('stop', { offset: 1, 'stop-color': LOOK.dusk[1] })),
    svg('rect', { x, y, width: w, height: h, fill: `url(#${id})` }),
    svg('path', { d: lines.join(' '), stroke: LINES.night, 'stroke-width': 0.6, opacity: 0.28 }),
    ...Array.from({ length: n }, () => svg('circle', { cx: (x + 5 + rng() * (w - 10)).toFixed(1), cy: (y + 5 + rng() * (h - 10)).toFixed(1), r: (0.5 + rng() ** 2 * 0.9).toFixed(2), fill: INKS.cream, opacity: 0.6 })));
}

/** A graduated edge from `x0` to `x1` at height `y`, a dark and a light length by turns, each `step` units, counted from the middle. */
export function edge(x0: number, x1: number, y: number, step: number): SVGElement {
  const mid = (x0 + x1) / 2;
  const dark: string[] = [];
  for (let k = Math.floor((x0 - mid) / step); mid + k * step < x1; k++) {
    if (k % 2) continue;
    const [a, b] = [Math.max(x0, mid + k * step), Math.min(x1, mid + (k + 1) * step)];
    if (b > a) dark.push(`M${a},${y}h${b - a}v5h${a - b}Z`);
  }
  return svg('g', {},
    svg('rect', { x: x0, y, width: x1 - x0, height: 5, fill: '#f8fafc', stroke: INKS.ink, 'stroke-width': 0.8 }),
    svg('path', { d: dark.join(' '), fill: INKS.ink }));
}

/** The night on a canvas: the ground, a faint curved graticule and a few engraved stars, for a marquee's `still`. */
export function night(c: Ctx, w: number, h: number, seed = 3): void {
  c.fillStyle = ramp(c, 0, 0, w * 0.35, h, [[0, LOOK.dusk[0]], [0.6, '#111c47'], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, w, h);
  c.strokeStyle = LINES.night;
  c.lineWidth = 0.6;
  c.globalAlpha = 0.13;
  // The sky's own latitude and longitude, seen from inside, its pole off the top left.
  const [px, py] = [-w * 0.2, -h * 0.5];
  for (let r = 120; r < 760; r += 62) { c.beginPath(); c.arc(px, py, r, 0, Math.PI / 1.6); c.stroke(); }
  for (let a = 0.1; a < 1.7; a += 0.14) { c.beginPath(); c.moveTo(px, py); c.lineTo(px + 800 * Math.cos(a), py + 800 * Math.sin(a)); c.stroke(); }
  c.globalAlpha = 1;
  const rng = makeRng(seed);
  for (let i = 0; i < 38; i++) {
    const [x, y, big] = [rng() * w, rng() * h, rng() ** 5];
    if (big > 0.3) glow(c, x, y, 5 + 6 * big, '#cfdcff', 0.35);
    c.fillStyle = INKS.cream;
    c.globalAlpha = 0.35 + 0.5 * big;
    c.beginPath(); c.arc(x, y, 0.5 + big, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}

/** The Sun's glow under its orb, on paper or night. */
export const sunHalo = (x: number, y: number, r: number): SVGElement => svg('g', {}, ...[3.2, 2.3, 1.6].map((k) => svg('circle', { cx: x, cy: y, r: r * k, fill: COL.sun, opacity: 0.14 })));
