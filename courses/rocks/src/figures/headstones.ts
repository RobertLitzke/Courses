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
import { redraw } from 'didactics/draw';
import { COL, choices, figure, guessFirst, slider } from './kit';
import { frame, ink, mix, soft, words } from './art';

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
const H = 292;

export const headstonesFigure = figure(['smoke'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let years = 0;
  let smoky = true;

  const paint = () => {
    const air = smoky ? '#b9ab9b' : '#cfe3ea';
    const parts: SVGElement[] = [
      svg('rect', { x: 0, y: 36, width: W, height: 158, fill: air }),
      ...(smoky ? [svg('path', { d: 'M0,60 q50,-18 100,0 t100,0 t100,0 t100,0 V36 H0 Z', fill: '#8c7f72', opacity: 0.6 })] : []),
      svg('path', { d: `M0,178 q100,-10 200,0 t200,0 V206 H0 Z`, fill: smoky ? '#7d8463' : '#86a864' }),
      ink(12, 24, `${years} years in ${smoky ? 'coal smoke' : 'clean country air'}`, { as: 'title' }),
      ink(12, 224, 'worn off, against'), ink(12, 239, 'letters 3 mm deep'),
    ];
    STONES.forEach((s, i) => {
      const x = 14 + i * 96;
      const L = legible(s, years, smoky);
      const worn = (RATE[s][smoky ? 1 : 0] * years) / 100;
      const top = 46;
      const shape = `M${x},190 L${x},${top + 30} Q${x + 42},${top - 10} ${x + 84},${top + 30} L${x + 84},190 Z`;
      parts.push(svg('path', { d: shape, transform: 'translate(4 2)', fill: mix(FILL[s], '#1d1a18', 0.5) }), svg('path', { d: shape, fill: FILL[s] }));
      // Weathering: soot under the marble's shoulders, scales off the sandstone.
      const loss = 1 - L;
      if (s === 'marble' && smoky && loss > 0.05) parts.push(svg('path', { d: `M${x},${top + 32} Q${x + 42},${top - 8} ${x + 84},${top + 32} L${x + 84},${top + 60} Q${x + 60},${top + 36} ${x + 42},${top + 44} Q${x + 22},${top + 34} ${x},${top + 62} Z`, fill: '#3a3632', opacity: Math.min(0.5, loss) }));
      if (s === 'sandstone' && loss > 0.2) for (const [fx, fy, k] of [[8, 74, 1], [44, 108, 1.3], [50, 58, 0.8]]) parts.push(svg('path', { d: `M${x + fx},${top + fy} l${18 * k},${-6 * k} l${13 * k},${9 * k} l${-9 * k},${15 * k} l${-20 * k},${-4 * k} Z`, fill: '#a87f50', opacity: Math.min(1, loss * 1.5) }));
      ['IN', 'MEMORY', 'OF', 'ANNE', '1850'].forEach((w, k) => parts.push(svg('g', { opacity: Math.max(0.02, L ** 1.5).toFixed(2) }, words(x + 42, top + 52 + k * 20, w, { edge: 'none', anchor: 'middle', color: INK[s] }))));
      // How far the face has worn back, against the depth of its letters.
      const [bx, bw] = [x, 84];
      const full = Math.min(1, worn / DEPTH);
      parts.push(svg('rect', { x: bx, y: 250, width: bw, height: 9, rx: 2, fill: '#fffaf0', stroke: COL.ink, 'stroke-width': 1 }), svg('rect', { x: bx, y: 250, width: bw * full, height: 9, rx: 2, fill: full >= 1 ? '#a8402c' : COL.you }),
        ink(bx, 274, s), soft(bx + bw, 288, worn >= DEPTH ? `${worn.toFixed(0)} mm: gone` : `${worn.toFixed(worn < 1 ? 2 : 1)} mm`, { anchor: 'end', color: worn >= DEPTH ? '#a8402c' : COL.soft }));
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
