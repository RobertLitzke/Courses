// The look of Systems at Scale: a city's machinery at night, and the engineer's drawing of it by day.
//
// 1. Dark ground (dusk): slate blue. For systems that are running, with requests moving through them.
// 2. Light ground (paper): pale blueprint blue-gray. For charts, architecture drawings and timelines.
// 3. The material is the block: a machine is a small solid with a roof and a side, and it has one window for
//    each request it can work on at once. A window is lit while it works, so how busy a machine is can be seen.
// 4. A request is a light: blue going out, green coming back answered, red with a cross turned away. Waiting, it is
//    amber and stands in a marked place outside the machine, so a queue is a crowd that can be counted.
//    On paper a moving request is a `packet`: 17 wide, pointed the way it goes, one lane out and one back,
//    moved by `traffic` at about 280 units a second with a trail behind it (Rob: small fast dots are not legible, and
//    slow jittery ones do not convey motion).
// 5. Lines: 1.3 for outlines, 2.6 for a curve the reader follows, 1 and faint for grid lines. Solid for a real link or
//    curve, dashed for a level to compare with. Corners are square, and streets and wires run straight.
// 6. Colors are COL's. LIT has the same colors, lighter, for the dark ground. Amber is only ever load and waiting.
// 7. A marquee is the town seen from above at night, readers at the top and data nearest. Nothing glows but work and requests.
// 8. Avoid: scenery, lit windows that mean nothing, words inside a machine, lines crossing at a slant, more than one glow a machine.

import { svg } from 'didactics/dom';
import { line, polyline, type P } from 'didactics/draw';
import { look } from '../../../../models/diagram-art/src/look';
import { courier } from '../../../../models/diagram-art/src/lines';
import { fade, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { COL, tint, type ColorKey } from './kit';

/** What a machine or a person types: code, a key, a path. In fixed-width letters, which run wide: 50 of them cross a drawing. */
export function code(x: number, y: number, text: string, o: { color?: string; bold?: boolean; anchor?: 'start' | 'middle' | 'end' } = {}): SVGElement {
  const t = LOOK.ink(x, y, text, { color: o.color ?? TONE.ink, anchor: o.anchor });
  t.style.cssText = `font:${o.bold ? 700 : 500} calc(12px * var(--type, 1)) ui-monospace, Menlo, Consolas, monospace; white-space: pre`;
  return t;
}

/** A palette color for words and thin lines on paper. */
export const deep = (key: ColorKey): string => LOOK.deep(COL[key]);
/** A sheet laid on the paper for a table or a list to stand on. */
export const card = (x: number, y: number, w: number, h: number, key: ColorKey = 'soft'): SVGElement =>
  svg('rect', { x, y, width: w, height: h, fill: '#f7fafc', 'fill-opacity': 0.8, stroke: COL[key], 'stroke-width': 1.3 });

/** The inks as colors, for lines and fills (LOOK.ink and the rest write words). */
export const TONE = { ink: '#1d2a3d', soft: '#4c5d73', cream: '#eef3fa', pale: '#b4c3d8' } as const;
export const LOOK = look({ paper: ['#e9f0f5', '#d7e2eb'], dusk: ['#1b2942', '#2a3b57'], grain: 0.36, ...TONE });

/** COL's colors as light: the same meanings on the dark ground. */
export const LIT = { request: '#7dbdff', answer: '#7ee2b0', error: '#ff8a78', busy: '#ffbf5a', data: '#a99be8', cache: '#6fd6d8', leader: '#e39bd2', write: '#f0a27e' } as const;
export type LitKey = keyof typeof LIT;

/** How far a block's roof runs back: right and up, for each unit of depth. */
const BACK = [0.8, -0.72] as const;

export interface Block {
  /** The front's corner and size, and how deep the block is. */
  x: number; y: number; w: number; h: number; deep?: number;
  /** For each window, how lit it is, 0 to 1. */
  windows?: readonly number[];
  /** The block's own color: slate unless it means something (data, a cache, a leader). */
  color?: string;
}

/** Where the windows go on a block's front: one for each request it works on at once. */
function panes({ x, y, w, h, windows = [] }: Block): [number, number, number, number][] {
  const n = windows.length;
  const pw = Math.min(h * 0.62, (w - 5 * (n + 1)) / Math.max(1, n));
  const gap = (w - pw * n) / (n + 1);
  return windows.map((_, i) => [x + gap + i * (pw + gap), y + h * 0.2, pw, h * 0.56]);
}

/** A machine on the light ground, drawn in line with pale faces. */
export function machine(b: Block): SVGElement {
  const { x, y, w, h, deep = 12, color = TONE.ink } = b;
  const [dx, dy] = [deep * BACK[0], deep * BACK[1]];
  const face = (d: string, fill: string) => svg('path', { d, fill, stroke: color, 'stroke-width': 1.3, 'stroke-linejoin': 'round' });
  return svg('g', {},
    svg('path', { d: `M${x},${y + h} h${w} l${dx},${dy} h9 l${-dx},${-dy + 5} h${-w - 9} Z`, fill: tint(TONE.ink, 0.13) }),
    face(`M${x + w},${y} l${dx},${dy} v${h} l${-dx},${-dy} Z`, '#b9c9d8'),
    face(`M${x},${y} l${dx},${dy} h${w} l${-dx},${-dy} Z`, '#f8fbfd'),
    face(`M${x},${y} h${w} v${h} h${-w} Z`, '#e3ebf2'),
    ...panes(b).map(([px, py, pw, ph], i) => svg('rect', { x: px, y: py, width: pw, height: ph, fill: b.windows![i] > 0.5 ? '#f3b13f' : '#b4c4d3', stroke: color, 'stroke-width': 1 })));
}

/** A request on the light ground. One turned away carries a cross, so it does not lean on color alone. */
export function lamp(x: number, y: number, what: LitKey, r = 3.6): SVGElement {
  const dot = svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r, fill: COL[what], stroke: '#ffffff', 'stroke-width': 1 });
  const k = r * 0.5;
  return what !== 'error' ? dot : svg('g', {}, dot, svg('path', { d: `M${x - k},${y - k} l${2 * k},${2 * k} m0,${-2 * k} l${-2 * k},${2 * k}`, stroke: '#ffffff', 'stroke-width': 1.3 }));
}

