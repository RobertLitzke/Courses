// Lesson 3, Trees the ice ran over: what three kinds of wood in a forefield
// say about a date (still), and a glacier valley over the centuries, with
// trees killed by each advance and forest returning after each retreat.

import { svg } from 'didactics/dom';
import { arrow, label, line, redraw, small, still } from 'didactics/draw';
import { COL, figure, frame, player, slider, tint, wrapped } from './kit';


const W = 400;

// ---- Three kinds of wood (still) ----------------------------------------------------------------------

const stump = (x: number, y: number, bark: boolean, worn = false) => {
  const parts: SVGElement[] = [
    svg('rect', { x: x - 9, y: y - 22, width: 18, height: 22, fill: COL.wood, rx: worn ? 5 : 1 }),
  ];
  if (bark) parts.push(svg('rect', { x: x - 11, y: y - 22, width: 3, height: 22, fill: COL.bark }), svg('rect', { x: x + 8, y: y - 22, width: 3, height: 22, fill: COL.bark }));
  return parts;
};

export const boundsStill = () => {
  const s = still(W, 290);
  const X = (yr: number) => 150 + ((yr - 1580) / 60) * 230;
  const rows: { y: number; title: string; sub: string; ring: number; kind: 'exact' | 'later'; say: string; draw: SVGElement[] }[] = [
    {
      y: 52, title: 'Stump rooted where it grew', sub: 'bark still on', ring: 1600, kind: 'exact', say: 'Last ring 1600: the ice reached it after the 1600 growing season.',
      draw: [...stump(40, 56, true), line(28, 56, 18, 64, COL.wood, 2), line(52, 56, 62, 64, COL.wood, 2), line(40, 56, 40, 66, COL.wood, 2)],
    },
    {
      y: 140, title: 'Log carried in a moraine', sub: 'bark still on', ring: 1612, kind: 'later', say: 'Last ring 1612: the ice got here in 1612 or later.',
      draw: [svg('rect', { x: 14, y: 130, width: 56, height: 14, fill: COL.wood, rx: 6 }), svg('rect', { x: 14, y: 128, width: 56, height: 3, fill: COL.bark }), svg('rect', { x: 14, y: 143, width: 56, height: 3, fill: COL.bark })],
    },
    {
      y: 228, title: 'Log with worn outer rings', sub: 'ground by the ice', ring: 1590, kind: 'later', say: 'Last ring 1590: the tree died in 1590 or later.',
      draw: [svg('path', { d: 'M14 220 l6 -3 l8 2 l8 -3 l9 3 l8 -2 l11 2 v14 l-9 2 l-8 -3 l-10 2 l-8 -2 l-8 2 l-7 -2 z', fill: COL.wood })],
    },
  ];
  const parts: SVGElement[] = [];
  for (const r of rows) {
    parts.push(...r.draw);
    parts.push(small(14, r.y - 30, r.title, { bold: true }), small(14, r.y + 28, r.sub, { soft: true }));
    parts.push(...wrapped(150, r.y + 42, r.say, 44, { fill: r.kind === 'exact' ? COL.ink : COL.truth }));
    parts.push(line(150, r.y + 10, 380, r.y + 10, tint(COL.ink, 0.35), 1));
    for (const yr of [1580, 1600, 1620, 1640]) parts.push(small(X(yr), r.y + 24, String(yr), { anchor: 'middle', soft: true }));
    parts.push(svg('circle', { cx: X(r.ring), cy: r.y + 10, r: 4.5, fill: COL.ink }));
    if (r.kind === 'later') parts.push(arrow(X(r.ring) + 6, r.y + 10, X(r.ring) + 60, r.y + 10, COL.truth, 2.5));
  }
  s.svg.append(...parts);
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
  const f = frame(W, 250, 3);
  const g = svg('g');
  f.svg.append(g);
  let year = START;
  const X = (km: number) => 380 - km * 100;
  const ground = (km: number) => 150 + km * 14;
  const paint = () => {
    const fr = front(year);
    const trees = valley(year);
    const iceTop = (km: number) => ground(km) - Math.max(0, (fr - km) * 30 + 8) ;
    const icePts: string[] = [];
    for (let km = 0; km <= fr; km += 0.05) icePts.push(`${X(km)},${iceTop(km)}`);
    icePts.push(`${X(fr)},${ground(fr)}`, `${X(0)},${ground(0)}`);
    const parts: SVGElement[] = [
      svg('path', { d: `M${X(0)} ${ground(0)} L${X(3.8)} ${ground(3.8)} L${X(3.8)} 240 L${X(0)} 240 Z`, fill: tint(COL.rock, 0.4) }),
      line(X(0), ground(0), X(3.8), ground(3.8), COL.rock, 2),
      svg('polygon', { points: [`${X(0)},${ground(0) - 60}`, ...icePts].join(' '), fill: tint(COL.ice, 0.85), stroke: COL.ice }),
    ];
    for (const tr of trees) {
      const x = X(tr.at);
      const y = ground(tr.at);
      if (fr > tr.at) continue;
      if (tr.killed !== undefined) {
        parts.push(svg('rect', { x: x - 3, y: y - 7, width: 6, height: 7, fill: COL.dead }));
        parts.push(small(x, y + 20 + (SPOTS.indexOf(tr.at) % 2) * 12, String(tr.killed), { anchor: 'middle', fill: COL.dead, bold: true }));
      }
      if (tr.state === 'tree') {
        const age = year - (tr.rooted ?? year);
        const h = Math.min(26, 6 + age * 0.25);
        const tx = tr.killed !== undefined ? x + 6 : x;
        parts.push(svg('polygon', { points: `${tx - h * 0.3},${y} ${tx + h * 0.3},${y} ${tx},${y - h}`, fill: COL.leaf }));
      }
    }
    const stumps = trees.filter((tr) => tr.killed !== undefined && front(year) <= tr.at);
    redraw(g,
      ...parts,
      small(X(0), 20, 'up-valley', { anchor: 'end', soft: true }),
      small(14, 20, 'down-valley', { soft: true }),
      ...wrapped(14, 36, 'Grey: stumps out of the ice, with kill dates', 30, { fill: COL.dead }),
      label(14, 246, `${Math.round(year)}`, { bold: true }),
      label(386, 246, `front ${fr.toFixed(1)} km below today’s`, { anchor: 'end', soft: true }),
    );
    const y = Math.round(year);
    f.readout.textContent = y >= END
      ? `Today. The stumps the melting ice has uncovered were killed by the advances of the ${[...new Set(stumps.map((s) => `${Math.floor((s.killed ?? 0) / 100)}00s`))].sort().join(', the ')}, each overrun in the year its kill date says.`
      : fr > front(y - 5)
        ? `${y}: the glacier is advancing, overrunning the forest at its front. The trees it kills stay hidden under the ice.`
        : `${y}: the glacier is ${fr < front(y - 5) ? 'shrinking back' : 'holding still'}. Bare ground waits about ${DELAY} years before seedlings take root.`;
    if (y >= END) t.done();
  };
  const ys = slider('Year', START, END, 1, year, (v) => String(Math.round(v)), (v) => { year = v; paint(); }, 'ice');
  const play = player(ys, ctx, { seconds: 16 });
  f.controls.append(play.node, ys.node);
  paint();
  return f.node;
});
