// Lesson 1: the downs sandbox. The reader sets the rule (yards to gain and
// downs to gain them in) and the kind of offense (runs only, as in the
// 1880s, or today's mix of runs and passes), and twelve drives start from
// the offense's own 25. Each is a bar up the field, ticked at each first
// down, ending gold in the end zone or grey where it stalled. The readout
// gives the chance of turning one set of downs into another.
//
// The two spreads of gains are rough shapes for illustration, not league
// data: runs only average about 2.6 yards a play, most between 0 and 4; the
// modern mix averages about 5.2, with a quarter of plays gaining nothing
// (incomplete passes, stuffed runs) and a long tail of big plays. Every
// fourth down is played, never punted.

import { el, svg } from 'didactics/dom';
import { figure, frame, pills, slider } from 'didactics/figure';
import { label, line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { COL } from './kit';

const W = 520;
const H = 300;
const L = 40;
const R = 506;
const TOP = 30;
const ROW = 20;
const DRIVES = 12;
const START = 25;
const fx = (yd: number) => L + (yd / 100) * (R - L);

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
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let kind: keyof typeof GAINS = 'mix';
  let need = 10;
  let downs = 4;
  let seed = 7;

  const paint = () => {
    const rnd = makeRng(seed);
    const drives = Array.from({ length: DRIVES }, () => drive(kind, need, downs, rnd));
    const parts: SVGElement[] = [
      svg('rect', { x: L, y: TOP - 6, width: R - L, height: DRIVES * ROW + 8, fill: COL.turf, rx: 3 }),
      svg('rect', { x: fx(100) - 2, y: TOP - 6, width: 14, height: DRIVES * ROW + 8, fill: COL.offense, 'fill-opacity': 0.6 }),
    ];
    for (let yd = 10; yd < 100; yd += 10) {
      parts.push(line(fx(yd), TOP - 6, fx(yd), TOP + DRIVES * ROW + 2, COL.chalk, 1, { 'stroke-opacity': 0.5 }));
      parts.push(label(fx(yd), TOP - 10, String(yd <= 50 ? yd : 100 - yd), { size: 'small', anchor: 'middle', soft: true }));
    }
    parts.push(line(fx(START), TOP - 6, fx(START), TOP + DRIVES * ROW + 2, COL.los, 2));
    drives.forEach((d, i) => {
      const yy = TOP + i * ROW + ROW / 2 - 2;
      parts.push(line(fx(START), yy, fx(d.end), yy, d.scored ? COL.ball : '#e9e4d8', 5, { 'stroke-linecap': 'round' }));
      for (const at of d.firsts) parts.push(line(fx(at), yy - 6, fx(at), yy + 6, COL.first, 2));
      if (!d.scored) parts.push(label(fx(d.end) + 6, yy + 4, 'stalled', { size: 'small', fill: '#ffffff' }));
    });
    parts.push(label(L, H - 14, 'Your own 25', { size: 'small', soft: true }), label(R, H - 14, 'End zone', { size: 'small', soft: true, anchor: 'end' }));
    redraw(g, ...parts);
    const p = convert(kind, need, downs);
    const scored = drives.filter((d) => d.scored).length;
    const firsts = drives.reduce((a, d) => a + d.firsts.length, 0) / DRIVES;
    f.readout.textContent = `${need} yards in ${downs} downs: a first down ${Math.round(p * 100)}% of the time. Of these ${DRIVES} drives, ${scored} reached the end zone, with ${firsts.toFixed(1)} first downs each on average.`;
    if (kind === 'runs' && need === 5 && downs === 3) t.done();
  };

  const offense = pills('Offense', { options: ['Runs only, as in 1882', 'Runs and passes, today'], value: 1, onInput: (i) => { kind = i === 0 ? 'runs' : 'mix'; paint(); } });
  const yards = slider('Yards to gain', { min: 3, max: 15, step: 1, value: need, show: (v) => `${v} yards`, onInput: (v) => { need = v; paint(); } });
  const tries = pills('Downs', { options: ['3', '4'], value: 1, onInput: (i) => { downs = i + 3; paint(); } });
  const again = el('button.btn.btn-ghost.btn-small', { type: 'button', onclick: () => { seed++; paint(); } }, 'Run 12 more drives');
  f.controls.append(offense.node, yards.node, tries.node, again);
  paint();
  return f.node;
});
