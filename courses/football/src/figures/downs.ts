// Lesson 1: the downs sandbox. The reader sets the rule (yards to gain and
// downs to gain them in) and the kind of offense (runs only, as in the
// 1880s, or today's mix of runs and passes), and twelve drives start from
// the offense's own 25. Each is a bar up the field, ticked at each first
// down, ending gold in the end zone or at a cross where it stalled. Over the
// field stand the two numbers the rule decides: the chance of turning one
// set of downs into another, and how many of the twelve drives scored.
//
// The two spreads of gains are rough shapes for illustration, not league
// data: runs only average about 2.6 yards a play, most between 0 and 4; the
// modern mix averages about 5.2, with a quarter of plays gaining nothing
// (incomplete passes, stuffed runs) and a long tail of big plays. Every
// fourth down is played, never punted.

import { el, svg } from 'didactics/dom';
import { figure, frame, pills, slider } from 'didactics/figure';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { DUSK, glide, sheet } from '../../../../models/diagram-art/src/sheet';
import { words } from '../../../../models/diagram-art/src/type';
import { COL } from './kit';

const W = 400;
const H = 268;
const L = 12;
const R = 350;
const TOP = 82;
const ROW = 13.6;
const DRIVES = 12;
const START = 25;
/** The drawing starts at the offense's own 20: nothing much happens behind it. */
const BACK = 18;
const fx = (yd: number) => L + ((Math.max(BACK, yd) - BACK) / (100 - BACK)) * (R - L);

/** Yards gained on one play, and how often, for each kind of offense. */
export const GAINS: Record<'runs' | 'mix', [number, number][]> = {
  runs: [[-2, 5], [-1, 6], [0, 10], [1, 14], [2, 18], [3, 17], [4, 12], [5, 8], [6, 4], [7, 2], [8, 1.5], [10, 1.2], [15, 0.8], [25, 0.5]],
  mix: [[-5, 3], [-2, 3], [0, 24], [1, 5], [2, 7], [3, 8], [4, 8], [5, 7], [6, 6], [7, 5], [8, 5], [10, 5], [12, 4], [15, 4], [20, 3.5], [30, 1.5], [45, 1]],
};

const norm = (d: [number, number][]) => {
  const s = d.reduce((a, [, w]) => a + w, 0);
  return d.map(([g, w]) => [g, w / s] as [number, number]);
};

/** The chance of gaining `need` yards within `downs` plays. */
export function convert(kind: keyof typeof GAINS, need: number, downs: number): number {
  const d = norm(GAINS[kind]);
  const memo = new Map<string, number>();
  const p = (left: number, n: number): number => {
    const k = `${left},${n}`;
    const hit = memo.get(k);
    if (hit !== undefined) return hit;
    let s = 0;
    for (const [g, w] of d) s += w * (g >= left ? 1 : n > 1 ? p(left - g, n - 1) : 0);
    memo.set(k, s);
    return s;
  };
  return p(need, downs);
}

interface Drive { end: number; firsts: number[]; scored: boolean }

function drive(kind: keyof typeof GAINS, need: number, downs: number, rnd: () => number): Drive {
  const d = norm(GAINS[kind]);
  const gain = () => {
    let r = rnd();
    for (const [g, w] of d) if ((r -= w) <= 0) return g;
    return d[d.length - 1][0];
  };
  let at = START;
  const firsts: number[] = [];
  for (let series = 0; series < 60; series++) {
    const target = at + need;
    let n = 0;
    while (n < downs && at < target) {
      at = Math.max(1, at + gain());
      n++;
      if (at >= 100) return { end: 100, firsts, scored: true };
    }
    if (at < target) return { end: at, firsts, scored: false };
    firsts.push(at);
  }
  return { end: at, firsts, scored: false };
}

