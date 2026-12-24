// Branch K3, the sorites. A heap of sand loses grains, and three theories of
// vague words say what becomes of "this is a heap" as it shrinks: degrees of
// truth (a smooth slope), supervaluationism (true, borderline, false) and
// epistemicism (a sharp line at a place nobody can know). The reader first
// guesses where the heap stops being one, then moves the count and switches
// theory. Goal 'borderline': all three theories seen with the count in the
// borderline zone.
//
// Purpose: work out what each theory has to say about the step nobody can
// find. Every grain is drawn, so a grain less shows no difference; then the
// middle of the chart is what tells the theories apart. Degrees climb through
// it, supervaluation leaves every place for the line open, and epistemicism
// says there is one line there and covers it, since nobody can know where.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, choices, figure, guessFirst, slider, tint } from './kit';
import { CLAY, GLAZE, LOOK } from './look';

export const COUNTS = [1, 2, 3, 5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 500, 1000, 2000, 5000, 10000];
/** The borderline zone used for the drawing: clear cases below and above. */
export const LOW = 20;
export const HIGH = 200;
/** Degrees of truth, rising smoothly over the borderline zone (on a log scale). */
export function degree(n: number): number {
  const mid = Math.log10(Math.sqrt(LOW * HIGH));
  return 1 / (1 + Math.exp(-5 * (Math.log10(n) - mid)));
}

type Theory = 'fuzzy' | 'superval' | 'epistemic';
const THEORIES: Theory[] = ['fuzzy', 'superval', 'epistemic'];
const NAMES: Record<Theory, string> = { fuzzy: 'Degrees of truth', superval: 'Supervaluation', epistemic: 'Epistemicism' };

const W = 400;
const H = 300;
/** The foot of the heap, and how far apart its grains are at first. */
const FOOT = 116;
const GRAIN = 1.3;
/** From this many grains down the heap is drawn close up, five times the size. */
const CLOSE = 300;
/** Each row is this much shorter than the one under it, which gives sand's slope of about 34 degrees. */
const STEP = 2.6;

/** The rows of a heap of `count` grains, one grain deep, from the ground up. */
export function rowsOf(count: number): number[] {
  const wide = (b: number) => { const r: number[] = []; for (let k = 0; b - Math.floor(STEP * k) > 0; k++) r.push(b - Math.floor(STEP * k)); return r; };
  const sum = (r: number[]) => r.reduce((x, y) => x + y, 0);
  let b = 1;
  while (sum(wide(b)) < count) b++;
  const rows = wide(b);
  for (let over = sum(rows) - count; over > 0;) {
    const cut = Math.min(over, rows[rows.length - 1]);
    rows[rows.length - 1] -= cut;
    over -= cut;
    if (!rows[rows.length - 1]) rows.pop();
  }
  return rows;
}

/** Every grain, as one line of round dots a row. */
function sand(count: number, cx: number, foot: number, pitch: number): SVGElement {
  const d = rowsOf(count).map((k, row) => `M${(cx - ((k - 1) / 2) * pitch).toFixed(2)},${(foot - pitch / 2 - row * pitch * 0.866).toFixed(2)}h${((k - 1) * pitch + 0.01).toFixed(2)}`).join('');
  return svg('path', { d, fill: 'none', stroke: CLAY.bright, 'stroke-width': (pitch * 0.92).toFixed(2), 'stroke-linecap': 'round', 'stroke-dasharray': `0 ${pitch}` });
}

