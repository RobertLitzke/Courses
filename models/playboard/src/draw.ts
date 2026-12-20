// The board as a broadcast graphic (Rob's pick, 19 Dec 2026): striped turf,
// white yard lines and hash marks, the line of scrimmage in blue and the
// line to gain in yellow, and each player a labelled disc (offense one
// colour, defense another) with the ball carrier ringed. Before the snap
// (t = 0) it is the play diagram: every offensive assignment drawn whole,
// routes and runs ending in arrows and blocks in T-bars. After the snap the
// players move and each leaves a trail; defenders' trails are dotted.

import { svg } from 'didactics/dom';

const text = (attrs: Record<string, string | number>, words: string): SVGElement => {
  const t = svg('text', attrs);
  t.textContent = words;
  return t;
};
import { ballAt, endOf, firstMoment, type Play, type PathEnd } from './play';
import { track } from './motion';

export interface BoardColors {
  offense: string;
  defense: string;
  /** The ring round the ball carrier and his path. */
  ball: string;
  /** The ring round the defender the reader watches. */
  key: string;
  turf: string;
  turf2: string;
  chalk: string;
  /** The line of scrimmage. */
  los: string;
  /** The line to gain. */
  first: string;
  /** A wash over open grass. */
  space: string;
}

/** Yards to drawing units. */
export const K = 12;
/** Half the distance between the hash marks (NFL: 18 ft 6 in apart). */
export const HASH = 3.08;
/** Half the field's width: 160 ft. */
export const HALF_WIDTH = 26.67;

export const DEFAULT_VIEW: readonly [number, number, number, number] = [-16, 16, -8, 14];

export interface View {
  w: number;
  h: number;
  px: (x: number) => number;
  py: (y: number) => number;
}

export function viewOf(play: Play): View {
  const [x0, x1, y0, y1] = play.view ?? DEFAULT_VIEW;
  return { w: (x1 - x0) * K, h: (y1 - y0) * K, px: (x) => (x - x0) * K, py: (y) => (y1 - y) * K };
}


/** The field: stripes, yard lines, hash marks, sidelines in view, the line of scrimmage and the line to gain. */
function field(play: Play, v: View, c: BoardColors): SVGElement {
  const [x0, x1, y0, y1] = play.view ?? DEFAULT_VIEW;
  const g = svg('g', { class: 'pb-field' });
  g.append(svg('rect', { width: v.w, height: v.h, fill: c.turf }));
  for (let y = Math.floor(y0 / 10) * 10 + 5; y < y1; y += 10) g.append(svg('rect', { x: 0, y: v.py(y + 5), width: v.w, height: 5 * K, fill: c.turf2 }));
  for (let y = Math.ceil(y0 / 5) * 5; y <= y1; y += 5) if (y !== 0) g.append(svg('line', { x1: 0, x2: v.w, y1: v.py(y), y2: v.py(y), stroke: c.chalk, 'stroke-opacity': 0.75, 'stroke-width': 1.5 }));
  // The hash marks sit either side of the field's middle; the ball is on one of them, or between.
  const mid = play.hash === 'left' ? HASH : play.hash === 'right' ? -HASH : 0;
  for (let y = Math.ceil(y0); y < y1; y++) {
    if (y % 5 === 0) continue;
    for (const hx of [mid - HASH, mid + HASH]) {
      if (hx < x0 || hx > x1) continue;
      g.append(svg('line', { x1: v.px(hx) - 3, x2: v.px(hx) + 3, y1: v.py(y), y2: v.py(y), stroke: c.chalk, 'stroke-opacity': 0.75, 'stroke-width': 1.2 }));
    }
  }
  for (const sx of [mid - HALF_WIDTH, mid + HALF_WIDTH]) {
    if (sx <= x0 || sx >= x1) continue;
    g.append(svg('line', { x1: v.px(sx), x2: v.px(sx), y1: 0, y2: v.h, stroke: c.chalk, 'stroke-width': 4 }));
    const out = sx < mid ? [0, v.px(sx) - 2] : [v.px(sx) + 2, v.w];
    g.append(svg('rect', { x: out[0], y: 0, width: Math.max(0, out[1] - out[0]), height: v.h, fill: '#2a2f2a', 'fill-opacity': 0.55 }));
  }
  if (play.goal !== undefined && play.goal < y1) {
    // The end zone: plain turf (no yard lines or hash marks), a wash, the goal line and the end line.
    const top = Math.min(y1, play.goal + 10);
    g.append(svg('rect', { class: 'pb-endzone', x: 0, y: v.py(top), width: v.w, height: v.py(play.goal) - v.py(top), fill: c.turf }));
    g.append(svg('rect', { x: 0, y: v.py(top), width: v.w, height: v.py(play.goal) - v.py(top), fill: c.chalk, 'fill-opacity': 0.08 }));
    g.append(svg('line', { class: 'pb-goal', x1: 0, x2: v.w, y1: v.py(play.goal), y2: v.py(play.goal), stroke: c.chalk, 'stroke-width': 4 }));
    if (play.goal + 10 < y1) g.append(svg('line', { x1: 0, x2: v.w, y1: v.py(play.goal + 10), y2: v.py(play.goal + 10), stroke: c.chalk, 'stroke-width': 2.5 }));
  }
  if (play.ownGoal !== undefined && play.ownGoal > y0) {
    const bottom = Math.max(y0, play.ownGoal - 10);
    g.append(svg('rect', { class: 'pb-endzone', x: 0, y: v.py(play.ownGoal), width: v.w, height: v.py(bottom) - v.py(play.ownGoal), fill: c.turf }));
    g.append(svg('rect', { x: 0, y: v.py(play.ownGoal), width: v.w, height: v.py(bottom) - v.py(play.ownGoal), fill: c.chalk, 'fill-opacity': 0.08 }));
    g.append(svg('line', { class: 'pb-goal', x1: 0, x2: v.w, y1: v.py(play.ownGoal), y2: v.py(play.ownGoal), stroke: c.chalk, 'stroke-width': 4 }));
    if (play.ownGoal - 10 > y0) g.append(svg('line', { x1: 0, x2: v.w, y1: v.py(play.ownGoal - 10), y2: v.py(play.ownGoal - 10), stroke: c.chalk, 'stroke-width': 2.5 }));
  }
  g.append(svg('line', { x1: 0, x2: v.w, y1: v.py(0), y2: v.py(0), stroke: c.los, 'stroke-width': 2.5 }));
  if (play.toGain && play.toGain < y1) g.append(svg('line', { x1: 0, x2: v.w, y1: v.py(play.toGain), y2: v.py(play.toGain), stroke: c.first, 'stroke-width': 2.5 }));
  return g;
}

