// Lesson 22: how many looms one weaver can mind. Every loom needs the
// weaver's attention for some minutes of each hour it runs: on a plain power
// loom, to put in a fresh shuttle whenever the weft runs out (about every four
// minutes) and to mend broken threads; on an automatic loom such as Toyoda's
// Type G, the loom changes its own shuttle and the weaver only mends breaks
// and refills the magazine. When the looms need more minutes than the hour
// has, they stand waiting for the weaver. Round, illustrative numbers.
// An everyday figure: the reader should be able to work out that the weaver's
// hour, not the number of looms, sets how much cloth is made.
// Goal 'auto': twenty or more automatic looms kept running by one weaver.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, pills, slider } from './kit';
import { linen, LOOK, threads, woven } from './look';

/** Minutes of the weaver's attention each loom needs per hour of running. */
export const ATTENTION = { plain: 12, automatic: 2.25 } as const;
export type LoomKind = keyof typeof ATTENTION;

/** How busy the weaver would need to be: 1 means every minute of the hour. */
export const load = (n: number, kind: LoomKind) => (n * ATTENTION[kind]) / 60;

/** Share of the hour each loom spends weaving: stopped while tended, and waiting when the weaver is overloaded. */
export const running = (n: number, kind: LoomKind) => (1 - ATTENTION[kind] / 60) * Math.min(1, 1 / load(n, kind));

/** Loom-hours of weaving in an hour from n looms. */
export const output = (n: number, kind: LoomKind) => n * running(n, kind);

const [W, H] = [400, 362];
const MAX = 40;
const [X0, X1] = [16, 384];

