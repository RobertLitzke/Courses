// Lesson 14: why pumice floats and scoria sinks. A piece of frozen lava froth
// is dropped into a glass of water. The reader picks the melt (pale and
// sticky, or dark and runny) and how much of the rock is gas bubbles. The
// stone's density is the glass's density times the share that is not bubble:
// pale glass 2.4 g/cm³, dark 2.8. It floats when that is under 1, so pale froth
// needs more than about 58% bubbles. Runny dark lava lets bubbles rise and
// burst, so it holds at most about 60%, never enough to float (64% needed).
// (Bubbles taken as sealed; in nature water seeps in and pumice sinks in time.)

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { redraw } from 'didactics/draw';
import { COL, choices, figure, guessFirst, slider } from './kit';
import { frame, ink, soft } from './art';

export type Froth = 'pale' | 'dark';
export const GLASS_DENSITY: Record<Froth, number> = { pale: 2.4, dark: 2.8 };
/** The most bubbles each melt can hold before they escape. */
export const MAX_BUBBLES: Record<Froth, number> = { pale: 0.9, dark: 0.6 };

export function froth(melt: Froth, bubbles: number): { kept: number; density: number; floats: boolean; name: string } {
  const kept = Math.min(bubbles, MAX_BUBBLES[melt]);
  const density = GLASS_DENSITY[melt] * (1 - kept);
  const name = kept < 0.05
    ? melt === 'pale' ? 'obsidian' : 'basalt'
    : kept < (melt === 'pale' ? 0.6 : 0.35)
      ? melt === 'pale' ? 'rhyolite with gas holes' : 'vesicular basalt'
      : melt === 'pale' ? 'pumice' : 'scoria';
  return { kept, density, floats: density < 1, name };
}

const W = 400;
const H = 262;