export const heapFigure = figure(['borderline'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 5);
  const a = axes(LOOK, { x: 46, y: 176, w: 326, h: 76,
    across: { from: 1, to: 10000, log: true, marks: [1, 10, 100, 1000, 10000], name: 'grains, ten times more at each mark' },
    up: { from: 0, to: 1, marks: [[0, 'false'], [1, 'true']], name: '“This is a heap” is …' } });
  const pile = svg('g');
  const chart = svg('g');
  f.svg.append(svg('rect', { x: 0, y: 0, width: W, height: 148, fill: GLAZE }), svg('line', { x1: 20, x2: W - 20, y1: FOOT + 1, y2: FOOT + 1, stroke: CLAY.dim, 'stroke-width': 1.6 }), pile, ...a.ground, chart);
  let n = 10000;
  let theory: Theory | null = null;
  const seen = new Set<Theory>();
  const written = (v: number) => v.toLocaleString('en-US');

  const grains = (count: number): SVGElement[] => {
    const name = `${written(count)} ${count === 1 ? 'grain' : 'grains'}`;
    if (count > CLOSE) return [sand(count, W / 2, FOOT, GRAIN), LOOK.cream(W / 2, 137, count === 10000 ? `${name}, every one drawn` : name, { anchor: 'middle' })];
    return [sand(count, 152, FOOT, GRAIN * 5), LOOK.cream(152, 137, `${name}, five times the size`, { anchor: 'middle' }),
      sand(count, 334, FOOT, GRAIN), LOOK.pale(334, 137, 'at the first scale', { anchor: 'middle' })];
  };

  const [left, right, top, floor] = [a.X(LOW), a.X(HIGH), a.Y(1), a.Y(0)];
  const centre = (left + right) / 2;
  /** Clear cases on both sides, which every theory agrees on but the first. */
  const clear = (col: string) => [a.curve([[1, 0], [LOW, 0]], col), a.curve([[HIGH, 1], [10000, 1]], col)];
  const spot = (y: number, sure: boolean) => svg('circle', { cx: a.X(n), cy: y, r: 6, fill: sure ? COL.you : LOOK.paper[0], stroke: sure ? LOOK.color.ink : LOOK.deep(COL.you), 'stroke-width': sure ? 1.2 : 2.2 });

  const paint = () => {
    redraw(pile, ...grains(n));
    const parts: SVGElement[] = [];
    const at = svg('path', { d: `M${a.X(n)},${top - 3} V${floor}`, stroke: LOOK.deep(COL.you), 'stroke-width': 1.3, 'stroke-dasharray': '4 3' });
    if (!theory) parts.push(at);
    else {
      const col = LOOK.deep(COL[theory]);
      const inside = n >= LOW && n <= HIGH;
      if (theory === 'fuzzy') {
        const pts: [number, number][] = [];
        for (let e = 0; e <= 4.0001; e += 0.05) pts.push([10 ** e, degree(10 ** e)]);
        parts.push(svg('rect', { x: left, y: top, width: right - left, height: floor - top, fill: tint(COL[theory], 0.12) }), at, a.curve(pts, col), spot(a.Y(degree(n)), true));
      } else if (theory === 'superval') {
        // Every place the line could be drawn, and none of them the right one.
        const cuts = [1, 2, 3, 4, 5, 6].map((k) => left + ((right - left) * k) / 7);
        parts.push(svg('rect', { x: left, y: top, width: right - left, height: floor - top, fill: tint(COL[theory], 0.16) }),
          svg('path', { d: cuts.map((x) => `M${x.toFixed(1)},${floor}V${top}`).join(''), stroke: col, 'stroke-width': 1.1 }),
          ...clear(col), at, LOOK.ink(centre, top + 16, 'borderline', { anchor: 'middle', color: col, edge: LOOK.paper[0] }),
          spot(inside ? (top + floor) / 2 + 8 : a.Y(n < LOW ? 0 : 1), !inside));
      } else {
        // One line, in a place nobody can know, so the chart covers the place. The reader's
        // count is only a tick at its foot there, or it would pass for the sharp line.
        parts.push(...clear(col), svg('rect', { x: left, y: top, width: right - left, height: floor - top, fill: GLAZE }),
          svg('path', { d: `M${a.X(n)},${inside ? floor - 11 : top - 3} V${floor}`, stroke: inside ? COL.you : LOOK.deep(COL.you), 'stroke-width': inside ? 3 : 1.6, 'stroke-dasharray': inside ? 'none' : '4 3' }),
          ...['one sharp', 'line is in', 'here'].map((w, i) => LOOK.cream(centre, top + 24 + i * 16, w, { anchor: 'middle', color: LOOK.lit(COL[theory!]), edge: GLAZE })),
          ...(inside ? [] : [spot(a.Y(n < LOW ? 0 : 1), true)]));
      }
    }
    redraw(chart, ...parts);
    const mid = n >= LOW && n <= HIGH;
    const s = `"${written(n)} ${n === 1 ? 'grain is' : 'grains are'} a heap"`;
    f.readout.textContent = !theory ? 'Now choose a theory of vague words to see what it says as the heap shrinks.'
      : theory === 'fuzzy' ? `Degrees of truth: ${s} is true to degree ${degree(n).toFixed(2)}. Each grain lowers it a tiny amount, so no single grain makes the difference, and the paradox's second premise is almost true, not true.`
      : theory === 'superval' ? (mid ? `Supervaluation: ${s} is borderline, neither true nor false. But "there is a last heap" is true, since it holds on every sharp way of drawing the line.` : `Supervaluation: ${s} is ${n > HIGH ? 'true' : 'false'}, a clear case on any way of drawing the line.`)
      : mid ? `Epistemicism: ${s} is either true or false, and one grain does make the difference somewhere near here. Nobody can know where, because our use of the word does not reveal it.` : `Epistemicism: ${s} is ${n > HIGH ? 'true' : 'false'}, and we know it.`;
    if (theory && mid) seen.add(theory);
    if (THEORIES.every((th) => seen.has(th))) t.done();
  };

  const count = slider('Grains of sand', { steps: COUNTS, value: n, show: (v) => written(v), onInput: (v) => { n = v; paint(); }, color: 'you' });
  const pick = choices(THEORIES.map((th) => NAMES[th]), (i) => { theory = THEORIES[i]; paint(); });
  f.controls.append(count.node, pick.node);
  guessFirst(t, f, {
    ask: 'You have a heap of 10,000 grains of sand and take away one grain at a time. At what point does it stop being a heap?',
    options: ['Around 1,000 grains', 'Around 100 grains', 'Around 10 grains', 'There is no exact point'],
    sliders: [count],
    hidden: [pick.node],
    after: () => {
      // The answer below the controls from here on, so the slider stays where it is.
      f.readout.style.order = '3';
      f.readout.style.fontWeight = '400';
      f.readout.style.marginTop = '12px';
      paint();
    },
  });
  redraw(pile, ...grains(n));
  return f.node;
});