export const loomsFigure = figure(['auto'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 5);
  const [cloth, busyYarn] = [woven(COL.cloth, 3), threads(COL.waged)];
  const g = svg('g');
  f.svg.append(linen(W, H), cloth.defs, busyYarn.defs, g);
  let n = 4;
  let kind: LoomKind = 'plain';
  /** The most looms tried of each kind: the curve is drawn only as far as the reader has been. */
  const far: Record<LoomKind, number> = { plain: 4, automatic: 0 };
  const a = axes(LOOK, { x: 44, y: 244, w: 340, h: 74, across: { from: 0, to: MAX, marks: [0, 10, 20, 30, 40], name: 'looms' }, up: { from: 0, to: 30, marks: [0, 10, 20, 30] } });

  const paint = () => {
    far[kind] = Math.max(far[kind], n);
    const rho = load(n, kind);
    const waiting = rho > 1 ? Math.round(n * (1 - 1 / rho)) : 0;
    const need = n * ATTENTION[kind];
    const parts: SVGElement[] = [
      LOOK.ink(X0, 25, `${n} ${kind === 'plain' ? 'plain' : 'automatic'} ${n === 1 ? 'loom' : 'looms'}, 1 weaver`, { as: 'title' }),
      LOOK.ink(X1, 25, waiting ? `${waiting} stopped, waiting` : 'all kept running', { anchor: 'end', color: waiting ? LOOK.deep(COL.bad) : LOOK.color.ink }),
    ];
    // The shed of looms: cloth on the ones that weave, a bare warp and a cross on the ones that wait.
    for (let i = 0; i < MAX; i++) {
      const [x, y] = [X0 + 2 + (i % 10) * 37.2, 37 + Math.floor(i / 10) * 29];
      if (i >= n) { parts.push(svg('rect', { x: x + 2, y, width: 27, height: 22, rx: 2, fill: '#ffffff', opacity: 0.42 })); continue; }
      const idle = i >= n - waiting;
      parts.push(
        svg('rect', { x: x + 2, y, width: 27, height: 22, fill: idle ? '#ffffff' : cloth.url, 'fill-opacity': idle ? 0.55 : 1 }),
        ...(idle ? [svg('path', { d: `M${x + 7},${y} v22 M${x + 12.5},${y} v22 M${x + 18},${y} v22 M${x + 23.5},${y} v22`, stroke: COL.warp, 'stroke-width': 0.9, opacity: 0.4 }), svg('path', { d: `M${x + 10},${y + 6} l11,11 m0,-11 l-11,11`, stroke: COL.bad, 'stroke-width': 2.4, 'stroke-linecap': 'round' })] : []),
        svg('path', { d: `M${x + 1.5},${y - 2} v26 M${x + 29.5},${y - 2} v26 M${x - 0.5},${y} h32`, stroke: '#6d5240', 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: idle ? 0.55 : 1 }));
    }
    // The weaver's hour, each loom's minutes stitched off along it.
    const [hy, wide] = [180, X1 - X0];
    parts.push(LOOK.ink(X0, hy - 8, "The weaver's hour"),
      LOOK.ink(X1, hy - 8, rho > 1 ? `${Math.round(need)} minutes wanted, only 60 to give` : `busy ${Math.round(need)} of 60 minutes`, { anchor: 'end', color: rho > 1 ? LOOK.deep(COL.bad) : LOOK.color.ink }),
      svg('rect', { x: X0, y: hy, width: wide, height: 17, fill: '#ffffff', opacity: 0.6 }),
      svg('rect', { x: X0, y: hy, width: Math.min(1, rho) * wide, height: 17, fill: busyYarn.url, stroke: LOOK.deep(COL.waged), 'stroke-width': 1 }));
    for (let k = 1; k * ATTENTION[kind] < Math.min(60, need) - 0.01; k++) parts.push(svg('line', { x1: X0 + (k * ATTENTION[kind] * wide) / 60, y1: hy, x2: X0 + (k * ATTENTION[kind] * wide) / 60, y2: hy + 17, stroke: '#ffffff', 'stroke-width': 1.6 }));
    // What it comes to in cloth, for every number of looms tried so far.
    parts.push(LOOK.ink(X0, 222, `Cloth: ${output(n, kind).toFixed(1)} loom-hours an hour`), LOOK.soft(X1, 222, `each loom runs ${Math.round(running(n, kind) * 100)}%`, { anchor: 'end' }), ...a.ground);
    for (const k of ['plain', 'automatic'] as const) {
      if (!far[k]) continue;
      const pts = Array.from({ length: far[k] + 1 }, (_, i) => [i, i ? output(i, k) : 0] as const);
      parts.push(a.curve(pts, k === kind ? COL.cloth : LOOK.color.soft, k === kind ? 2.4 : 1.6, k === kind ? '' : '5 4'));
      if (far[k] > (k === kind ? 12 : 6)) parts.push(LOOK.ink(a.X(Math.min(39, far[k])), a.Y(output(far[k], k)) - 7, k, { anchor: 'end', edge: '#f4f6f2', color: k === kind ? LOOK.deep(COL.cloth) : LOOK.color.soft }));
    }
    parts.push(a.dot(n, output(n, kind), COL.you, 5.4));
    redraw(g, ...parts);
    f.readout.textContent = kind === 'plain'
      ? `Each plain loom needs about ${ATTENTION.plain} minutes of attention an hour, mostly to change the shuttle. ${rho > 1.0001 ? `${n} looms need more minutes than the hour has, so ${waiting} stand idle at any moment and adding looms adds no cloth.` : 'The weaver keeps up, with time to spare.'}`
      : `An automatic loom changes its own shuttle, so it needs only about ${ATTENTION.automatic} minutes an hour for broken threads and refilling. ${rho > 1 ? `Even so, ${n} looms are too many: ${waiting} stand waiting.` : `One weaver can keep ${n} looms running.`}`;
    if (kind === 'automatic' && n >= 20 && rho <= 1) t.done();
  };

  const s = slider('Looms per weaver', { min: 1, max: MAX, step: 1, value: n, show: (v) => `${v}`, onInput: (v) => { n = v; paint(); }, color: 'waged' });
  const kinds = pills('Loom', { options: ['Plain power loom', 'Automatic loom'], value: 0, color: COL.cloth, onInput: (i) => { kind = i === 0 ? 'plain' : 'automatic'; paint(); } });
  kinds.node.style.order = '-1';
  f.controls.append(s.node, kinds.node);
  paint();
  return f.node;
});
