// Lesson 21: four headstones weathering side by side. The reader sets the
// years since they were carved and the air (clean country or coal-smoke
// city). Each stone loses its surface at its own rate; an inscription cut
// 3 mm deep fades as the surface retreats towards the bottom of the letters.
//
// Rule-of-thumb rates in millimetres per century, not measurements of any
// one stone: marble 0.8 in clean air and 6 in smoky air (acid rain turns its
// calcite to gypsum, which washes away); sandstone flakes off in sheets in
// smoky air, about 4 per century, and wears 0.4 in clean air; granite and
// slate about 0.1.

import { svg } from 'didactics/dom';
import { label, redraw } from 'didactics/draw';
import { COL, choices, figure, frame, guessFirst, slider } from './kit';

export type Stone = 'marble' | 'sandstone' | 'granite' | 'slate';
export const STONES: Stone[] = ['marble', 'sandstone', 'granite', 'slate'];
const RATE: Record<Stone, [number, number]> = { marble: [0.8, 6], sandstone: [0.4, 4], granite: [0.1, 0.15], slate: [0.1, 0.15] };
const DEPTH = 3;

/** How readable (0 to 1) a stone's inscription is after `years` in clean or smoky air. */
export function legible(stone: Stone, years: number, smoky: boolean): number {
  const lost = (RATE[stone][smoky ? 1 : 0] * years) / 100;
  return Math.max(0, 1 - lost / DEPTH);
}

const FILL: Record<Stone, string> = { marble: '#ece9e2', sandstone: '#c9a57a', granite: '#8a8680', slate: '#3e4248' };
const INK: Record<Stone, string> = { marble: '#6e6a62', sandstone: '#6a4a2a', granite: '#2a2826', slate: '#c8ccd2' };

const W = 400;
const H = 230;

export const headstonesFigure = figure(['smoke'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let years = 0;
  let smoky = true;

  const paint = () => {
    const parts: SVGElement[] = [label(16, 18, `${years} years after carving, in ${smoky ? 'a coal-smoke city' : 'clean country air'}`, { bold: true })];
    parts.push(svg('rect', { x: 0, y: 196, width: W, height: 34, fill: '#7d9a62', opacity: 0.5 }));
    STONES.forEach((s, i) => {
      const x = 22 + i * 96;
      const L = legible(s, years, smoky);
      const top = 58;
      parts.push(svg('path', { d: `M${x},200 L${x},${top + 30} Q${x + 38},${top - 8} ${x + 76},${top + 30} L${x + 76},200 Z`, fill: FILL[s], stroke: COL.ink, 'stroke-width': 1.2 }));
      // Weathering: a rough, blackened or flaking surface as the stone loses ground.
      const loss = 1 - L;
      if (s === 'marble' && smoky && loss > 0.05) parts.push(svg('path', { d: `M${x + 4},${top + 34} Q${x + 38},${top} ${x + 72},${top + 34} L${x + 72},${top + 50} L${x + 4},${top + 50} Z`, fill: '#3a3632', opacity: Math.min(0.6, loss) }));
      if (s === 'sandstone' && loss > 0.2) parts.push(svg('path', { d: `M${x + 8},${top + 70} l20,-6 l14,10 l-10,16 l-22,-4 Z`, fill: '#b08a5e', opacity: Math.min(1, loss * 1.5) }));
      ['IN', 'MEMORY', 'OF', 'ANNE', '1850'].forEach((w, k) => {
        parts.push(label(x + 38, top + 46 + k * 18, w, { size: 'small', bold: true, anchor: 'middle', fill: INK[s] }));
        (parts[parts.length - 1] as SVGElement).setAttribute('opacity', String(Math.max(0.02, L ** 1.5)));
      });
      parts.push(label(x + 38, 218, s, { size: 'small', anchor: 'middle' }));
    });
    redraw(g, ...parts);
    const m = legible('marble', years, smoky);
    f.readout.textContent = years === 0
      ? 'Freshly carved: every inscription is sharp.'
      : m === 0
        ? "The marble's letters are gone: its surface has retreated past the bottom of the lettering. Granite and slate are still sharp."
        : smoky
          ? 'Acid from coal smoke turns the marble\'s calcite to gypsum, which washes away, and makes the sandstone flake; granite and slate barely change.'
          : 'In clean air the marble softens slowly, as rain dissolves its calcite; granite and slate barely change.';
    if (smoky && years >= 150) t.done();
  };

  const air = choices(['Coal-smoke city', 'Clean country air'], (i) => { smoky = i === 0; paint(); });
  const time = slider('Years since carving', { min: 0, max: 300, step: 10, value: years, show: (v) => `${v} years`, onInput: (v) => { years = v; paint(); }, color: 'acid' });
  f.controls.append(air.node, time.node);
  air.pick(0);
  guessFirst(t, f, {
    ask: 'After 150 years of coal smoke, which of these headstones will be hardest to read?',
    options: ['Marble', 'Granite', 'Slate'],
    answer: 0,
    why: [
      'Marble is calcite, which acid dissolves, and smoky rain is acid.',
      'Granite\'s quartz and feldspar hardly react with acid rain, so it stays sharp for centuries.',
      'Slate is made of tough silicate flakes that acid barely touches.',
    ],
    sliders: [],
    hidden: [air.node, time.node],
    after: () => { time.set(150); years = 150; paint(); },
  });
  return f.node;
});
