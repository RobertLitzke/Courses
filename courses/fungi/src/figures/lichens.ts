// Lesson 10, A lichen is two (or three): a slice through a leafy lichen (a
// still), and a day in the life of a lichen that works only while it is wet,
// gaining in the light and losing in the dark.

import { svg } from 'didactics/dom';
import { arrow, line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { fade } from '../../../../models/diagram-art/src/paint';
import { COL, figure, guessFirst, slider } from './kit';
import { INK, LOOK, stipple } from './look';

const W = 400;

// ---- The layers (still) ----------------------------------------------------------------------------

export const layersStill = () => {
  const s = LOOK.still(W, 312);
  const parts: SVGElement[] = [];
  const [x0, x1] = [12, 232];
  const rng = makeRng(12);
  const fungus = (d: string, w: number, color: string = COL.hypha) => svg('path', { d, stroke: color, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round' });
  // Light from above, spent by the time it is through the algae.
  parts.push(...[48, 118, 188].map((x) => arrow(x, 26, x, 48, '#c98a2e', 2)), LOOK.soft(200, 40, 'light'));
  parts.push(svg('path', { d: `M${x0},58 Q70,51 122,57 T${x1},55 V240 H${x0} Z`, fill: '#fbf1df' }));
  // Skin: threads packed so tight that they look like cells.
  for (let r = 0; r < 3; r++) for (let x = x0 + 6 + (r % 2) * 5; x < x1 - 3; x += 10.4) parts.push(svg('ellipse', { cx: x, cy: 64 + r * 9.4 + Math.sin(x / 30) * 2, rx: 5.6, ry: 5, fill: r ? '#d3b684' : '#b9975b', stroke: '#8a6c3c', 'stroke-width': 0.9 }));
  // The core: loose threads with air between, running up among the algae.
  for (let i = 0; i < 30; i++) {
    const x = x0 + 5 + rng() * (x1 - x0 - 10);
    const y = 122 + rng() * 60;
    parts.push(fungus(`M${x.toFixed(1)},${y.toFixed(1)} q${(rng() * 30 - 15).toFixed(1)},${(8 + rng() * 14).toFixed(1)} ${(rng() * 44 - 22).toFixed(1)},${(20 + rng() * 18).toFixed(1)}`, 2.2));
  }
  for (let i = 0; i < 16; i++) { const x = x0 + 8 + i * 13.6; parts.push(fungus(`M${x},90 q${i % 2 ? 7 : -7},16 ${i % 3 ? 4 : -4},30 t${i % 2 ? -5 : 6},22`, 1.8)); }
  // The algae in their one band, each held by a thread.
  for (let r = 0; r < 2; r++) for (let x = x0 + 10 + r * 8; x < x1 - 6; x += 17) {
    const [cx, cy] = [x + rng() * 3, 102 + r * 15 + rng() * 3];
    parts.push(svg('circle', { cx, cy, r: 6.8, fill: COL.leaf }), svg('circle', { cx: cx - 2, cy: cy - 2, r: 2, fill: '#fff', opacity: 0.45 }), fungus(`M${cx - 7.6},${cy + 3} a8,8 0 0 0 11,4.4`, 1.8));
  }
  // The under skin, its holdfasts, and the bark they grip.
  for (let r = 0; r < 2; r++) for (let x = x0 + 5 + r * 5; x < x1 - 2; x += 10.4) parts.push(svg('ellipse', { cx: x, cy: 226 + r * 8, rx: 5.6, ry: 4.4, fill: '#7a5a3a', stroke: '#4d3524', 'stroke-width': 0.8 }));
  for (const x of [36, 82, 128, 174, 216]) parts.push(fungus(`M${x},238 q3,12 0,26 M${x},260 q-4,6 -10,9 M${x},260 q4,6 9,10`, 3.2, '#6e4f33'));
  parts.push(svg('path', { d: `M${x0},270 q30,-6 60,0 t60,0 t60,-2 t40,2 V292 H${x0} Z`, fill: '#a99a8c' }), stipple([x0, 270, x1 - x0, 21], () => 0.4, INK.ink, { size: 1.2, gap: 3.4, opacity: 0.5 }));
  const tag = (y: number, from: number, to: number, name: string, body: readonly string[], color?: string) => parts.push(
    svg('path', { d: `M${x1 + 5},${from}h5V${to}h-5 M${x1 + 10},${y - 4}h7`, stroke: INK.ink, 'stroke-width': 1.3, fill: 'none' }),
    LOOK.ink(x1 + 22, y, name, color ? { color } : {}), ...body.map((t, i) => LOOK.soft(x1 + 22, y + 15 + i * 15, t)));
  tag(72, 57, 88, 'Skin', ['tightly packed threads']);
  tag(112, 94, 126, 'Algae', ['make sugar from light'], LOOK.deep(COL.leaf));
  tag(168, 130, 218, 'Core', ['loose threads hold', 'air and water']);
  tag(244, 222, 268, 'Holdfasts', ['threads that grip', 'bark or rock']);
  parts.push(LOOK.ink(12, 18, 'A slice through a leafy lichen'), LOOK.soft(12, 306, 'about a fifth of a millimeter thick'));
  s.svg.append(...parts);
  return { node: s.node };
};

// ---- A day of wet and dry ---------------------------------------------------------------------------

/** Daylight from 0 (night) to 1 (noon), for an equinox day. */
export const light = (h: number) => Math.max(0, Math.sin((Math.PI * (h - 6)) / 12));

const P = 3;
const R = 0.6;

/** Carbon gained by the end of each hour of a day in which the lichen is wet for `hours` from `from`. */
export function lichenDay(from: number, hours: number): number[] {
  const out = [0];
  let c = 0;
  for (let h = 0; h < 24; h++) {
    const wet = ((h - from + 24) % 24) < hours;
    if (wet) c += P * light(h + 0.5) - R;
    out.push(c);
  }
  return out;
}

export const dayFigure = figure(['timing'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 3);
  const g = svg('g');
  f.svg.append(g);
  let from = 20;
  let hours = 4;
  let sawLoss = false;
  let sawGain = false;
  const paint = () => {
    const day = lichenDay(from, hours);
    const net = day[24];
    const ax = axes(LOOK, { x: 44, y: 78, w: 344, h: 124, across: { from: 0, to: 24, marks: [0, 6, 12, 18, 24], name: 'hour of the day' }, up: { from: -8, to: 16, marks: [-8, 0, 8, 16] } });
    const hour = ax.X(1) - ax.X(0);
    const spells = [[from, Math.min(24, from + hours)], [0, from + hours - 24]].filter(([a, b]) => b > a).flatMap(([a, b]) => [
      svg('rect', { x: ax.X(a), y: 78, width: ax.X(b) - ax.X(a), height: 124, fill: fade(COL.water, 0.24) }),
      svg('path', { d: `M${ax.X(a)},78V202M${ax.X(b)},78V202`, stroke: COL.water, 'stroke-width': 1.3 }),
    ]);
    // The day's light, as a strip of sky: dark at night, brightest at noon.
    const sky = Array.from({ length: 24 }, (_, h) => svg('rect', { x: ax.X(h), y: 26, width: hour + 0.5, height: 14, fill: light(h + 0.5) > 0 ? '#ffc45e' : LOOK.dusk[1], opacity: light(h + 0.5) > 0 ? 0.3 + 0.7 * light(h + 0.5) : 1 }));
    const pts = day.map((c, h) => [h, c] as const);
    redraw(g,
      ...ax.ground, ...spells, ...sky,
      LOOK.soft(38, 38, 'sun', { anchor: 'end' }),
      LOOK.ink(44, 17, 'night'), LOOK.ink(ax.X(12), 17, 'day', { anchor: 'middle' }), LOOK.ink(388, 17, 'night', { anchor: 'end' }),
      LOOK.ink(48, 71, 'carbon gained since midnight', { edge: '#f3e4da' }),
      line(44, ax.Y(0), 388, ax.Y(0), INK.ink, 1.3),
      ...(open()
        ? [ax.between(pts, pts.map(([h]) => [h, 0] as const), net >= 0 ? COL.food : INK.ink, 0.3), ax.curve(pts, INK.ink, 2.6), ax.dot(24, net, INK.ink, 5),
          LOOK.ink(388, 252, `net for the day: ${net > 0 ? '+' : net < 0 ? '−' : ''}${Math.abs(net).toFixed(1)}`, { anchor: 'end', as: 'title' })]
        : [LOOK.soft(ax.X(12), ax.Y(5), 'how does the day end?', { anchor: 'middle' })]),
      svg('rect', { x: 44, y: 242, width: 14, height: 11, fill: fade(COL.water, 0.35), stroke: COL.water }),
      LOOK.soft(64, 252, 'the lichen is wet', { color: LOOK.deep(COL.water) }),
    );
    if (!open()) return;
    const lit = Array.from({ length: 24 }, (_, h) => h).filter((h) => ((h - from + 24) % 24) < hours && light(h + 0.5) > 0).length;
    if (hours > 0 && net < 0) sawLoss = true;
    if (net > 0) sawGain = true;
    f.readout.textContent = hours === 0
      ? 'Dry all day, the lichen does nothing at all: no gain, and no loss. It can wait like this for months.'
      : lit === 0
        ? 'Wet only in the dark, the lichen wakes and breathes but cannot make sugar, so it ends the day poorer than it began.'
        : net > 0
          ? `Wet in daylight, its algae make more sugar than the partners burn, and it gains. The morning after a damp night is a lichen's best time.`
          : 'Wet in daylight for too short a time, or mostly in the dark: what the algae make does not cover the cost of being awake.';
    if (sawLoss && sawGain) t.done();
  };
  const fs = slider('Wet from', 0, 23, 1, from, (v) => `${v}:00`, (v) => { from = v; paint(); }, 'water');
  const hs = slider('Hours wet', 0, 12, 1, hours, (v) => `${v}`, (v) => { hours = v; paint(); }, 'water');
  f.controls.append(fs.node, hs.node);
  const open = guessFirst(t, f, {
    ask: 'A shower at 8 in the evening wets a lichen for four hours, all in the dark. Over the day, does it gain carbon or lose it?',
    options: ['It loses', 'It gains', 'Neither'],
    answer: 0,
    sliders: [fs, hs],
    after: () => paint(),
  });
  paint();
  return f.node;
});