/** A request the eye can follow across the light ground: pointed the way it goes, or square while it waits. */
export const packet = (x: number, y: number, what: LitKey, way: 1 | 0 | -1): SVGElement => courier(x, y, COL[what], way);

export interface PlotSpec {
  x: number; y: number; w: number; h: number;
  xs: readonly (readonly [at: number, name: string])[];
  ys: readonly (readonly [at: number, name: string])[];
  /** Data to 0..1 along each axis. */
  fx: (v: number) => number;
  fy: (v: number) => number;
}

/** A chart's ground on paper: faint level lines, a firm floor, names in the course's voices. Curves are clipped to nothing: keep the data in range. */
export function plot(o: PlotSpec) {
  const X = (v: number) => o.x + o.fx(v) * o.w;
  const Y = (v: number) => o.y + (1 - o.fy(v)) * o.h;
  const floor = o.y + o.h;
  const at = (pts: readonly P[]): P[] => pts.map(([a, b]) => [X(a), Y(b)]);
  return {
    X, Y,
    ground: [
      svg('rect', { x: o.x, y: o.y, width: o.w, height: o.h, fill: '#f7fafc', opacity: 0.7 }),
      ...o.ys.flatMap(([v, name]) => [line(o.x, Y(v), o.x + o.w, Y(v), tint(TONE.ink, 0.14), 1), LOOK.soft(o.x - 6, Y(v) + 4, name, { anchor: 'end' })]),
      ...o.xs.flatMap(([v, name]) => [line(X(v), floor, X(v), floor + 5, TONE.ink, 1.3), LOOK.soft(X(v), floor + 18, name, { anchor: 'middle' })]),
      line(o.x, floor, o.x + o.w, floor, TONE.ink, 1.3),
    ],
    curve: (pts: readonly P[], color: string, wide = 2.6, dash = '') => polyline(at(pts), color, wide, { 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...(dash ? { 'stroke-dasharray': dash } : {}) }),
    /** The space between two runs of points, tinted. */
    between: (top: readonly P[], low: readonly P[], color: string, alpha = 0.16) => svg('path', { d: `M${[...at(top), ...at(low).reverse()].map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' L')} Z`, fill: tint(color, alpha) }),
  };
}

// ---- The same things as light, on a canvas (diagram-art/stage), for marquees.

