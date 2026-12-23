// The field seen from high behind the offense, so that a long play fits a
// phone: near yards are drawn larger than far ones. An alternative to the
// flat broadcast board (draw.ts) for plays a course chooses. Players are
// thick discs lying on the grass. Every offensive player's designed path is
// drawn from the start and stays, faintly, while he runs it, ending in an
// arrow or a T-bar as on a coach's board; the paths that matter most are
// drawn stronger. A course can lay its own notes over the play (a gap in yards,
// the yards gained), which is where a board says what to look at.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { fade, mix } from '../../diagram-art/src/paint';
import { sheet } from '../../diagram-art/src/sheet';
import { positions, type BoardColors } from './draw';
import { track } from './motion';
import { ballAt, endOf, firstMoment, walked, type Play } from './play';

/** What draws a play in place of the flat board. */
export interface Scene {
  node: HTMLElement;
  draw: (play: Play, t: number) => void;
  /** Its own controls, put above the board's. */
  controls?: HTMLElement[];
}

export interface Tilt {
  w: number;
  h: number;
  /** A place on the field, `up` yards above the grass, on the page. */
  at: (x: number, y: number, up?: number) => [number, number];
  /** Pixels to a yard at `y`. */
  scale: (y: number) => number;
  /** The place on the grass under a point of the page. */
  from: (sx: number, sy: number) => [number, number];
}

/** Fit yards [x0, x1, y0, y1] to a page `w` by `h`, the far edge drawn at `far` the size of the near one, between `top` and `bottom`. */
export function tilt(view: readonly [number, number, number, number], w: number, h: number, o: { far?: number; top?: number; bottom?: number } = {}): Tilt {
  const [x0, x1, y0, y1] = view;
  const far = o.far ?? 0.62;
  const near = w / (x1 - x0);
  const depth = ((y1 - y0) * far) / (1 - far);
  const scale = (y: number) => (near * depth) / Math.max(0.5, y - y0 + depth);
  const [top, bottom] = [o.top ?? 0, o.bottom ?? h];
  const b = (bottom - top) / (near - near * far);
  const a = bottom - b * near;
  const mid = (x0 + x1) / 2;
  return {
    w, h, scale,
    at: (x, y, up = 0) => [w / 2 + (x - mid) * scale(y), a + b * scale(y) - up * scale(y) * 0.8],
    from: (sx, sy) => {
      const s = Math.max(0.01, (sy - a) / b);
      return [mid + (sx - w / 2) / s, (near * depth) / s - depth + y0];
    },
  };
}

/** The ground of a tilted field: turf at the end of the day. */
export const TURF = ['#3b5f5c', '#55794f'] as const;

/** Grass, yard lines, the line of scrimmage, the line to gain and the end zone. */
export function tiltedField(v: Tilt, c: BoardColors, o: { toGain?: number; goal?: number; endZone?: boolean; scrimmage?: boolean } = {}): SVGElement {
  const g = svg('g');
  const across = (y: number, color: string, width: number, opacity = 1) => {
    const sy = v.at(0, y)[1].toFixed(1);
    return svg('line', { x1: 0, x2: v.w, y1: sy, y2: sy, stroke: color, 'stroke-width': width, 'stroke-opacity': opacity });
  };
  for (let y = -60; y < 120; y += 10) {
    const [a, b] = [v.at(0, y + 5)[1], v.at(0, y)[1]];
    if (b > -20 && a < v.h + 20 && a > -400) g.append(svg('rect', { x: 0, y: a, width: v.w, height: b - a, fill: '#17292f', opacity: 0.13 }));
  }
  for (let y = -60; y <= 120; y += 5) {
    const sy = v.at(0, y)[1];
    if (y !== 0 && y !== o.goal && !(o.goal !== undefined && y > o.goal) && sy > -20 && sy < v.h + 20) g.append(across(y, c.chalk, 1.1, 0.42));
  }
  if (o.goal !== undefined) {
    const sy = v.at(0, o.goal)[1];
    if (o.endZone !== false) g.append(svg('rect', { x: 0, y: 0, width: v.w, height: Math.max(0, sy), fill: '#ffffff', opacity: 0.12 }));
    g.append(across(o.goal, c.chalk, 3));
  }
  if (o.scrimmage !== false) g.append(across(0, c.los, 2.2));
  if (o.toGain !== undefined) g.append(across(o.toGain, c.first, 2.2));
  return g;
}

export interface Moment {
  play: Play;
  t: number;
  view: Tilt;
  pos: Map<string, [number, number]>;
  /** Whoever has the ball. */
  holder?: string;
}

export interface TiltedOptions {
  view: readonly [number, number, number, number];
  h: number;
  top?: number;
  bottom?: number;
  far?: number;
  /** The players whose paths matter most: drawn stronger than the rest. */
  trace: readonly string[];
  /** Ring the defender the play marks as the one to watch. Default true. */
  ring?: boolean;
  /** The players' size, 1 by default. */
  disc?: number;
  /** Laid over the play. */
  notes?: (m: Moment) => SVGElement[];
  /** Laid under the players. */
  under?: (m: Moment) => SVGElement[];
}

