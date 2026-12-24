// Lesson 11, The spoiled plate: a Penicillium colony on a dish of bacteria,
// with penicillin spreading out from it and clearing the bacteria wherever
// it is strong enough to stop them.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, pick, slider } from './kit';
import { INK, LOOK, stipple } from './look';
import { notes } from './pieces';

const W = 400;

/** The bacteria, with the penicillin strength that stops them (on the model's scale, where the colony's edge reaches 1). */
export const BACTERIA = [
  { name: 'Staphylococcus', stop: 0.02, note: 'the skin bacterium on Fleming’s plate' },
  { name: 'E. coli', stop: 3, note: 'a gut bacterium with an outer coat that keeps penicillin out' },
] as const;

/** Radius of the mould colony, in millimeters, after `days`. */
export const colony = (days: number) => 3 + 2.2 * days;

/** Penicillin at `r` mm from the center after `days`: strongest at the colony's edge, falling off outward. */
export function penicillin(r: number, days: number): number {
  const made = Math.min(1, days / 4);
  const edge = colony(days);
  return r <= edge ? made : made * Math.exp(-(r - edge) / 3);
}

/** Radius of the clear ring, or 0 if the bacterium is never stopped. */
export function zone(days: number, stop: number): number {
  const made = Math.min(1, days / 4);
  if (made < stop) return 0;
  return colony(days) + 3 * Math.log(made / stop);
}

const DISH = 40; // dish radius in mm

export const zoneFigure = figure(['clear'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 4);
  const g = svg('g');
  f.svg.append(g);
  let days = 0;
  let which = 0;
  let sawClear = false;
  let sawNone = false;
  // A fixed lawn of bacterial colonies.
  const lawn: [number, number][] = [];
  for (let i = 0; i < 700; i++) {
    const a = i * 2.39996;
    const r = DISH * 0.97 * Math.sqrt((i + 0.5) / 700);
    lawn.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  const cx = 104;
  const cy = 142;
  const k = 2.3; // px per mm
  const paint = () => {
    const b = BACTERIA[which];
    const z = Math.min(zone(days, b.stop), DISH);
    const rc = colony(days);
    const dots = lawn
      .filter(([x, y]) => Math.hypot(x, y) > Math.max(z, rc))
      .map(([x, y]) => `M${(cx + x * k).toFixed(1)},${(cy + y * k).toFixed(1)}h0`).join('');
    const poison = LOOK.deep(COL.toxin);
    const ax = axes(LOOK, { x: 240, y: 72, w: 148, h: 140, across: { from: 0, to: DISH, marks: [0, 20, 40] }, up: { from: 0, to: 1.5, marks: [] } });
    const curve = Array.from({ length: 81 }, (_, i) => [i / 2, penicillin(i / 2, days)] as const);
    const ring = z > rc;
    const held = b.stop <= 1.1;
    redraw(g,
      svg('circle', { cx: cx + 2, cy: cy + 4, r: DISH * k + 3, fill: INK.ink, opacity: 0.12 }),
      svg('circle', { cx, cy, r: DISH * k + 3, fill: '#fffaf2', stroke: '#bfa79f', 'stroke-width': 2 }),
      svg('circle', { cx, cy, r: DISH * k - 1, fill: '#f6e6cc' }),
      svg('path', { d: dots, stroke: '#a8854a', 'stroke-width': days === 0 ? 2 : 4.4, 'stroke-linecap': 'round', fill: 'none' }),
      // The mould: green and powdery, with a white growing rim.
      svg('circle', { cx, cy, r: rc * k, fill: '#5d8f78', stroke: '#fffdf6', 'stroke-width': 3 }),
      stipple([cx - rc * k, cy - rc * k, 2 * rc * k, 2 * rc * k], (x, y) => { const d = Math.hypot(x - cx, y - cy) / (rc * k); return d < 0.86 ? 0.6 * (1 - d * 0.5) : 0; }, '#23483b', { size: 1.3, gap: 3 }),
      ...(ring ? [svg('circle', { cx, cy, r: z * k, fill: 'none', stroke: INK.ink, 'stroke-width': 1.5, 'stroke-dasharray': '4 3' })] : []),
      LOOK.ink(12, 24, `Day ${days}`, { as: 'title' }), LOOK.soft(66, 24, b.name),
      LOOK.ink(cx, 256, ring && days ? 'the clear ring ends here' : days ? 'mould and bacteria side by side' : 'one spore in the middle', { anchor: 'middle' }),
      ...ax.ground,
      LOOK.ink(240, 24, 'penicillin', { color: poison }), ...notes(240, 40, ['from the middle of', 'the dish outward']),
      ax.between(curve, curve.map(([r]) => [r, 0] as const), COL.toxin, 0.14), ax.curve(curve, poison, 2.6),
      // How far the colony itself reaches.
      svg('rect', { x: 240, y: 207, width: ax.X(rc) - 240, height: 5, fill: '#5d8f78' }),
      ...(held
        ? [line(240, ax.Y(b.stop), 388, ax.Y(b.stop), INK.ink, 1.4, { 'stroke-dasharray': '4 3' }), LOOK.ink(398, ax.Y(b.stop) - 7, 'stops it', { anchor: 'end', edge: LOOK.paper[0] })]
        : [svg('path', { d: `M380,96V78 m-5,6l5,-6l5,6`, stroke: INK.ink, 'stroke-width': 1.5, fill: 'none' }), ...notes(372, 88, ['what would stop', 'it is up here'], { anchor: 'end', color: INK.ink, edge: LOOK.paper[0] })]),
      ...(ring && days ? [line(ax.X(z), 72, ax.X(z), 190, INK.ink, 1.5, { 'stroke-dasharray': '4 3' }), ax.dot(z, b.stop, INK.ink), LOOK.ink(ax.X(z) - 6, 84, 'ring ends', { anchor: 'end', edge: LOOK.paper[0] })] : []),
      LOOK.soft(388, 246, 'mm from the center', { anchor: 'end' }),
    );
    if (!open()) return;
    if (which === 0 && days >= 4 && z > rc + 2) sawClear = true;
    if (which === 1 && days >= 4) sawNone = true;
    f.readout.textContent = days === 0
      ? 'A dish spread with bacteria, and one spore of mould landed in the middle.'
      : which === 1
        ? `The mould grows and makes the same penicillin, but this is ${b.note}, and it is never stopped. The lawn grows right up to the colony.`
        : z > rc + 1
          ? `Penicillin spreads out from the mould. Wherever it is above the dashed line, ${b.note} cannot build its wall and dies, leaving a clear ring ${Math.round(z - rc)} mm wide.`
          : 'The mould is still young and has made little penicillin. The bacteria grow nearly up to it.';
    if (sawClear && sawNone) t.done();
  };
  const ds = slider('Days', 0, 7, 1, days, (v) => `${v}`, (v) => { days = v; paint(); }, 'hypha');
  const bs = pick(BACTERIA.map((b) => b.name), 0, (i) => { which = i; paint(); });
  f.controls.append(bs.node, ds.node);
  const open = guessFirst(t, f, {
    ask: 'A mould colony grows in the middle of a dish of bacteria and makes penicillin. What will the bacteria nearest the mould look like?',
    options: ['A clear ring with no bacteria', 'Thicker, feeding on the mould', 'The same as everywhere else'],
    answer: 0,
    sliders: [ds],
    buttons: bs.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});
