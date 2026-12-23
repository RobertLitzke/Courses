// Lesson 3, Trees the ice ran over: what three kinds of wood in a forefield
// say about a date (still), and a glacier valley over the centuries, with
// trees killed by each advance and forest returning after each retreat.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { COL, figure, frame as plainFrame, player, slider } from './kit';
import { INK, LOOK } from './look';
import { groundY, H, paintValley, placeX, W } from './valley-art';


// ---- Three kinds of wood (still) ----------------------------------------------------------------------

export const boundsStill = () => {
  const s = LOOK.still(W, 330);
  const X = (yr: number) => 138 + ((yr - 1580) / 60) * 238;
  const [wood, blue] = ['#b98f5c', LOOK.deep(COL.truth)];
  const cutEnd = (x: number, y: number, rx: number, ry: number) => [svg('ellipse', { cx: x, cy: y, rx, ry, fill: '#e6cf9e', stroke: INK, 'stroke-width': 1.3 }), ...[0.66, 0.34].map((k) => svg('ellipse', { cx: x, cy: y, rx: rx * k, ry: ry * k, fill: 'none', stroke: COL.late, 'stroke-width': 1 }))];
  const stump = [
    svg('path', { d: 'M46,86q2,18 -4,26q-12,4 -20,14q18,-4 28,-6q6,8 8,16q4,-9 8,-16q14,2 30,8q-10,-12 -24,-16q-5,-8 -2,-26Z', fill: COL.bark, stroke: INK, 'stroke-width': 1.3 }),
    ...cutEnd(58, 86, 12.5, 5)];
  const log = [svg('path', { d: 'M22,178h70a7,14 0 0 1 0,28h-70Z', fill: COL.bark, stroke: INK, 'stroke-width': 1.3 }), svg('path', { d: 'M30,186h44M40,197h48M66,190h22', stroke: '#8d715a', 'stroke-width': 1.4 }), ...cutEnd(22, 192, 7, 14)];
  const worn = [svg('path', { d: 'M22,268l12,-4l14,3l12,-4l14,4l18,1q6,9 0,20l-14,2l-13,-3l-14,3l-12,-3l-17,1Z', fill: wood, stroke: INK, 'stroke-width': 1.3 }), svg('path', { d: 'M32,272l40,1M38,282l46,-1', stroke: '#8d6a3c', 'stroke-width': 1.2 }), ...cutEnd(22, 278, 6, 10)];
  const row = (y: number, title: string, sub: string, ring: number, say: string, exact: boolean) => [
    LOOK.ink(14, y - 40, title, { as: 'title' }), LOOK.soft(X(1580), y - 22, sub),
    svg('path', { d: `M${X(1580)},${y}H${X(1640)}`, stroke: INK, 'stroke-width': 1.2, opacity: 0.6 }),
    ...(exact ? [svg('rect', { x: X(ring) + 2, y: y - 10, width: 8, height: 20, fill: blue })]
      : [svg('rect', { x: X(ring), y: y - 7, width: X(1640) - X(ring) - 8, height: 14, fill: COL.truth, opacity: 0.28 }), svg('path', { d: `M${X(ring)},${y}H${X(1640) - 6}m-9,-6l10,6l-10,6`, fill: 'none', stroke: blue, 'stroke-width': 2.4 })]),
    svg('circle', { cx: X(ring), cy: y, r: 5, fill: INK, stroke: '#fff', 'stroke-width': 1.4 }), LOOK.soft(X(ring) - 9, y - 6, String(ring), { anchor: 'end', as: 'name', color: INK }),
    LOOK.ink(X(1580), y + 23, say, { color: blue })];
  s.svg.append(
    ...stump, ...row(104, 'Stump rooted where it grew', 'bark still on', 1600, 'ice came the next winter or spring', true),
    ...log, ...row(194, 'Log carried in a moraine', 'bark still on', 1612, 'ice came in 1612 or later', false),
    ...worn, ...row(280, 'Log with its outer rings worn off', 'ground by the ice', 1590, 'the tree died in 1590 or later', false),
    LOOK.ink(14, 22, 'Black dot: the last ring.'), LOOK.ink(160, 22, 'Blue: when it could have been.', { color: blue }),
    ...[1580, 1600, 1620, 1640].map((yr) => LOOK.soft(X(yr) - (yr === 1640 ? 4 : 0), 324, String(yr), { anchor: 'middle' })));
  return { node: s.node };
};

// ---- A glacier valley over the centuries --------------------------------------------------------------

export const START = 1250;
export const END = 2020;

/** The tongue's front, in km down the valley from today's front, shaped on the Great Aletsch: maxima after 1369, about 1678 and in 1856. */
const FRONT: readonly [number, number][] = [
  [1250, 1.2], [1300, 1.5], [1369, 3.2], [1420, 2.4], [1500, 1.7], [1580, 1.6], [1600, 2.3],
  [1678, 3.25], [1720, 2.8], [1780, 2.9], [1820, 3.1], [1856, 3.4], [1900, 2.8], [1950, 1.6], [2020, 0],
];

export function front(year: number): number {
  if (year <= FRONT[0][0]) return FRONT[0][1];
  for (let i = 1; i < FRONT.length; i++) {
    const [y1, f1] = FRONT[i];
    if (year <= y1) {
      const [y0, f0] = FRONT[i - 1];
      return f0 + ((year - y0) / (y1 - y0)) * (f1 - f0);
    }
  }
  return FRONT[FRONT.length - 1][1];
}

/** Years bare ground waits before a tree takes root, in the model. */
export const DELAY = 15;
/** Tree spots, km down the valley from today's front. */
export const SPOTS = Array.from({ length: 22 }, (_, i) => 0.15 + i * 0.17);