/** A machine on the dark ground. Paint it each frame its windows change; `drum` gives a round store, for a database. */
export function tower(c: Ctx, b: Block & { drum?: boolean }): void {
  const { x, y, w, h, deep = 10, color = '#5d7294', drum } = b;
  const [dx, dy] = [deep * BACK[0], deep * BACK[1]];
  const front = ramp(c, 0, y, 0, y + h, [[0, mix(color, '#1a2438', 0.32)], [1, mix(color, '#131b2c', 0.62)]]);
  c.fillStyle = 'rgba(8, 12, 24, 0.4)';
  c.beginPath();
  if (drum) {
    c.ellipse(x + w / 2 + 5, y + h + 2, w / 2 + 5, deep * 0.8, 0, 0, 7);
    c.fill();
    c.fillStyle = front;
    c.beginPath(); c.ellipse(x + w / 2, y + h, w / 2, deep * 0.55, 0, 0, Math.PI); c.lineTo(x, y); c.lineTo(x + w, y); c.closePath(); c.fill();
    c.fillStyle = mix(color, '#dfe8f6', 0.12);
    c.beginPath(); c.ellipse(x + w / 2, y, w / 2, deep * 0.55, 0, 0, 7); c.fill();
    c.strokeStyle = fade('#e6eefb', 0.35); c.lineWidth = 0.8; c.stroke();
    // The hoops round the store.
    c.strokeStyle = 'rgba(14, 20, 36, 0.4)'; c.lineWidth = 1;
    for (const k of [0.1, 0.9]) { c.beginPath(); c.ellipse(x + w / 2, y + h * k, w / 2, deep * 0.55, 0, 0.02, Math.PI - 0.02); c.stroke(); }
  } else {
    c.moveTo(x - 2, y + h); c.lineTo(x + w, y + h); c.lineTo(x + w + dx + 4, y + h + dy); c.lineTo(x + w + dx + 6, y + h + dy + 6); c.lineTo(x + w, y + h + 4); c.lineTo(x - 2, y + h + 4);
    c.fill();
    c.fillStyle = front; c.fillRect(x, y, w, h);
    c.fillStyle = mix(color, '#0f1626', 0.72);
    c.beginPath(); c.moveTo(x + w, y); c.lineTo(x + w + dx, y + dy); c.lineTo(x + w + dx, y + h + dy); c.lineTo(x + w, y + h); c.fill();
    c.fillStyle = mix(color, '#dfe8f6', 0.12);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx, y + dy); c.lineTo(x + w + dx, y + dy); c.lineTo(x + w, y); c.fill();
    c.strokeStyle = fade('#e6eefb', 0.3); c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w + dx, y + dy); c.stroke();
  }
  panes(b).forEach(([px, py, pw, ph], i) => {
    const lit = b.windows![i];
    c.fillStyle = mix('#18233a', LIT.busy, lit);
    c.fillRect(px, py, pw, ph);
    if (lit > 0.05) {
      c.fillStyle = ramp(c, 0, py, 0, py + ph, [[0, fade('#fff3cf', 0)], [1, fade('#fff3cf', 0.75 * lit)]]);
      c.fillRect(px, py, pw, ph);
    }
    c.strokeStyle = 'rgba(10, 15, 28, 0.7)'; c.lineWidth = 1; c.strokeRect(px, py, pw, ph);
  });
}

/** A request on its way on a canvas, the same pointed mark as `traffic` draws: `tail` runs back along its road from where it is now. */
export function streak(c: Ctx, tail: readonly (readonly [number, number])[], dx: number, dy: number, color: string, k = 0.8): void {
  const [x, y] = tail[0];
  c.strokeStyle = fade(color, 0.42); c.lineWidth = 7 * k; c.lineCap = 'butt'; c.lineJoin = 'round';
  c.beginPath(); tail.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke();
  c.beginPath();
  ([[-7.5, -5], [3, -5], [8.5, 0], [3, 5], [-7.5, 5]] as const).forEach(([a, b], i) => {
    const [px, py] = [x + (a * dx - b * dy) * k, y + (a * dy + b * dx) * k];
    if (i) c.lineTo(px, py); else c.moveTo(px, py);
  });
  c.closePath();
  c.fillStyle = color; c.fill();
  c.strokeStyle = '#0f1830'; c.lineWidth = 1; c.stroke();
}

const sprites = new Map<string, HTMLCanvasElement>();
/** A small light with its halo, painted once for each color and copied in, so hundreds are cheap. */
export function spark(c: Ctx, x: number, y: number, what: LitKey, r = 2.2): void {
  let s = sprites.get(what);
  if (!s) {
    s = document.createElement('canvas');
    s.width = s.height = 64;
    const g = s.getContext('2d')!;
    const halo = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [at, a] of [[0, 0.75], [0.35, 0.34], [0.65, 0.09], [1, 0]]) halo.addColorStop(at, fade(LIT[what], a));
    g.fillStyle = halo; g.fillRect(0, 0, 64, 64);
    g.fillStyle = mix(LIT[what], '#ffffff', 0.25); g.beginPath(); g.arc(32, 32, 9.4, 0, 7); g.fill();
    sprites.set(what, s);
  }
  const k = r * 3.4;
  c.drawImage(s, x - k, y - k, 2 * k, 2 * k);
}
