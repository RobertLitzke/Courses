// Branch W4: knot density as resolution. Every knot in a pile carpet is one
// square of color, so the number of knots per square centimetre decides how
// smooth a curve can be, much as pixels do on a screen. The figure draws a
// rosette 6 cm across at the chosen density, and counts knots and working
// days for a carpet 2 by 3 metres, at about 10,000 knots a day for one
// skilled weaver (a commonly quoted rate; real rates vary).
// An everyday figure: the reader should be able to work out that a smoother
// curve is paid for in knots, and so in days: the picture and the days change
// together.
// Goal 'fine': a coarse density (16 or fewer) and a fine one (49 or more) both tried.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, slider } from './kit';
import { linen, LOOK, threads } from './look';

export const PER_DAY = 10000;
export const AREA_CM2 = 200 * 300;
export const knots = (density: number) => density * AREA_CM2;
export const days = (density: number) => knots(density) / PER_DAY;

const [W, H] = [400, 330];
/** The magnified square: its corner and side, and the centimeters it stands for. */
const [BX, BY, BOX, CM] = [16, 40, 216, 6];
const PALE = '#efe6cf';

const colorAt = (x: number, y: number) => {
  const r = Math.hypot(x, y);
  const th = Math.atan2(y, x);
  if (r > 0.62 && r < 0.8) return COL.madder;
  if (r < 0.55 && r > 0.12 && Math.cos(6 * th) > -0.1 + 1.1 * (r - 0.12)) return COL.indigo;
  if (r <= 0.12) return COL.gold;
  return PALE;
};

let ids = 0;

export const knotsFigure = figure(['fine'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  const work = threads(COL.waged);
  f.svg.append(linen(W, H), work.defs, LOOK.ink(BX, 26, `A rosette ${CM} cm across`, { as: 'title' }), g);
  let density = 9;
  const seen = new Set<'coarse' | 'fine'>();

  const paint = () => {
    const n = Math.round(Math.sqrt(density) * CM);
    const cell = BOX / n;
    // Each knot a tuft: rounded, lit from the upper left, with the shadow between it and the next.
    const id = `knot-${++ids}`;
    const parts: SVGElement[] = [svg('defs', {}, svg('pattern', { id, width: cell, height: cell, x: BX, y: BY, patternUnits: 'userSpaceOnUse' },
      svg('path', { d: `M0,0 H${cell} V${cell} H0 Z M${cell * 0.5},${cell * 0.05} A${cell * 0.45},${cell * 0.45} 0 1 0 ${cell * 0.5},${cell * 0.95} A${cell * 0.45},${cell * 0.45} 0 1 0 ${cell * 0.5},${cell * 0.05} Z`, 'fill-rule': 'evenodd', fill: '#1a1230', opacity: 0.34 }),
      svg('ellipse', { cx: cell * 0.4, cy: cell * 0.34, rx: cell * 0.2, ry: cell * 0.14, fill: '#ffffff', opacity: 0.3 })))];
    // A run of knots of one color is one mark, which keeps the finest carpet quick to draw.
    for (let j = 0; j < n; j++) {
      let start = 0;
      const at = (i: number) => (i < n ? colorAt(((i + 0.5) / n) * 2 - 1, ((j + 0.5) / n) * 2 - 1) : '');
      for (let i = 1; i <= n; i++) if (at(i) !== at(start)) { parts.push(svg('rect', { x: (BX + start * cell).toFixed(2), y: (BY + j * cell).toFixed(2), width: ((i - start) * cell + 0.3).toFixed(2), height: (cell + 0.3).toFixed(2), fill: at(start) })); start = i; }
    }
    const k = knots(density);
    const d = days(density);
    const X = (v: number) => 16 + (v / 600) * 368;
    parts.push(svg('rect', { x: BX, y: BY, width: BOX, height: BOX, fill: `url(#${id})` }),
      LOOK.ink(248, 66, String(density), { as: 'figure' }), LOOK.soft(248, 84, 'knots in each cm²'),
      LOOK.ink(248, 116, `${n} knots wide`), LOOK.soft(248, 131, 'across the rosette'),
      LOOK.ink(248, 172, 'A carpet 2 by 3 m', { as: 'title' }), LOOK.ink(248, 192, `${(k / 1e6).toFixed(k < 1e6 ? 2 : 1)} million knots`), LOOK.soft(248, 208, 'at 10,000 a day'),
      LOOK.ink(16, 278, `${Math.round(d)} working days for one weaver`), LOOK.soft(384, 278, `${Math.round(d / 4)} for four`, { anchor: 'end' }),
      svg('rect', { x: 16, y: 285, width: 368, height: 16.5, fill: '#ffffff', opacity: 0.5 }), svg('rect', { x: 16, y: 285, width: X(d) - 16, height: 16.5, fill: work.url, stroke: LOOK.deep(COL.waged), 'stroke-width': 0.8 }));
    for (const v of [0, 100, 200, 300, 400, 500, 600]) parts.push(svg('line', { x1: X(v), y1: 301.5, x2: X(v), y2: 306, stroke: LOOK.color.ink, 'stroke-width': 1.2 }), LOOK.soft(X(v), 320, v === 600 ? '600 days' : v === 500 ? '' : `${v}`, { anchor: v === 600 ? 'end' : v ? 'middle' : 'start' }));
    redraw(g, ...parts);
    f.readout.textContent = density <= 16
      ? 'At this density each knot is a large square, so curves turn into steps. Nomadic and village rugs are often this coarse, with bold, angular designs.'
      : density >= 49
        ? 'Fine enough for smooth curves, flowing tendrils and lettering. Court workshops wove carpets this fine, and a large one could take a team of weavers years.'
        : 'Curves begin to read as curves. Each doubling of density doubles the knots, and the time.';
    if (density <= 16) seen.add('coarse');
    if (density >= 49) seen.add('fine');
    if (seen.size === 2) t.done();
  };

  const s = slider('Knot density', { min: 4, max: 100, step: 1, value: density, show: (v) => `${v} per cm²`, onInput: (v) => { density = v; paint(); }, color: 'you' });
  f.controls.append(s.node);
  paint();
  return f.node;
});
