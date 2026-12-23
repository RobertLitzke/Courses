// What the wind tells somebody standing under a storm. Buys Ballot's rule:
// back to the wind, the low is on your left and a little ahead, because the
// wind circles it. The veering wind: which part of the storm is overhead, from
// the vane and the barometer. The crossed winds: whether the low is being
// carried toward you or away, from the way the highest cloud goes.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { pathOf } from '../../../../../models/diagram-art/src/lines';
import { WARM_SECTOR_H, compass, stormPressure } from '../../core/storm';
import { badge, letter, watcher } from './front-art';
import { COL, type FigureFactory } from './kit';
import { INK, LOOK, bands, type Pt } from './look';
import { flow, gust } from './storm-art';

export const buysBallotDiagram: FigureFactory = () => {
  const [W, H] = [400, 276];
  const d = LOOK.still(W, H);
  const L: Pt = [122, 126];
  const you: Pt = [232, 164];
  const [violet, red] = [LOOK.deep(COL.env), LOOK.deep(COL.red)];
  // Wind anywhere: round the low anticlockwise and a little in toward it.
  const IN = Math.tan((24 * Math.PI) / 180);
  const stream = (from: Pt, long: number, back = 0): Pt[] => {
    const step = (p: Pt, s: number): Pt => {
      const [x, y] = [p[0] - L[0], p[1] - L[1]];
      const r = Math.hypot(x, y) || 1;
      const [u, v] = [(y - x * IN) / r, (-x - y * IN) / r];
      const n = Math.hypot(u, v);
      return [p[0] + (u / n) * s, p[1] + (v / n) * s];
    };
    let p = from;
    for (let i = 0; i < back / 3; i++) p = step(p, -3);
    const pts: Pt[] = [p];
    for (let i = 0; i < (long + back) / 3; i++) pts.push((p = step(p, 3)));
    return pts;
  };
  const around = (a: number, r: number): Pt => [L[0] + Math.cos(a) * r, L[1] + Math.sin(a) * r];
  d.svg.append(
    bands(W, H),
    ...[3, 2, 1, 0].map((i) => svg('circle', { cx: L[0], cy: L[1], r: 34 + i * 27, fill: COL.red, opacity: 0.05 })),
    ...[34, 61, 88, 115].map((r) => svg('circle', { cx: L[0], cy: L[1], r, fill: 'none', stroke: violet, 'stroke-width': 1.2, opacity: 0.5 })),
    ...([[1.3, 98], [2.5, 98], [3.7, 98], [4.95, 98]] as const).map(([a, r]) => flow(stream(around(a, r), 52), COL.env, 5)),
    letter(L[0], L[1] - 6, 'L'), LOOK.ink(L[0], L[1] + 20, 'low pressure', { anchor: 'middle', color: red, edge: '#efdfe9' }),
    // The wind at your back, and your left arm out to the low.
    flow(stream([you[0] + 1, you[1] + 16], 6, 66), COL.env, 9),
    svg('path', { d: `M${you[0]},${you[1]}L${L[0] + 12},${L[1] + 4}`, stroke: COL.red, 'stroke-width': 1.6, 'stroke-dasharray': '6 5' }),
    watcher(you[0], you[1], -5, { at: [you[0] - 30, you[1] - 10] }),
    LOOK.ink(you[0] + 24, you[1] - 4, 'you, facing'), LOOK.ink(you[0] + 24, you[1] + 11, 'downwind'),
    LOOK.ink(you[0] + 24, you[1] + 52, 'the wind', { color: violet }), LOOK.ink(you[0] + 24, you[1] + 67, 'at your back', { color: violet }),
    LOOK.ink(388, 24, 'Your left arm', { as: 'title', anchor: 'end', color: red }), LOOK.ink(388, 42, 'points at the low', { as: 'title', anchor: 'end', color: red }),
    LOOK.soft(388, 60, 'and a little ahead of you', { anchor: 'end' }),
    LOOK.soft(388, 90, 'north is up', { anchor: 'end' }),
    LOOK.soft(12, H - 10, 'South of the equator the low is on your right.'),
  );
  return { node: d.node };
};

