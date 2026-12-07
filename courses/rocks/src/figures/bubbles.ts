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
import { label, redraw } from 'didactics/draw';
import { COL, choices, figure, frame, guessFirst, slider } from './kit';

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
const H = 240;

export const bubblesFigure = figure(['float'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let melt: Froth = 'pale';
  let bubbles = 0.5;

  const paint = () => {
    const r = froth(melt, bubbles);
    const gx = 60;
    const gw = 180;
    const top = 40;
    const water = 80;
    const bottom = 220;
    const R = 34;
    const cy = r.floats ? water + R * (2 * r.density - 1) : bottom - R - 2;
    const cx = gx + gw / 2;
    const rng = makeRng(3);
    const stone: SVGElement[] = [svg('circle', { cx, cy, r: R, fill: melt === 'pale' ? '#ddd8cc' : '#5a2f26', stroke: COL.ink })];
    // Holes in proportion to the bubbles kept.
    const n = Math.round(r.kept * 60);
    for (let k = 0; k < n; k++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * (R - 5);
      stone.push(svg('circle', { cx: cx + Math.cos(a) * d, cy: cy + Math.sin(a) * d, r: 2 + rng() * 3, fill: melt === 'pale' ? '#a8a296' : '#2a1612' }));
    }
    redraw(g,
      svg('rect', { x: gx, y: water, width: gw, height: bottom - water, fill: COL.water, opacity: 0.35 }),
      svg('path', { d: `M${gx},${top} L${gx},${bottom} L${gx + gw},${bottom} L${gx + gw},${top}`, fill: 'none', stroke: COL.ink, 'stroke-width': 2 }),
      ...stone,
      label(16, 18, 'Lava froth dropped in water', { bold: true }),
      label(262, 70, 'bubbles kept', { size: 'small', soft: true }),
      label(262, 86, `${Math.round(r.kept * 100)}%`, { size: 'small', bold: true }),
      label(262, 116, 'density', { size: 'small', soft: true }),
      label(262, 132, `${r.density.toFixed(2)} g/cm³`, { size: 'small', bold: true, fill: r.floats ? COL.good : COL.ink }),
      label(262, 148, 'water: 1.00', { size: 'small', soft: true }),
      label(262, 178, r.name, { size: 'small', bold: true }),
    );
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
    after: () => paint(),
  });
  return f.node;
});