export interface TreeState {
  at: number;
  /** Alive, a stump killed in `killed`, or no tree. */
  state: 'tree' | 'stump' | 'none';
  /** Year it took root. */
  rooted?: number;
  killed?: number;
}

/** Every spot's tree by `year`: the most recent tree there, living or killed, from a run of the centuries. */
export function valley(year: number): TreeState[] {
  return SPOTS.map((at) => {
    let bareSince: number | null = null;
    let cur: TreeState = { at, state: 'none' };
    let lastStump: TreeState | null = null;
    for (let y = START - 200; y <= year; y++) {
      const iced = front(y) > at;
      if (iced) {
        if (cur.state === 'tree') { lastStump = { at, state: 'stump', rooted: cur.rooted, killed: y - 1 }; }
        cur = { at, state: 'none' };
        bareSince = null;
      } else {
        if (bareSince === null) bareSince = y;
        if (cur.state === 'none' && y - bareSince >= DELAY) cur = { at, state: 'tree', rooted: y };
      }
    }
    // A stump out of the ice and not yet overgrown is what a geologist finds.
    if (cur.state === 'none' && lastStump && front(year) <= at) return lastStump;
    if (cur.state === 'tree') return { ...cur, killed: lastStump?.killed };
    return { at, state: 'none' };
  });
}

export const forefieldFigure = figure(['played'], (ctx, t) => {
  let year = START;
  const art: Stage = stage(W, H, (c) => paintValley(c, art, { front: front(year), trees: valley(year), year }));
  const f = plainFrame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  // How far down the valley the front stood, all the way through: where it crosses a spot going down, a tree dies there.
  const [x0, x1, top, foot] = [46, 388, 262, 322];
  const TX = (y: number) => x0 + ((y - START) / (END - START)) * (x1 - x0);
  const TY = (km: number) => top + (km / 3.6) * (foot - top);
  const run = (to: number) => { let d = ''; for (let y = START; y <= to; y += 5) d += `${d ? 'L' : 'M'}${TX(y).toFixed(1)},${TY(front(y)).toFixed(1)}`; return `${d}L${TX(to).toFixed(1)},${TY(front(to)).toFixed(1)}`; };
  const pale = LOOK.color.pale;
  const ice = '#a9dcf5';
  art.svg.append(
    LOOK.cream(12, 254, 'Ice front, km down the valley'),
    ...[0, 1, 2, 3].flatMap((km) => [svg('path', { d: `M${x0},${TY(km)}H${x1}`, stroke: pale, 'stroke-width': 0.8, opacity: 0.3 }), LOOK.pale(x0 - 6, TY(km) + 4, `${km}`, { anchor: 'end' })]),
    ...[1300, 1500, 1700, 1900].map((y) => LOOK.pale(TX(y), 340, `${y}`, { anchor: 'middle' })), LOOK.pale(x1, 340, 'today', { anchor: 'end' }),
    svg('path', { d: run(END), fill: 'none', stroke: ice, 'stroke-width': 1.2, 'stroke-dasharray': '2 3', opacity: 0.8 }), g);
  const paint = () => {
    const fr = front(year);
    const stumps = valley(year).filter((tr) => tr.killed !== undefined && fr <= tr.at);
    art.paint();
    const y = Math.round(year);
    redraw(g,
      LOOK.cream(12, 30, `${y}`, { as: 'figure' }), LOOK.pale(12, 47, `front ${fr.toFixed(1)} km below today’s`),
      LOOK.pale(388, 18, 'up the valley', { anchor: 'end' }),
      svg('path', { d: `${run(year)}V${top}H${x0}Z`, fill: ice, 'fill-opacity': 0.22 }), svg('path', { d: run(year), fill: 'none', stroke: ice, 'stroke-width': 2.4 }),
      // Each stump out of the ice: its date under it, and the same date on the chart.
      ...stumps.flatMap((tr) => {
        const [x, gy] = [placeX(tr.at), groundY(tr.at)];
        const row = SPOTS.indexOf(tr.at) % 3;
        return [svg('path', { d: `M${x},${gy + 3}V${gy + 9 + row * 13}`, stroke: '#ffe0a8', 'stroke-width': 1, opacity: 0.6 }), LOOK.cream(x, gy + 19 + row * 13, String(tr.killed), { anchor: 'middle', color: '#ffe0a8', edge: '#2c2433' }),
          svg('circle', { cx: TX(tr.killed!), cy: TY(tr.at), r: 3, fill: '#ffe0a8', stroke: '#2c2433', 'stroke-width': 1 })];
      }),
      svg('circle', { cx: TX(year), cy: TY(fr), r: 4.6, fill: '#ffffff', stroke: '#2c2433', 'stroke-width': 1.4 }));
    f.readout.textContent = y >= END
      ? 'Today. The melting ice has uncovered stumps of many ages. Each stands where the ice front was in the year it died, so within one advance the older dates lie higher up the valley.'
      : fr > front(y - 5)
        ? `${y}: the glacier is advancing, overrunning the forest at its front. The trees it kills stay hidden under the ice.`
        : `${y}: the glacier is ${fr < front(y - 5) ? 'shrinking back' : 'holding still'}. ${stumps.length ? 'Stumps come out of the ice with their dates. ' : ''}Bare ground waits about ${DELAY} years before seedlings take root.`;
    if (y >= END) t.done();
  };
  const ys = slider('Year', START, END, 1, year, (v) => String(Math.round(v)), (v) => { year = v; paint(); }, 'ice');
  const play = player(ys, ctx, { seconds: 16 });
  f.controls.append(play.node, ys.node);
  paint();
  return f.node;
});