export const downsFigure = figure(['rules'], (_ctx, t) => {
  const art = sheet(W, H, ...DUSK);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);
  let kind: keyof typeof GAINS = 'mix';
  let need = 10;
  let downs = 4;
  let seed = 7;
  let shown = 1;
  let drives: Drive[] = [];

  const draw = () => {
    const [y0, y1] = [TOP - 5, TOP + DRIVES * ROW + 3];
    const p = convert(kind, need, downs);
    const scored = drives.filter((d) => d.scored).length;
    const chalk = (yd: number, color: string, width: number, opacity = 1) => svg('line', { x1: fx(yd), x2: fx(yd), y1: y0, y2: y1, stroke: color, 'stroke-width': width, opacity });
    const parts: SVGElement[] = [
      words(L, 38, `${Math.round(p * 100)}%`, { as: 'figure', edge: 'none', color: COL.first }),
      words(L, 57, 'chance of a first down', { edge: 'none' }),
      words(W - 12, 38, `${scored} of ${DRIVES}`, { as: 'figure', anchor: 'end', edge: 'none', color: COL.ball }),
      words(W - 12, 57, 'drives score', { anchor: 'end', edge: 'none' }),
      svg('rect', { x: L, y: y0, width: R - L, height: y1 - y0, fill: '#4c7350', rx: 3 }),
      svg('rect', { x: R, y: y0, width: W - 12 - R, height: y1 - y0, fill: '#2d4a86', rx: 3 }),
    ];
    for (let yd = 30; yd < 100; yd += 10) parts.push(chalk(yd, COL.chalk, 1, 0.35), words(fx(yd), y1 + 15, String(yd <= 50 ? yd : 100 - yd), { as: 'note', anchor: 'middle', edge: 'none', color: '#cdbfd6' }));
    parts.push(chalk(START, COL.los, 2.2), words(L, y1 + 15, 'start', { as: 'note', edge: 'none', color: '#a9cdff' }), words(W - 12, y1 + 15, 'end zone', { as: 'note', anchor: 'end', edge: 'none' }));
    drives.forEach((d, i) => {
      const y = TOP + i * ROW + ROW / 2 - 1;
      // The drives run together, each at the same pace, until it stalls or scores.
      const now = Math.min(d.end, BACK + (112 - BACK) * shown);
      const end = d.scored && now >= 100 ? R + 22 : fx(now);
      parts.push(svg('line', { x1: fx(START), y1: y, x2: end, y2: y, stroke: d.scored ? COL.ball : '#efe6d8', 'stroke-width': 5.5, 'stroke-linecap': 'round' }));
      for (const at of d.firsts) if (at <= now) parts.push(svg('line', { x1: fx(at), x2: fx(at), y1: y - 5.5, y2: y + 5.5, stroke: '#1f2433', 'stroke-width': 4 }), svg('line', { x1: fx(at), x2: fx(at), y1: y - 5.5, y2: y + 5.5, stroke: COL.first, 'stroke-width': 2 }));
      if (!d.scored && now >= d.end) parts.push(svg('path', { d: `M${end + 5},${y - 3.5} l7,7 m0,-7 l-7,7`, stroke: '#ffb3a6', 'stroke-width': 2, 'stroke-linecap': 'round' }));
    });
    redraw(g, ...parts);
  };
  const run = glide((k) => { shown = k; draw(); }, 0.9);

  const paint = (go = true) => {
    const rnd = makeRng(seed);
    drives = Array.from({ length: DRIVES }, () => drive(kind, need, downs, rnd));
    if (go) run();
    else draw();
    const p = convert(kind, need, downs);
    const firsts = drives.reduce((a, d) => a + d.firsts.length, 0) / DRIVES;
    f.readout.textContent = `${need} yards in ${downs} downs gave these drives ${firsts.toFixed(1)} first downs each. ${p > 0.85 ? 'Nearly every set of downs succeeds, so a team can keep the ball for as long as it likes.' : p > 0.6 ? 'Most sets of downs succeed, but a scoring drive needs a long run of them without one failure.' : 'Most drives end within a set of downs or two, and the ball keeps changing hands.'}`;
    if (kind === 'runs' && need === 5 && downs === 3) t.done();
  };

  const offense = pills('Offense', { options: ['1882: runs only', 'Today: runs and passes'], value: 1, onInput: (i) => { kind = i === 0 ? 'runs' : 'mix'; paint(); } });
  const yards = slider('Yards to gain', { min: 3, max: 15, step: 1, value: need, show: (v) => `${v} yards`, onInput: (v) => { need = v; paint(); } });
  const tries = pills('Downs', { options: ['3', '4'], value: 1, onInput: (i) => { downs = i + 3; paint(); } });
  const again = el('button.btn.btn-ghost.btn-small', { type: 'button', onclick: () => { seed++; paint(); } }, 'Run 12 more drives');
  f.controls.append(offense.node, yards.node, tries.node, again);
  paint(false);
  return f.node;
});
