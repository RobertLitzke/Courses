// Branch L2, Dating a moraine by its lichens: gravestones of known date give a
// growth curve for the map lichen; the largest lichen on a moraine is read
// off it to date the moraine.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { span } from '../../../../models/diagram-art/src/type';
import { COL, figure, guessFirst, slider } from './kit';
import { INK, LOOK, stipple } from './look';
import { floor } from './pieces';

const W = 400;

/** Years before the first lichen settles on fresh rock. */
export const DELAY = 12;
/** Growth of the largest lichen's diameter, mm a year. */
export const RATE = 0.45;

/** Diameter in mm of the largest map lichen on a surface `years` old. */
export const largest = (years: number) => Math.max(0, RATE * (years - DELAY));

/** Age of a surface whose largest lichen is `mm` across. */
export const ageFrom = (mm: number) => DELAY + mm / RATE;

/** Gravestones: years since they were carved, and the largest lichen measured on each. */
export const STONES: readonly [number, number][] = [
  [25, 5], [38, 12], [52, 18], [61, 20], [75, 30], [88, 33], [96, 41], [110, 42], [124, 52], [138, 55], [152, 63], [170, 70], [190, 79],
];

export const datingFigure = figure(['dated'], (_ctx, t) => {
  const f = LOOK.frame(W, 272, 4);
  const g = svg('g');
  f.svg.append(g);
  let mm = 0;
  const now = 2025;
  const [bx, by] = [334, 126];
  const boulder = `M${bx - 56},${by + 58} C${bx - 64},${by + 10} ${bx - 44},${by - 48} ${bx + 2},${by - 50} C${bx + 46},${by - 48} ${bx + 62},${by + 8} ${bx + 54},${by + 58} Z`;
  const paint = () => {
    const ax = axes(LOOK, { x: 44, y: 38, w: 216, h: 156, across: { from: 0, to: 300, marks: [0, 100, 200, 300], name: 'years the rock has been bare' }, up: { from: 0, to: 130, marks: [0, 50, 100] } });
    const age = ageFrom(mm);
    const lo = DELAY + mm / (RATE * 1.15);
    const hi = DELAY + mm / (RATE * 0.87);
    const brown = LOOK.deep(COL.cap);
    const r = mm / 3; // so 50 mm is 33 units across
    redraw(g,
      ...ax.ground,
      LOOK.ink(12, 21, 'largest lichen, mm across'),
      ...(mm > 0 ? [
        svg('rect', { x: ax.X(lo), y: 38, width: Math.min(260, ax.X(hi)) - ax.X(lo), height: 156, fill: COL.cap, opacity: 0.2 }),
        line(44, ax.Y(mm), ax.X(age), ax.Y(mm), brown, 1.6, { 'stroke-dasharray': '4 3' }),
        line(ax.X(age), ax.Y(mm), ax.X(age), 194, brown, 1.6, { 'stroke-dasharray': '4 3' }),
      ] : []),
      ax.curve([[0, 0], [DELAY, 0], [300, largest(300)]], LOOK.deep(COL.leaf), 2.4),
      ...STONES.map(([y, d]) => ax.dot(y, d, COL.data, 4)),
      ...(mm > 0 ? [ax.dot(age, mm, brown, 5.4)] : []),
      // The moraine's boulder, and its largest lichen to scale.
      ...floor(by + 56, 14, 272, 120),
      svg('path', { d: boulder, fill: '#b3a9a2' }),
      stipple([bx - 54, by - 44, 106, 98], (x, y) => (((x - bx) / 52) ** 2 + ((y - by - 8) / 54) ** 2 < 0.9 ? 0.08 + 0.55 * Math.max(0, (x - bx) / 60 + (y - by) / 110) : 0), INK.ink, { size: 1.4, gap: 3, opacity: 0.45 }),
      ...(mm > 0 ? [
        // Map lichen: yellow-green, cracked, inside a black rim.
        svg('circle', { cx: bx, cy: by, r: Math.max(1.6, r), fill: '#cdd454', stroke: '#1f1a18', 'stroke-width': Math.min(2.6, 0.8 + mm / 30) }),
        ...(mm > 14 ? [stipple([bx - r, by - r, 2 * r, 2 * r], (x, y) => (Math.hypot(x - bx, y - by) < r * 0.88 ? 0.34 : 0), '#1f1a18', { size: 1.5, gap: 4.2, seed: 6, opacity: 0.85 })] : []),
        span(bx - r, by + 52, bx + r, by + 52, INK.ink),
      ] : []),
      LOOK.ink(bx, 21, 'on the moraine', { anchor: 'middle' }),
      LOOK.ink(bx, 60, mm > 0 ? `${mm} mm across` : 'not measured yet', { anchor: 'middle' }),
      ...(mm > 0 ? [LOOK.ink(bx, 214, 'bare since', { anchor: 'middle', color: brown }), LOOK.ink(bx, 232, `about ${Math.round(now - age)}`, { as: 'title', anchor: 'middle', color: brown })] : []),
      svg('circle', { cx: 18, cy: 260, r: 4, fill: COL.data }), LOOK.soft(28, 264, 'a gravestone of known date'),
      ...(mm > 0 ? [svg('rect', { x: 206, y: 254, width: 13, height: 11, fill: COL.cap, opacity: 0.3 }), LOOK.soft(224, 264, 'how far off the date may be')] : []),
    );
    if (!open()) return;
    f.readout.textContent = mm === 0
      ? 'Each dot is a gravestone: how long since it was carved, and the largest lichen on it. Set the size of the largest lichen on a moraine.'
      : `A ${mm} mm lichen fits rock bare for about ${Math.round(age)} years: the ice left around ${Math.round(now - age)}, give or take ${Math.round((hi - lo) / 2)} years (shaded).`;
    if (mm >= 20) t.done();
  };
  const ms = slider('Largest lichen', 0, 120, 1, mm, (v) => `${v} mm`, (v) => { mm = v; paint(); }, 'leaf');
  f.controls.append(ms.node);
  const open = guessFirst(t, f, {
    ask: 'To date a moraine, why do lichenometrists measure the largest lichen on it, not a typical one?',
    options: ['It is probably the first to have settled', 'Large lichens are easier to name', 'Small lichens are a different species'],
    answer: 0,
    sliders: [ms],
    after: () => paint(),
  });
  paint();
  return f.node;
});