/** A path's last segment's arrowhead or T-bar. */
function cap(pts: [number, number][], kind: PathEnd, v: View, color: string, width: number): SVGElement | null {
  if (pts.length < 2 || kind === 'none') return null;
  const [a, b] = [pts[pts.length - 2], pts[pts.length - 1]];
  const x1 = v.px(a[0]), y1 = v.py(a[1]), x2 = v.px(b[0]), y2 = v.py(b[1]);
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  if (kind === 'block') return svg('line', { x1: x2 - uy * 6, y1: y2 + ux * 6, x2: x2 + uy * 6, y2: y2 - ux * 6, stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' });
  return svg('path', { d: `M${x2} ${y2}L${x2 - ux * 7 - uy * 4.5} ${y2 - uy * 7 + ux * 4.5}L${x2 - ux * 7 + uy * 4.5} ${y2 - uy * 7 - ux * 4.5}Z`, fill: color });
}

const line = (pts: [number, number][], v: View) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${v.px(x).toFixed(1)} ${v.py(y).toFixed(1)}`).join(' ');

/** Where each player is drawn at t: on his path, or past its end as the play plays on (see motion.ts). */
export function positions(play: Play, t: number): Map<string, [number, number]> {
  const moves = track(play);
  return new Map(play.players.map((p) => [p.id, moves.at(p.id, t)]));
}

export interface DrawOptions {
  /** Washes over open grass: x, y, and the half width and half height of each, in yards. */
  space?: readonly (readonly [number, number, number, number])[];
  /** Show the seconds in a corner. Default true after the snap. */
  clock?: boolean;
  /** Zone defenders' grass: each a polygon of [x, y] points in yards, washed in the defense's colour. */
  zones?: readonly (readonly (readonly [number, number])[])[];
  /** Man coverage: [defender id, offensive player id] pairs, joined by a dashed line in the defense's colour. */
  links?: readonly (readonly [string, string])[];
  /** Players to ring in chalk, such as the eligible receivers. */
  ringed?: readonly string[];
}

/** Draw the play at time t into `into` (an SVG of the view's size), replacing what was there. */
export function drawBoard(into: SVGSVGElement, play: Play, t: number, c: BoardColors, o: DrawOptions = {}): void {
  const v = viewOf(play);
  into.setAttribute('viewBox', `0 0 ${v.w} ${v.h}`);
  const ball = ballAt(play, t);
  const pos = positions(play, t);
  const trails = svg('g', { class: 'pb-trails', fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  const discs = svg('g', { class: 'pb-players' });
  const t0 = firstMoment(play);
  const diagram = t <= t0;
  // Who carries the ball on the diagram: the last offensive player to be handed it.
  const lastTo = play.ball[play.ball.length - 1]?.to;
  const carrierIds = new Set(lastTo ? [lastTo] : []);
  for (const p of play.players) {
    const def = p.side === 'defense';
    if (def && diagram) continue;
    const pts = diagram ? p.path.map((k) => [k[0], k[1]] as [number, number]) : track(play).trail(p.id, t);
    if (pts.length < 2) continue;
    const carries = carrierIds.has(p.id);
    const color = carries ? c.ball : def ? (p.key ? c.key : c.defense) : c.chalk;
    const width = carries ? 3 : def ? 1.4 : 2;
    trails.append(svg('path', { d: line(pts, v), stroke: color, 'stroke-width': width, 'stroke-opacity': def ? 0.85 : diagram ? 0.9 : 0.75, ...(def ? { 'stroke-dasharray': '3 3' } : {}) }));
    const reached = diagram || t >= p.path[p.path.length - 1][2];
    const end = reached ? cap(pts, endOf(p), v, color, width) : null;
    if (end) trails.append(end);
  }
  for (const [a, b] of o.links ?? []) {
    const pa = pos.get(a), pb = pos.get(b);
    if (pa && pb) trails.append(svg('line', { x1: v.px(pa[0]), y1: v.py(pa[1]), x2: v.px(pb[0]), y2: v.py(pb[1]), stroke: c.defense, 'stroke-width': 1.6, 'stroke-dasharray': '4 3', 'stroke-opacity': 0.9 }));
  }
  for (const z of o.zones ?? []) trails.prepend(svg('polygon', { points: z.map(([x, y]) => `${v.px(x).toFixed(1)},${v.py(y).toFixed(1)}`).join(' '), fill: c.defense, 'fill-opacity': 0.2, stroke: c.defense, 'stroke-opacity': 0.8, 'stroke-width': 1.2 }));
  for (const [x, y, hw, hh] of o.space ?? []) trails.prepend(svg('ellipse', { cx: v.px(x), cy: v.py(y), rx: hw * K, ry: hh * K, fill: c.space, 'fill-opacity': 0.35, stroke: c.space, 'stroke-width': 1.5 }));
  for (const p of play.players) {
    const [x, y] = pos.get(p.id)!;
    const cx = v.px(x), cy = v.py(y);
    const has = ball.holder === p.id && t > 0;
    const ring = has ? c.ball : p.key ? '#ffffff' : 'rgba(0,0,0,0.35)';
    const g = svg('g', { class: `pb-player pb-${p.side}`, 'data-id': p.id });
    g.append(
      svg('circle', { cx, cy, r: 9, fill: p.side === 'offense' ? c.offense : c.defense, stroke: ring, 'stroke-width': has || p.key ? 2.6 : 1 }),
      text({ x: cx, y: cy + 3.4, 'text-anchor': 'middle', 'font-size': p.label.length > 1 ? 8 : 9.5, 'font-weight': 700, fill: '#ffffff', 'font-family': 'Helvetica, Arial, sans-serif' }, p.label),
    );
    if (o.ringed?.includes(p.id)) g.prepend(svg('circle', { cx, cy, r: 12.5, fill: 'none', stroke: c.chalk, 'stroke-width': 1.6, 'stroke-dasharray': '3 2' }));
    discs.append(g);
    if (has && !diagram) discs.append(football(cx + 8, cy - 8));
  }
  if (ball.air) discs.append(football(v.px(ball.air[0]), v.py(ball.air[1])));
  const parts: SVGElement[] = [field(play, v, c), trails, discs];
  if (o.clock ?? t > t0) parts.push(text({ x: v.w - 8, y: v.h - 8, 'text-anchor': 'end', 'font-size': 11, fill: '#ffffff', 'fill-opacity': 0.85, 'font-family': 'Helvetica, Arial, sans-serif' }, clockWords(play, t)));
  into.replaceChildren(...parts);
}

/** The clock's words: "0.6 s before the snap", "1.2 s after the kick". */
export const clockWords = (play: Play, t: number): string => `${Math.abs(t).toFixed(1)} s ${t < 0 ? 'before' : 'after'} the ${play.start ?? 'snap'}`;

const football = (x: number, y: number) => svg('ellipse', { cx: x, cy: y, rx: 4, ry: 2.6, fill: '#8a4b22', stroke: '#ffffff', 'stroke-width': 0.8, transform: `rotate(-35 ${x} ${y})` });
