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
import { DEFAULT_VIEW, HALF_WIDTH, HASH, positions, type BoardColors, type DrawOptions } from './draw';
import { track } from './motion';
import { ballAt, endOf, firstMoment, walked, withVariant, type Play } from './play';

/** What draws a play in place of the flat board. */
export interface Scene {
  node: HTMLElement;
  /** While the reader has a call to make, `options` holds the play each way it can go: every path is drawn, none marked as the one that runs. */
  draw: (play: Play, t: number, options?: readonly Play[]) => void;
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
export function tiltedField(v: Tilt, c: BoardColors, o: { toGain?: number; goal?: number; ownGoal?: number; endZone?: boolean; scrimmage?: boolean; hash?: Play['hash']; lines?: boolean } = {}): SVGElement {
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
  if (o.ownGoal !== undefined) {
    const sy = v.at(0, o.ownGoal)[1];
    if (sy < v.h) g.append(svg('rect', { x: 0, y: sy, width: v.w, height: v.h - sy, fill: '#ffffff', opacity: 0.12 }), across(o.ownGoal, c.chalk, 3));
  }
  if (o.lines) {
    // The hash marks and sidelines, for telling how far across the field a man is.
    const mid = o.hash === 'left' ? HASH : o.hash === 'right' ? -HASH : 0;
    const [far, near] = [v.from(0, 0)[1], v.from(0, v.h)[1]];
    const [y0, y1] = [Math.ceil(near), Math.floor(far)];
    let ticks = '';
    for (let y = y0; y <= y1; y++) if (y % 5 && !(o.goal !== undefined && y > o.goal) && !(o.ownGoal !== undefined && y < o.ownGoal)) for (const hx of [mid - HASH, mid + HASH]) ticks += `M${v.at(hx - 0.25, y).map((n) => n.toFixed(1)).join(' ')}L${v.at(hx + 0.25, y).map((n) => n.toFixed(1)).join(' ')}`;
    g.append(svg('path', { d: ticks, stroke: c.chalk, 'stroke-width': 1.1, 'stroke-opacity': 0.5, fill: 'none' }));
    for (const side of [-1, 1]) {
      const x = mid + side * HALF_WIDTH;
      const [a, b] = [v.at(x, near), v.at(x, far)];
      if ((side < 0 ? Math.max(a[0], b[0]) <= 0 : Math.min(a[0], b[0]) >= v.w)) continue;
      const edge = side < 0 ? -40 : v.w + 40;
      g.append(svg('path', { d: `M${a.join(' ')}L${b.join(' ')}L${edge} 0L${edge} ${v.h}Z`, fill: '#15211f', opacity: 0.45 }), svg('path', { d: `M${a.join(' ')}L${b.join(' ')}`, stroke: c.chalk, 'stroke-width': 3 }));
    }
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
  /** Hash marks and sidelines. */
  lines?: boolean;
  /** Follow the ball with the camera, showing this much of the field (yards wide, yards deep), with a map of the whole of `view` beside it. */
  follow?: readonly [number, number];
  /** Once the ball is away from the snap, keep these players in the picture in place of the ball. */
  watch?: readonly string[];
  /** Zones, man coverage, open grass and rings for a still board, read each time it is drawn. */
  marks?: () => DrawOptions;
  /** Laid under the players. */
  under?: (m: Moment) => SVGElement[];
}

export const path = (v: Tilt, pts: readonly (readonly [number, number])[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${v.at(x, y).map((n) => n.toFixed(1)).join(' ')}`).join(' ');

/** A play on the tilted field, 400 units wide. */
export function tiltedScene(play: Play, c: BoardColors, o: TiltedOptions): Scene {
  // With a moving camera, the map has a strip of its own at the right, so it never covers a player.
  const wide = o.follow ? 400 - STRIP : 400;
  let v = tilt(o.view, wide, o.h, o);
  const art = sheet(400, o.h, ...TURF);
  const size = o.disc ?? 1;
  const g = svg('g');
  const field = () => tiltedField(v, c, { toGain: play.toGain, goal: play.goal, ownGoal: play.ownGoal, hash: play.hash, lines: o.lines });
  const ground = svg('g');
  redraw(ground, field());
  art.svg.append(ground, g);
  return {
    node: art.node,
    draw: (now, t, options) => {
      if (o.follow) {
        v = tilt(windowAt(now, t, o.view, o.follow, o.watch), wide, o.h, o);
        redraw(ground, field());
      }
      const pos = positions(now, t);
      const ball = ballAt(now, t);
      const m: Moment = { play: now, t, view: v, pos, holder: ball.holder };
      const start = t <= firstMoment(now);
      const marks = o.marks?.() ?? {};
      const parts: SVGElement[] = [...(o.under?.(m) ?? [])];
      for (const z of marks.zones ?? []) parts.push(svg('path', { d: `${path(v, z)}Z`, fill: c.defense, 'fill-opacity': 0.2, stroke: mix(c.defense, '#ffffff', 0.4), 'stroke-opacity': 0.9, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }));
      for (const [x, y, hw, hh] of marks.space ?? []) {
        const [cx, cy] = v.at(x, y);
        parts.push(svg('ellipse', { cx, cy, rx: hw * v.scale(y), ry: Math.abs(v.at(x, y - hh)[1] - v.at(x, y + hh)[1]) / 2, fill: c.space, 'fill-opacity': 0.42, stroke: c.space, 'stroke-width': 2 }));
      }
      // Gold only once he has it (or it is on its way), so the paths never give a read away.
      const thrown = now.ball[now.ball.length - 1]?.t ?? 0;
      const carrier = now.ball[now.ball.length - 1]?.to;
      // Everyone's assignment, whole; then, over it, the part he has run so far.
      for (const p of [...now.players].sort((a, b) => Number(o.trace.includes(a.id)) - Number(o.trace.includes(b.id)))) {
        const strong = !options && o.trace.includes(p.id);
        const def = p.side === 'defense';
        const color = def ? mix(p.key && o.ring !== false ? c.key : c.defense, '#ffffff', 0.5) : p.id === carrier && t >= thrown && !start && !options ? c.ball : c.chalk;
        const width = def ? 1.5 : strong ? 2.8 : options ? 2.1 : 1.9;
        const draw = (pts: [number, number][], opacity: number, dash = 'none') => {
          if (pts.length > 1) parts.push(svg('path', { d: path(v, pts), fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': dash, opacity }));
        };
        if (!def) {
          // One path, or each way he may go, in one stroke so that the shared part is no heavier.
          const ways = (options ?? [now]).map((x) => x.players.find((q) => q.id === p.id)!).filter((q, i, all) => all.findIndex((r) => endOf(r) === endOf(q) && JSON.stringify(r.path) === JSON.stringify(q.path)) === i);
          const lines = ways.map((q) => inside(v, walked(q.path, planEnd(options?.find((x) => x.players.includes(q)) ?? now, q.id))));
          const d = lines.filter((l) => l.length > 1).map((l) => path(v, l)).join('');
          if (d) parts.push(svg('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: start ? (strong || options ? 0.95 : 0.8) : strong || options ? 0.5 : 0.34 }));
          ways.forEach((q, i) => {
            const end = tip(v, lines[i], endOf(q), color, width);
            if (end) parts.push(svg('g', { opacity: start || strong || options ? 0.95 : 0.55 }, end));
          });
        }
        if (!start) draw(track(now).trail(p.id, t), def ? 0.8 : strong ? 0.95 : 0.7, def ? '3 4' : 'none');
      }
      for (const [a, b] of marks.links ?? []) {
        const [pa, pb] = [pos.get(a), pos.get(b)];
        if (pa && pb) parts.push(svg('path', { d: path(v, [pa, pb]), stroke: mix(c.defense, '#ffffff', 0.55), 'stroke-width': 2, 'stroke-dasharray': '5 4', fill: 'none' }));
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
        parts.push(svg('g', { class: `pb-player pb-${p.side}`, 'data-id': p.id },
          ...(marks.ringed?.includes(p.id) ? [svg('ellipse', { cx, cy, rx: r + 4, ry: ry + 4, fill: 'none', stroke: c.ball, 'stroke-width': 2 })] : []),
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
      redraw(g, ...parts, ...(o.follow ? map(now, t, pos, c, o, v, options) : []), ...(o.notes?.(m) ?? []));
    },
  };
}

/** When a player's planned path ends: a receiver's at the catch, since what he runs after it is not planned. */
function planEnd(play: Play, id: string): number {
  const last = play.ball[play.ball.length - 1];
  return last && last.to === id && (last.air ?? 0) > 0.3 && last.t > 0.6 ? last.t + last.air! : play.duration;
}

/** A path up to where it leaves the top or the sides of the picture, so that its arrowhead can always be seen. */
function inside(v: Tilt, pts: [number, number][]): [number, number][] {
  const out = pts.findIndex(([x, y]) => { const [px, py] = v.at(x, y); return py < 9 || px < 4 || px > v.w - 4; });
  return out > 1 ? pts.slice(0, out) : pts;
}

/** Where the ball is, in the air or in someone's hands. */
function ballSpot(play: Play, t: number): [number, number] {
  const b = ballAt(play, t);
  return b.air ?? track(play).at(b.holder ?? play.ball[0]?.to ?? play.players[0].id, t);
}

/** The part of the field in view as the camera follows the ball, never past the edges of the whole view. */
function windowAt(play: Play, t: number, view: TiltedOptions['view'], [wide, deep]: readonly [number, number], watch?: readonly string[]): [number, number, number, number] {
  const t0 = firstMoment(play);
  // Averaged over a second and a half, so a snap or a throw never jerks the picture.
  let [x, y, n, wider] = [0, 0, 0, 0];
  for (let k = -5; k <= 5; k++) {
    const s = Math.max(t0, Math.min(play.duration, t + k * 0.15));
    let [bx, by] = ballSpot(play, s);
    let room = 1;
    const pass = play.ball.find((b) => (b.air ?? 0) > 0.3 && b.t > 0.2 && s >= b.t && s <= b.t + b.air!);
    if (watch && s > 1) {
      const at = watch.map((id) => track(play).at(id, s));
      [bx, by] = [0, 1].map((i) => at.reduce((a, p) => a + p[i], 0) / at.length);
    } else if (pass) {
      // Both men in the picture while the ball is between them.
      const [a, b] = [ballSpot(play, pass.t - 0.01), ballSpot(play, pass.t + pass.air!)];
      room = Math.max((Math.abs(a[0] - b[0]) + 8) / wide, (Math.abs(a[1] - b[1]) + 10) / deep);
      if (room < 1.7) [bx, by] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    }
    x += bx; y += by; wider += Math.max(1, Math.min(1.7, room)); n++;
  }
  const most = Math.min((view[1] - view[0]) / wide, (view[3] - view[2]) / deep);
  const grow = Math.min(wider / n, most);
  wide *= grow;
  deep *= grow;
  const fit = (c: number, half: number, lo: number, hi: number) => Math.max(lo + half, Math.min(hi - half, c));
  const cx = fit(x / n, wide / 2, view[0], view[1]);
  const cy = fit(y / n + deep * 0.12, deep / 2, view[2], view[3]);
  return [cx - wide / 2, cx + wide / 2, cy - deep / 2, cy + deep / 2];
}

/** How much of the picture's right side the map of the whole field takes. */
const STRIP = 84;

/** The whole field at the side: everyone as a dot, the ball's path so far, and the part the camera shows. */
function map(play: Play, t: number, pos: Map<string, [number, number]>, c: BoardColors, o: TiltedOptions, v: Tilt, options?: readonly Play[]): SVGElement[] {
  const [x0, x1, y0, y1] = o.view;
  const k = Math.min((o.h - 34) / (y1 - y0), (STRIP - 14) / (x1 - x0));
  const [w, tall] = [(x1 - x0) * k, (y1 - y0) * k];
  const [left, top] = [400 - STRIP / 2 - w / 2, 22];
  const at = ([x, y]: readonly [number, number]) => [left + (x - x0) * k, top + (y1 - y) * k] as const;
  const across = (y: number, color: string, width: number) => svg('line', { x1: left, x2: left + w, y1: at([0, y])[1], y2: at([0, y])[1], stroke: color, 'stroke-width': width });
  const title = svg('text', { x: 400 - STRIP / 2, y: 15, 'text-anchor': 'middle', fill: '#ffffff', opacity: 0.85 });
  title.style.cssText = 'font:600 11px Helvetica,Arial,sans-serif';
  title.textContent = 'whole field';
  const out: SVGElement[] = [svg('rect', { x: 400 - STRIP, y: 0, width: STRIP, height: o.h, fill: '#1a2a30' }), title, svg('rect', { x: left, y: top, width: w, height: tall, fill: '#35564f' })];
  for (let y = Math.ceil(y0 / 10) * 10; y < y1; y += 10) out.push(across(y, 'rgba(255,255,255,0.22)', 0.7));
  if (play.goal !== undefined && play.goal < y1) out.push(across(play.goal, c.chalk, 1.6));
  if (play.ownGoal !== undefined && play.ownGoal > y0) out.push(across(play.ownGoal, c.chalk, 1.6));
  out.push(across(0, c.los, 1.2));
  // Everyone's planned path, faint, since the moving picture shows only part of it.
  let plans = '';
  for (const p of play.players) if (p.side === 'offense') for (const x of options ?? [play]) plans += `M${walked(x.players.find((q) => q.id === p.id)!.path, planEnd(x, p.id)).filter((_, i, all) => i % 4 === 0 || i === all.length - 1).map((q) => at(q).map((k) => k.toFixed(1)).join(' ')).join('L')}`;
  out.push(svg('path', { d: plans, fill: 'none', stroke: '#ffffff', 'stroke-width': 0.8, opacity: 0.5 }));
  const spots: string[] = [];
  const t0 = firstMoment(play);
  for (let s = t0; s <= t + 1e-6; s += 0.1) spots.push(at(ballSpot(play, s)).map((n) => n.toFixed(1)).join(' '));
  if (spots.length > 1) out.push(svg('path', { d: `M${spots.join('L')}`, fill: 'none', stroke: c.ball, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }));
  for (const p of play.players) {
    const [cx, cy] = at(pos.get(p.id)!);
    out.push(svg('circle', { cx, cy, r: 2, fill: p.side === 'offense' ? '#7fa6ff' : '#ff8a7c' }));
  }
  const [bx, by] = at(ballSpot(play, t));
  out.push(svg('circle', { cx: bx, cy: by, r: 2.6, fill: c.ball, stroke: '#ffffff', 'stroke-width': 0.8 }));
  const [far, near] = [v.from(200, 0)[1], v.from(200, v.h)[1]];
  const [a, b] = [at([Math.max(x0, v.from(0, v.h)[0]), Math.min(y1, far)]), at([Math.min(x1, v.from(v.w, v.h)[0]), Math.max(y0, near)])];
  out.push(svg('rect', { x: a[0], y: a[1], width: b[0] - a[0], height: b[1] - a[1], fill: 'none', stroke: '#ffffff', 'stroke-width': 1, opacity: 0.8 }));
  return out;
}

/** Any play from nearly overhead, sized for a phone: its own view, the ball's receivers drawn strongest, and a camera on plays that run a long way. */
export function playScene(play: Play, c: BoardColors, o: Partial<TiltedOptions> & { space?: DrawOptions['space'] } = {}): Scene {
  const view = play.view ?? DEFAULT_VIEW;
  const [wide, deep] = [view[1] - view[0], view[3] - view[2]];
  const full = (deep / wide) * 400;
  const follow: TiltedOptions['follow'] = full > 575 ? [Math.min(wide, 34), Math.min(wide, 34) * 0.97] : undefined;
  const shown = follow ? follow[0] : wide;
  const every = [play, ...(play.variants ?? []).map((x) => withVariant(play, x.id))];
  const got = [...new Set(every.flatMap((p) => p.ball.slice(1).map((b) => b.to)).filter((x): x is string => Boolean(x)))];
  return tiltedScene(play, c, {
    view, follow, h: follow ? 312 : Math.round(Math.max(232, Math.min(336, full * 0.9))), far: 0.9, lines: true, trace: got, disc: Math.max(0.86, Math.min(1.15, (follow ? 400 - STRIP : 400) / shown / 12.5)),
    marks: () => ({ space: o.space }),
    ...o,
  });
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