export const path = (v: Tilt, pts: readonly (readonly [number, number])[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${v.at(x, y).map((n) => n.toFixed(1)).join(' ')}`).join(' ');

/** A play on the tilted field, 400 units wide. */
export function tiltedScene(play: Play, c: BoardColors, o: TiltedOptions): Scene {
  const v = tilt(o.view, 400, o.h, o);
  const art = sheet(400, o.h, ...TURF);
  const size = o.disc ?? 1;
  const g = svg('g');
  art.svg.append(tiltedField(v, c, { toGain: play.toGain, goal: play.goal }), g);
  return {
    node: art.node,
    draw: (now, t) => {
      const pos = positions(now, t);
      const ball = ballAt(now, t);
      const m: Moment = { play: now, t, view: v, pos, holder: ball.holder };
      const start = t <= firstMoment(now);
      const parts: SVGElement[] = [...(o.under?.(m) ?? [])];
      // Gold only once he has it (or it is on its way), so the paths never give a read away.
      const thrown = now.ball[now.ball.length - 1]?.t ?? 0;
      const carrier = now.ball[now.ball.length - 1]?.to;
      // Everyone's assignment, whole; then, over it, the part he has run so far.
      for (const p of [...now.players].sort((a, b) => Number(o.trace.includes(a.id)) - Number(o.trace.includes(b.id)))) {
        const strong = o.trace.includes(p.id);
        const def = p.side === 'defense';
        const color = def ? mix(c.defense, '#ffffff', 0.5) : p.id === carrier && t >= thrown ? c.ball : c.chalk;
        const width = def ? 1.5 : strong ? 2.8 : 1.9;
        const draw = (pts: [number, number][], opacity: number, dash = 'none') => {
          if (pts.length > 1) parts.push(svg('path', { d: path(v, pts), fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': dash, opacity }));
        };
        if (!def) {
          const whole = walked(p.path, now.duration);
          draw(whole, start ? (strong ? 0.95 : 0.8) : strong ? 0.5 : 0.34);
          const end = tip(v, whole, endOf(p), color, width);
          if (end) parts.push(svg('g', { opacity: start || strong ? 0.95 : 0.55 }, end));
        }
        if (!start) draw(track(now).trail(p.id, t), def ? 0.8 : strong ? 0.95 : 0.7, def ? '3 4' : 'none');
      }
      const order = [...now.players].sort((p, q) => pos.get(q.id)![1] - pos.get(p.id)![1]);
      for (const p of order) {
        const [cx, cy] = v.at(...pos.get(p.id)!);
        const r = (8.4 + 1.6 * Math.min(1, v.scale(pos.get(p.id)![1]) / v.scale(o.view[2]))) * size;
        const ry = r * 0.84;
        const has = ball.holder === p.id && t > 0;
        const fill = p.side === 'offense' ? c.offense : c.defense;
        const watched = p.key && o.ring !== false;
        const ring = has ? c.ball : watched ? '#ffffff' : fade('#0f1420', 0.55);
        const tag = svg('text', { x: cx.toFixed(1), y: (cy + 3.7).toFixed(1), 'text-anchor': 'middle', fill: '#ffffff', 'font-weight': 700 });
        tag.style.cssText = `font:700 ${(p.label.length > 1 ? 9.6 : 11) * size}px Helvetica,Arial,sans-serif`;
        tag.textContent = p.label;
        parts.push(svg('g', { 'data-id': p.id },
          svg('ellipse', { cx: cx + 1.5, cy: cy + 5, rx: r + 1.5, ry: ry + 0.5, fill: '#101a20', opacity: 0.38 }),
          svg('ellipse', { cx, cy: cy + 2.6, rx: r, ry, fill: mix(fill, '#0f1020', 0.45) }),
          svg('ellipse', { cx, cy, rx: r, ry, fill, stroke: ring, 'stroke-width': has || watched ? 2.6 : 1 }),
          svg('path', { d: `M${cx - r * 0.72},${cy - ry * 0.45} A${r * 0.9},${ry * 0.9} 0 0 1 ${cx + r * 0.72},${cy - ry * 0.45}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.1, opacity: 0.4 }),
          tag));
        if (has) parts.push(football(cx + r, cy - r * 0.9));
      }
      if (ball.air) {
        // A pass rises and falls over its shadow.
        const move = [...now.ball].reverse().find((b) => b.t <= t)!;
        const k = (t - move.t) / (move.air || 1);
        const high = (move.air ?? 0) > 0.4 ? 3.2 * (move.air ?? 0) * 4 * k * (1 - k) : 0;
        const [sx, sy] = v.at(...ball.air);
        parts.push(svg('ellipse', { cx: sx, cy: sy, rx: 4, ry: 2, fill: '#101a20', opacity: 0.5 }), football(...v.at(ball.air[0], ball.air[1], high)));
      }
      redraw(g, ...parts, ...(o.notes?.(m) ?? []));
    },
  };
}

/** An arrowhead or a T-bar at the end of a path. */
function tip(v: Tilt, pts: [number, number][], kind: 'arrow' | 'block' | 'none', color: string, width: number): SVGElement | null {
  if (kind === 'none' || pts.length < 2) return null;
  const [x2, y2] = v.at(...pts[pts.length - 1]);
  // The heading over the last yard or so, since a path slows to a stop.
  let k = pts.length - 2;
  while (k > 0 && Math.hypot(v.at(...pts[k])[0] - x2, v.at(...pts[k])[1] - y2) < 7) k--;
  const [x1, y1] = v.at(...pts[k]);
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len];
  if (kind === 'block') return svg('path', { d: `M${x2 - uy * 6},${y2 + ux * 6} L${x2 + uy * 6},${y2 - ux * 6}`, stroke: color, 'stroke-width': width + 0.4, 'stroke-linecap': 'round' });
  return svg('path', { d: `M${x2 + ux * 4},${y2 + uy * 4} L${x2 - ux * 5 - uy * 5},${y2 - uy * 5 + ux * 5} L${x2 - ux * 5 + uy * 5},${y2 - uy * 5 - ux * 5} Z`, fill: color });
}

const football = (x: number, y: number) => svg('ellipse', { cx: x, cy: y, rx: 5, ry: 3.2, fill: '#8a4b22', stroke: '#ffffff', 'stroke-width': 1, transform: `rotate(-35 ${x} ${y})` });