export const bubblesFigure = figure(['float'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let melt: Froth = 'pale';
  let bubbles = 0.5;
  // Until the guess is in, the stone hangs over the glass and nothing says whether it floats.
  let dropped = false;

  const paint = () => {
    const r = froth(melt, bubbles);
    const gx = 24;
    const gw = 176;
    const top = 42;
    const water = dropped ? 92 : 122; // the stone lifts the water as it goes in
    const bottom = 244;
    const R = 42;
    const cy = !dropped ? water - R - 6 : r.floats ? water + R * (2 * r.density - 1) : bottom - R - 4;
    const cx = gx + gw / 2;
    const rng = makeRng(3);
    const [glass, hole, rim] = melt === 'pale' ? ['#ddd6c6', '#9d9584', '#fbf7ec'] : ['#6b382c', '#2f1712', '#a4614c'];
    const stone: SVGElement[] = [svg('circle', { cx, cy, r: R, fill: glass, stroke: COL.ink, 'stroke-width': 1.4 }), svg('ellipse', { cx: cx - 10, cy: cy - 14, rx: 22, ry: 15, fill: '#ffffff', opacity: 0.14 })];
    // Holes covering the share of the stone that is bubble.
    const holes: [number, number, number][] = [];
    let open = 0;
    for (let k = 0; k < 2600 && open < r.kept * 0.92 * R * R; k++) {
      const q = 2 + rng() * 5 * (1 - k / 3200);
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * (R - q - 1);
      const [x, y] = [Math.cos(a) * d, Math.sin(a) * d];
      if (holes.some(([hx, hy, hr]) => Math.hypot(hx - x, hy - y) < hr + q + 0.5)) continue;
      holes.push([x, y, q]);
      open += q * q;
      stone.push(svg('circle', { cx: cx + x, cy: cy + y, r: q, fill: hole }), svg('path', { d: `M${cx + x - q * 0.7},${cy + y + q * 0.6} A${q},${q} 0 0 0 ${cx + x + q * 0.8},${cy + y + q * 0.4}`, fill: 'none', stroke: rim, 'stroke-width': 0.8, opacity: 0.7 }));
    }
    // Density on an upright scale, water's own marked across it.
    const Y = (v: number) => bottom - (v / 3) * (bottom - 76);
    const mark = r.floats ? COL.good : '#a8402c';
    redraw(g,
      ink(12, 24, 'Lava froth in water', { as: 'title' }),
      svg('path', { d: `M${gx},${water} L${gx + gw},${water} L${gx + gw},${bottom - 6} Q${gx + gw},${bottom} ${gx + gw - 6},${bottom} L${gx + 6},${bottom} Q${gx},${bottom} ${gx},${bottom - 6} Z`, fill: '#a9cddb' }),
      ...stone,
      svg('rect', { x: gx, y: water, width: gw, height: bottom - water, fill: '#5d9bb5', opacity: 0.22 }),
      svg('line', { x1: gx, x2: gx + gw, y1: water, y2: water, stroke: '#e9f6fa', 'stroke-width': 2.4 }),
      svg('path', { d: `M${gx},${top} L${gx},${bottom - 6} Q${gx},${bottom} ${gx + 6},${bottom} L${gx + gw - 6},${bottom} Q${gx + gw},${bottom} ${gx + gw},${bottom - 6} L${gx + gw},${top}`, fill: 'none', stroke: COL.ink, 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
      ink(226, 56, 'density, g/cm³'),
      svg('rect', { x: 234, y: Y(1), width: 18, height: bottom - Y(1), fill: '#a9cddb' }),
      svg('rect', { x: 234, y: Y(3), width: 18, height: bottom - Y(3), fill: 'none', stroke: COL.ink, 'stroke-width': 1.4 }),
      svg('line', { x1: 228, x2: 262, y1: Y(1), y2: Y(1), stroke: '#2f7796', 'stroke-width': 2.4 }), ink(266, Y(1) + 4 + (Math.abs(r.density - 1) < 0.32 ? (r.floats ? -15 : 17) : 0), 'water 1.00', { color: '#2f7796' }),
      ...(dropped ? [svg('path', { d: `M254,${Y(r.density)} l11,-6 v12 Z`, fill: mark }), svg('line', { x1: 232, x2: 254, y1: Y(r.density), y2: Y(r.density), stroke: mark, 'stroke-width': 3 }), ink(270, Y(r.density) + 4, `${r.density.toFixed(2)} ${r.floats ? 'floats' : 'sinks'}`, { color: mark })] : []),
      soft(296, 76, r.kept < 0.05 ? 'no bubbles' : `${Math.round(r.kept * 100)}% bubbles`, { anchor: 'start' }),
      ink(388, 24, r.name, { as: 'title', anchor: 'end' }),
    );
    if (!dropped) { f.readout.textContent = 'Half of this stone is gas. It is about to go into the water.'; return; }
    const escaped = bubbles > r.kept + 0.001;
    f.readout.textContent = (escaped ? `Runny dark lava cannot hold that much gas: bubbles rise and burst, and only about ${Math.round(r.kept * 100)}% stay. ` : '')
      + (r.floats
        ? `At ${r.density.toFixed(2)} g/cm³ the froth is lighter than water and floats: pumice.`
        : `At ${r.density.toFixed(2)} g/cm³ it is heavier than water and sinks.`);
    if (r.floats) t.done();
  };

  const meltPick = choices(['Pale, sticky melt', 'Dark, runny melt'], (i) => { melt = i === 0 ? 'pale' : 'dark'; paint(); });
  const share = slider('Share of the rock that is gas bubbles', { min: 0, max: 0.9, step: 0.05, value: bubbles, show: (v) => `${Math.round(v * 100)}%`, onInput: (v) => { bubbles = v; paint(); }, color: 'gas' });
  f.controls.append(meltPick.node, share.node);
  meltPick.pick(0);
  guessFirst(t, f, {
    ask: 'This piece of pale lava froth is half gas bubbles. Will it float?',
    options: ['It floats', 'It sinks', 'It hangs halfway down'],
    answer: 1,
    why: [
      'Half bubbles still leaves 1.2 g/cm³ of glass, heavier than water.',
      'The glass is 2.4 times as dense as water, so even half bubbles leaves the stone at 1.2 g/cm³.',
      'A solid stone either floats or sinks; it settles halfway only if its density matches water exactly.',
    ],
    sliders: [],
    hidden: [meltPick.node, share.node],
    after: () => { dropped = true; paint(); },
  });
  return f.node;
});