export const veerDiagram: FigureFactory = () => {
  const [W, H] = [400, 288];
  const d = LOOK.still(W, H);
  const violet = LOOK.deep(COL.env);
  const stops = [
    { n: 'A', from: 135, where: 'ahead', h: -14 }, { n: 'B', from: 210, where: 'warm sector', h: 6 },
    { n: 'C', from: 265, where: 'cold front', h: WARM_SECTOR_H }, { n: 'D', from: 315, where: 'behind', h: 22 },
  ];
  const [r, cy] = [32, 86];
  const X = (i: number) => 52 + i * 98.7;
  const dial = ({ n, from, where }: (typeof stops)[number], i: number) => {
    const a = ((from + 180) * Math.PI) / 180;
    const cx = X(i);
    const [ux, uy] = [Math.sin(a), -Math.cos(a)];
    return [
      svg('circle', { cx, cy, r: r + 4, fill: '#ffffff', opacity: 0.75, stroke: INK.soft, 'stroke-width': 1.2 }),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const b = (k * Math.PI) / 4; const s = k % 2 ? 3 : 6; return line(cx + Math.cos(b) * (r + 4), cy + Math.sin(b) * (r + 4), cx + Math.cos(b) * (r + 4 - s), cy + Math.sin(b) * (r + 4 - s), INK.soft, 1.1); }),
      LOOK.soft(cx, cy - r - 9, 'N', { anchor: 'middle' }),
      gust(cx - ux * (r - 3), cy - uy * (r - 3), cx + ux * (r - 3), cy + uy * (r - 3), COL.env, 8),
      badge(cx - 36, cy - 36, n),
      LOOK.soft(cx, cy + r + 21, 'from the', { anchor: 'middle' }),
      LOOK.ink(cx, cy + r + 36, compass(from), { anchor: 'middle' }),
      LOOK.ink(cx, cy + r + 58, where, { anchor: 'middle', color: i === 2 ? LOOK.deep(COL.blue) : i === 1 ? LOOK.deep(COL.parcel) : INK.ink }),
    ];
  };
  // The barometer over the same storm, each dial level with its place on the line.
  const at = (h: number) => {
    const k = Math.max(1, stops.findIndex((s) => s.h >= h));
    const j = h > stops[3].h ? 3 : k;
    const [a, b] = [stops[j - 1], stops[j]];
    return X(j - 1) + ((h - a.h) / (b.h - a.h)) * (X(j) - X(j - 1));
  };
  const Y = (p: number) => 246 - (p - 1003) * 3.1;
  const trace: Pt[] = [];
  for (let h = -21; h <= 25; h += 0.5) trace.push([at(h), Y(stormPressure(h))]);
  d.svg.append(
    bands(W, H),
    LOOK.ink(12, 21, 'The wind at a town as a low passes to the north'),
    ...stops.flatMap(dial),
    svg('path', { d: `${pathOf(trace)}L${trace[trace.length - 1][0]},256L${trace[0][0]},256Z`, fill: COL.env, opacity: 0.12 }),
    svg('path', { d: pathOf(trace), fill: 'none', stroke: COL.env, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }),
    ...stops.map((s) => svg('circle', { cx: at(s.h), cy: Y(stormPressure(s.h)), r: 4.4, fill: COL.env, stroke: '#ffffff', 'stroke-width': 1.4 })),
    ...['falling', 'nearly steady', 'lowest, turning', 'rising'].map((t, i) => LOOK.soft(Math.min(X(i), 372), 274, t, { anchor: 'middle' })),
    LOOK.ink(200, 216, 'barometer', { anchor: 'middle', color: violet }),
  );
  return { node: d.node };
};

export const crossedWindsDiagram: FigureFactory = () => {
  const [W, H] = [400, 300];
  const d = LOOK.still(W, H);
  const [violet, red, high] = [LOOK.deep(COL.env), LOOK.deep(COL.red), LOOK.deep(COL.ice)];
  const panel = (x0: number, right: boolean) => {
    const cx = x0 + 104;
    const way = right ? 1 : -1;
    const y = 86;
    const lx = x0 + (right ? 34 : 60);
    // A mare's tail: strands of ice trailing back from the way it goes.
    const tail = (x: number, yy: number, s: number) => svg('g', { fill: 'none', stroke: '#ffffff', 'stroke-linecap': 'round' },
      ...[0, 1, 2, 3].map((k) => svg('path', { d: `M${x - way * s * 34},${yy + k * 4 - 3}q${way * s * 22},${-7 + k} ${way * s * (34 + k * 3)},${-3 + k * 1.4}`, 'stroke-width': 3 - k * 0.5, opacity: 0.95 - k * 0.12 })));
    return [
      svg('rect', { x: x0 + 6, y: 38, width: 184, height: 196, rx: 8, fill: '#a9c5e6', opacity: 0.5 }),
      tail(cx - way * 40, y + 2, 1), tail(cx + way * 34, y - 6, 0.9), tail(cx - way * 6, y + 14, 0.8),
      gust(cx - way * 88, 68, cx + way * 78, 68, COL.ice, 7),
      LOOK.ink(cx - 6, 55, right ? 'high cloud, left to right' : 'high cloud, right to left', { anchor: 'middle', color: high }),
      letter(lx, 146, 'L'), LOOK.ink(lx, 174, 'the low', { anchor: 'middle', color: red }),
      right ? gust(x0 + 52, 146, x0 + 84, 146, COL.red, 5) : gust(lx - 13, 146, x0 + 11, 146, COL.red, 5),
      gust(cx + 6, 232, cx + 6, 172, COL.env, 9),
      watcher(cx + 6, 152), LOOK.ink(cx + 30, 156, 'you'),
      LOOK.ink(cx + 20, 206, 'surface', { color: violet }), LOOK.ink(cx + 20, 221, 'wind', { color: violet }),
      LOOK.ink(cx - 6, 254, right ? 'Carried toward you:' : 'Carried away from you:', { anchor: 'middle' }),
      LOOK.ink(cx - 6, 270, right ? 'worse weather coming' : 'better weather coming', { anchor: 'middle', color: right ? red : high }),
    ];
  };
  d.svg.append(
    bands(W, H),
    LOOK.ink(12, 22, 'Back to the wind, watch the highest cloud', { as: 'title' }),
    ...panel(0, true), ...panel(198, false),
    LOOK.soft(200, 291, 'Cloud straight toward you or away: little change for now.', { anchor: 'middle' }),
  );
  return { node: d.node };
};
