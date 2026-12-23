// The Circuitry course's look: a circuit board come alive, and the drafting sheet it was drawn on.
//
// 1. DARK is solder-mask green. Boards, real parts and every marquee stand on it.
// 2. LIGHT is drafting vellum with a green cast. Schematics, scope traces, graphs and anything read for a number.
// 3. Material: the trace. A line that carries something is a ribbon of color between two darker edges
//    (`trace` in SVG, `copper` on a canvas), and the point being measured is a ringed solder pad (`pad`).
// 4. Voltage is the ribbon's color, ground blue through plum to orange (`volt`); on the dark ground a higher
//    voltage also glows more. Current is yellow light moving along it, faster for more. Never swap the two.
// 5. Lines: 3 for a wire or a curve, 2 for a symbol's own ink, 1.4 for axes, 0.7 for the grid. Dashes are a guess or a reading.
// 6. Schematics keep standard symbols, square corners and level wires. Round pads at wires only where three meet.
//    On a board, traces turn at 45 degrees.
// 7. Resistance is violet, power and heat red, as in COL. Words in a color use `deep(key)` on the light ground.
// 8. A marquee: the board seen from above and in front, one or two real parts standing on it, their own light
//    the only light, volts and amps printed beside the trace they belong to.
// 9. Avoid circuit-board wallpaper, neon, chrome, glow on the light ground, and traces that go nowhere near the subject.

import { svg } from 'didactics/dom';
import { look } from '../../../../../models/diagram-art/src/look';
import { fade, glow, mix, sweep } from '../../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../../models/diagram-art/src/stage';
import type { Dress } from '../circuit/schematic';
import { COL, type ColorKey } from './kit';

/** The ink of the light ground, for lines (LOOK.ink writes words in it). */
export const INK = '#17302a';

export const LOOK = look({
  paper: ['#eef4e4', '#d6e3cf'], dusk: ['#124b38', '#0a2c22'],
  ink: INK, soft: '#47625a', cream: '#f4f3e2', pale: '#b9d3c4', grain: 0.45,
});

type Points = readonly (readonly [number, number])[];
const along = (pts: Points) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** A palette color dark enough for words on the light ground. */
export const deep = (key: ColorKey): string => mix(COL[key], INK, 0.42);

/** The darker edge of a ribbon of `color`. */
export const edge = (color: string): string => mix(color, '#0c2019', 0.62);

/** A voltage's color, from ground's blue through plum to orange at `top`. `lit` is for the dark ground, where it is lighter. */
export function volt(v: number, top: number, lit = false): string {
  const t = top > 0 ? Math.max(0, Math.min(1, v / top)) : 0;
  const [low, mid, high] = lit ? ['#5277cf', '#c2657c', '#ff9b4a'] : [COL.ground, '#a3567a', COL.voltage];
  return t < 0.5 ? mix(low, mid, t * 2) : mix(mid, high, t * 2 - 1);
}

/** A line that carries something, in SVG: a ribbon of `color` (#rrggbb) between two darker edges. */
export function trace(pts: Points, color: string, width = 3): SVGElement {
  const line = (stroke: string, w: number) => svg('polyline', { points: along(pts), fill: 'none', stroke, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  return svg('g', {}, line(edge(color), width + 1.6), line(color, width));
}

/** A solder pad: the point being measured. */
export const pad = (x: number, y: number, color: string): SVGElement => svg('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` },
  svg('circle', { r: 6.4, fill: LOOK.paper[0], stroke: INK, 'stroke-width': 1.6 }),
  svg('circle', { r: 3, fill: color, stroke: INK, 'stroke-width': 0.8 }));

/** A schematic drawn for the light ground: pass it as `dress` to `schematic()`. */
export const VELLUM: Dress = {
  ink: INK, paper: '#f8fbf1', casing: '#35504a', volt,
  words: (x, y, text, anchor) => LOOK.ink(x, y, text, { anchor }),
};

/** A voltage's color for its words on the dark ground, lifted so ground's blue still reads. */
export const voltWord = (v: number, top: number): string => volt(v, top, true).replace(/[\d.]+(?=,)/g, (n) => String(Math.round(Number(n) + (255 - Number(n)) * 0.36)));

/** A copper trace on the board, on a canvas: `lit` 0 to 1 is how strongly it glows with its voltage. */
export function copper(c: Ctx, pts: Points, color: string, lit: number, width = 8): void {
  const run = (stroke: string, w: number, dy = 0) => {
    c.save();
    c.translate(0, dy);
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.stroke();
    c.restore();
  };
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.globalCompositeOperation = 'lighter';
  for (const [w, a] of [[30, 0.05], [21, 0.08], [14, 0.13]]) run(color.replace(/[\d.]+\)$/, `${(a * lit).toFixed(3)})`), w);
  c.globalCompositeOperation = 'source-over';
  run('rgba(3,20,14,0.5)', width + 2, 2);
  run('#0b2a20', width + 2);
  run(color, width);
  run(fade('#fff2dc', 0.16 + 0.24 * lit), 1.2, -width / 2 + 1.4);
  c.restore();
}

/** Current on a copper trace: a bead of yellow light with a short tail, at `x`, `y`, heading along `dx`, `dy`. Shorten `tail` just past a corner. */
export function bead(c: Ctx, x: number, y: number, dx: number, dy: number, tail = 7): void {
  c.save();
  c.globalCompositeOperation = 'lighter';
  glow(c, x, y, 11, '#ffc83c', 0.7);
  c.globalCompositeOperation = 'source-over';
  c.lineCap = 'round';
  c.strokeStyle = fade('#ffe07a', 0.6);
  c.lineWidth = 3;
  sweep(c, [[x - dx * tail, y - dy * tail], [x, y]]);
  c.stroke();
  c.fillStyle = '#fff6cf';
  c.beginPath();
  c.arc(x, y, 2.7, 0, 7);
  c.fill();
  c.restore();
}
