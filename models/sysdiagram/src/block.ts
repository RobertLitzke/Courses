// What a machine looks like: a small solid with a roof and a side, and one
// window for each request it can work on at once, lit while it works. A store
// is a drum, a balancer a ring the road runs through, and clients are two
// blocks with no windows. Drawn round (0, 0) from the colours a course gives,
// on a light ground or a dark one.

import { svg } from 'didactics/dom';
import { blend } from '../../diagram-art/src/tone';
import type { Kind } from './model';

export interface Skin {
  /** The drawing stands on a dark ground. */
  dark?: boolean;
  /** Words and outlines. */
  ink: string;
  /** The colour machines are made of; a kind with its own (`fill`) is made of that. */
  steel?: string;
  /** A lit window. */
  busy: string;
}

export interface Block {
  node: SVGGElement;
  /** How lit each window is, 0 to 1. */
  light: (lit: readonly number[]) => void;
}

const STEEL = '#5d7294';
/** How far a roof runs back for each unit of depth: right and up. */
const BACK = [0.8, -0.72] as const;

/** The faces of a block made of `steel`. */
export function faces(s: Skin, steel = s.steel ?? STEEL) {
  return s.dark
    ? { front: blend(steel, '#161f34', 0.42), side: blend(steel, '#0f1626', 0.7), top: blend(steel, '#dfe8f6', 0.16), line: blend(steel, '#e6eefb', 0.45), pane: '#141d31', wide: 0.9 }
    : { front: blend(steel, '#ffffff', 0.83), side: blend(steel, '#ffffff', 0.57), top: blend(steel, '#ffffff', 0.96), line: blend(steel, s.ink, steel === (s.steel ?? STEEL) ? 1 : 0.35), pane: blend(steel, '#ffffff', 0.52), wide: 1.3 };
}

/** Where `n` windows go on a front `w` by `h`, from its middle: up to three rows, as near square as they fit. */
export function panes(n: number, w: number, h: number): [x: number, y: number, w: number, h: number][] {
  if (n < 1) return [];
  const gap = 3.2;
  const plan = (rows: number) => {
    const cols = Math.ceil(n / rows);
    return { rows, cols, pw: Math.min(h * 0.62, (w - gap * (cols + 1)) / cols), ph: Math.min(h * 0.6, (h - gap * (rows + 1)) / rows) };
  };
  const best = [1, 2, 3].map(plan).reduce((a, b) => (Math.min(b.pw, b.ph) > Math.min(a.pw, a.ph) + 0.5 ? b : a));
  const { rows, cols, pw, ph } = best;
  const [gx, gy] = [(w - pw * cols) / (cols + 1), (h - ph * rows) / (rows + 1)];
  return Array.from({ length: n }, (_, i) => [-w / 2 + gx + (i % cols) * (pw + gx), -h / 2 + gy + Math.floor(i / cols) * (ph + gy), pw, ph]);
}

/** A machine of a kind, its front `w` by `h` round (0, 0). */
export function block(kind: Kind, w: number, h: number, windows: number, s: Skin, steel?: string): Block {
  const f = faces(s, steel);
  const g = svg('g', {}) as SVGGElement;
  const face = (d: string, fill: string) => svg('path', { d, fill, stroke: f.line, 'stroke-width': f.wide, 'stroke-linejoin': 'round' });
  const solid = (x: number, y: number, bw: number, bh: number, deep: number) => {
    const [dx, dy] = [deep * BACK[0], deep * BACK[1]];
    g.append(
      svg('path', { d: `M${x},${y + bh} h${bw} l${dx},${dy} h7 l${-dx},${-dy + 4} h${-bw - 7} Z`, fill: s.dark ? '#080c18' : s.ink, 'fill-opacity': s.dark ? 0.4 : 0.13 }),
      face(`M${x + bw},${y} l${dx},${dy} v${bh} l${-dx},${-dy} Z`, f.side),
      face(`M${x},${y} l${dx},${dy} h${bw} l${-dx},${-dy} Z`, f.top),
      face(`M${x},${y} h${bw} v${bh} h${-bw} Z`, f.front));
  };
  const [x, y] = [-w / 2, -h / 2];
  let shown = windows;
  switch (kind) {
    case 'client':
    case 'user':
      solid(x + 1, y + h * 0.1, w * 0.34, h * 0.9, 8);
      solid(x + w * 0.45, y + h * 0.32, w * 0.5, h * 0.68, 8);
      shown = 0;
      break;
    case 'lb':
    case 'dns': {
      const [a, b] = [Math.min(w / 2, 21), 9];
      const ring = (cy: number, k: number, fill: string) => svg('ellipse', { cx: 0, cy, rx: a * k, ry: b * k, fill, stroke: f.line, 'stroke-width': f.wide });
      g.append(ring(2.6, 1, f.side), ring(-1, 1, f.top), ring(-1, 0.6, s.dark ? '#141d31' : f.pane));
      shown = 0;
      break;
    }
    case 'db':
    case 'replica':
    case 'shard':
    case 'store': {
      const e = Math.min(6, w * 0.13);
      g.append(
        svg('ellipse', { cx: 4, cy: h / 2 + 2, rx: w / 2 + 3, ry: e, fill: s.dark ? '#080c18' : s.ink, 'fill-opacity': s.dark ? 0.4 : 0.13 }),
        face(`M${x},${y} v${h} a${w / 2},${e} 0 0 0 ${w},0 v${-h} Z`, f.front),
        svg('ellipse', { cx: 0, cy: y, rx: w / 2, ry: e, fill: f.top, stroke: f.line, 'stroke-width': f.wide }));
      break;
    }
    default:
      solid(x, y, w, h, 9);
  }
  const drum = ['db', 'replica', 'shard', 'store'].includes(kind);
  const glass = panes(shown, w, drum ? h - 5 : h).map(([px, py, pw, ph]) =>
    svg('rect', { x: px, y: py + (drum ? 4 : 0), width: pw, height: ph, fill: f.pane, stroke: f.line, 'stroke-width': s.dark ? 0.6 : 1 }));
  g.append(...glass);
  const was: number[] = [];
  return {
    node: g,
    light: (lit) => glass.forEach((p, i) => {
      const v = Math.round((lit[i] ?? 0) * 20) / 20;
      if (was[i] === v) return;
      was[i] = v;
      p.setAttribute('fill', blend(f.pane, s.dark ? s.busy : blend(s.busy, '#ffd36b', 0.35), v));
    }),
  };
}
