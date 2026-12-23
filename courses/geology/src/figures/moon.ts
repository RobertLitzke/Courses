// The Moon branch: counting craters against the Apollo ages (P2). The magma
// ocean (P3) and the oxygen of a Moon built from an impactor (P4) are in
// moonmaking.ts.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, player, slider } from './kit';
import { INK, LOOK } from './look';

const W = 400;

// ---- P2: counting craters ------------------------------------------------------------

/** Craters at least 1 km across per km² on a surface `gyr` billion years old (Neukum's 2001 lunar chronology). */
export const perKm2 = (gyr: number) => 5.44e-14 * (Math.exp(6.93 * gyr) - 1) + 8.38e-4 * gyr;
/** The patch of surface drawn: 50 km by 50 km. */
const AREA = 2500;
const CAP = 900;
const CRATERS = (() => {
  const rng = makeRng(42);
  return Array.from({ length: CAP }, () => ({ x: rng(), y: rng(), d: Math.min(16, 1 / Math.sqrt(Math.max(1e-3, rng()))) }));
})();
/** Samples that calibrate the curve: billion years. */
const SAMPLES = [
  { name: 'Tycho (Apollo 17)', gyr: 0.11 },
  { name: 'Copernicus (Apollo 12)', gyr: 0.8 },
  { name: 'Apollo 12', gyr: 3.15 },
  { name: 'Apollo 15', gyr: 3.3 },
  { name: 'Luna 16', gyr: 3.41 },
  { name: 'Apollo 11', gyr: 3.6 },
  { name: 'Apollo 17', gyr: 3.75 },
  { name: 'Apollo 16 highlands', gyr: 3.9 },
];
/** The mystery plain the reader dates. */
const MYSTERY = 3.8;
export const MYSTERY_COUNT = Math.round(perKm2(MYSTERY) * AREA);

// What it is for: reading an age from a crater count, and seeing that the count
// climbs slowly with age and then, before about 3.5 billion years, very steeply.
export const countFigure = figure(['date'], (ctx, t) => {
  const f = LOOK.frame(W, 238, 4);
  f.svg.setAttribute('aria-label', 'Left, a square of the Moon collecting craters as it ages. Right, a graph of craters against age: nearly level to 3 billion years, then climbing steeply. A dashed line marks the count of the mystery plain.');
  const g = svg('g');
  f.svg.append(g);
  let gyr = 1;
  let isOpen: () => boolean = () => false;
  const [PX, PY, PS] = [12, 48, 166];
  const a = axes(LOOK, { x: 226, y: 48, w: 162, h: 146,
    across: { from: 0, to: 4.5, marks: [0, 1, 2, 3, 4], name: 'billion years old' },
    up: { from: 1e-4, to: 1, log: true, marks: [[1e-4, ''], [1e-3, '0.001'], [1e-2, '0.01'], [1e-1, '0.1'], [1, '1']] } });
  const [RED, PURPLE] = [LOOK.deep(COL.heat), LOOK.deep(COL.old)];
  const paint = () => {
    const open = isOpen();
    const n = perKm2(gyr) * AREA;
    const shown = Math.min(CAP, Math.round(n));
    const parts: (SVGElement | null)[] = [svg('rect', { x: PX, y: PY, width: PS, height: PS, fill: '#a9a8a6' })];
    // Each crater a shadowed bowl with its far wall lit; the sun is at the left.
    const pits = svg('g', { 'clip-path': 'url(#count-patch)' });
    for (let i = 0; i < shown; i++) {
      const c = CRATERS[i];
      const r = Math.max(1.6, (c.d / 50) * PS * 0.5);
      const [cx, cy] = [PX + c.x * PS, PY + c.y * PS];
      pits.append(svg('circle', { cx: cx.toFixed(1), cy: cy.toFixed(1), r: r.toFixed(1), fill: '#6f6e72' }), svg('circle', { cx: (cx + r * 0.3).toFixed(1), cy: (cy + r * 0.12).toFixed(1), r: (r * 0.72).toFixed(1), fill: '#e9e6df' }));
    }
    parts.push(
      svg('clipPath', { id: 'count-patch' }, svg('rect', { x: PX, y: PY, width: PS, height: PS })), pits,
      LOOK.ink(PX, 24, Math.round(n) > CAP ? 'full (saturated)' : `${Math.round(n)} craters`, { as: 'title' }),
      LOOK.soft(PX, 40, 'over 1 km, in a 50 km square'),
      LOOK.ink(194, 24, 'craters over 1 km'), LOOK.soft(194, 40, 'on each square km'),
      ...a.ground,
      ...(open ? [
        a.curve(Array.from({ length: 91 }, (_, k) => [k / 20, perKm2(k / 20)] as const).filter(([, v]) => v >= 1e-4 && v <= 1), PURPLE),
        ...SAMPLES.map((s) => a.dot(s.gyr, perKm2(s.gyr), COL.young, 4)),
        line(a.X(0), a.Y(MYSTERY_COUNT / AREA), a.X(4.5), a.Y(MYSTERY_COUNT / AREA), INK, 1.3, { 'stroke-dasharray': '4 4' }),
        LOOK.ink(a.X(0) + 5, a.Y(MYSTERY_COUNT / AREA) - 6, `mystery plain: ${MYSTERY_COUNT}`),
        line(a.X(gyr), a.Y(1), a.X(gyr), a.Y(1e-4), RED, 1.3),
        n / AREA >= 1e-4 && n / AREA <= 1 ? a.dot(gyr, n / AREA, COL.heat, 5.5) : null,
        svg('circle', { cx: 236, cy: a.Y(2.2e-4), r: 4, fill: COL.young, stroke: '#ffffff', 'stroke-width': 1.4 }),
        LOOK.soft(245, a.Y(2.2e-4) + 4, 'dated samples', { color: INK }),
      ] : [LOOK.soft(a.X(2.25), a.Y(0.01) + 4, 'the curve, once you guess', { anchor: 'middle' })]),
    );
    redraw(g, ...parts);
    const match = Math.abs(Math.round(n) - MYSTERY_COUNT) <= 3;
    f.readout.textContent = `A surface ${gyr.toFixed(2)} billion years old collects ${Math.round(n)} craters over 1 km in this square. The mystery plain has ${MYSTERY_COUNT}. ${match ? `Matched: it is about ${gyr.toFixed(1)} billion years old.` : gyr > 3 ? 'Near 3.5 billion years the count climbs steeply: small changes in age make big changes in craters.' : 'Over the last 3 billion years craters have come at a slow, steady rate.'}`;
    if (match && t.goal === 'date') t.done();
  };
  const sa = slider('Age of the surface', 0, 4.4, 0.01, gyr, (v) => `${v.toFixed(2)} billion years`, (v) => { gyr = v; paint(); }, 'old');
  f.controls.append(player(sa, ctx).node, sa.node);
  paint();
  isOpen = guessFirst(t, f, {
    ask: 'An old plain in the highlands, not yet saturated, has about ten times as many craters as a mare plain that Apollo 11 dated to 3.6 billion years. How old is the older plain? Guess first.',
    options: ['Ten times older than the mare', 'Twice as old', 'Only a few hundred million years older'],
    answer: 2, reveal: 'done',
    sliders: [sa],
    after: (guess) => {
      paint();
      f.readout.textContent = `You guessed ${['ten times older', 'twice as old', 'a few hundred million years older'][guess]}. Move the age and watch the count, then date the mystery plain, which has ${MYSTERY_COUNT} craters.`;
    },
  });
  return f.node;
});
