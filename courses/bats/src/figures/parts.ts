// Pieces several of the course's figures are drawn with, in its look: a
// chart's ground, a key, wrapped words, a wavefront and a glowing dot in SVG,
// and the bat from the side, from above and as a small silhouette. The
// painted scenes have their own (approach-art, wire-room-art).

import { svg } from 'didactics/dom';
import { axes, type AxesOptions } from '../../../../models/diagram-art/src/axes';
import { COL } from './kit';
import { LOOK, NIGHT } from './look';

type P = readonly [number, number];
const n = (v: number) => v.toFixed(1);

/** A chart the reader reasons with, on either ground. */
export const chart = (o: AxesOptions) => axes(LOOK, o);

/** Words wrapped to about `chars` characters a line, from (x, y) down. */
export function para(x: number, y: number, text: string, chars: number, o: { dusk?: boolean; strong?: boolean; color?: string; anchor?: 'start' | 'middle' | 'end'; step?: number } = {}): SVGElement[] {
  const lines: string[] = [];
  let cur = '';
  for (const w of text.split(' ')) {
    if (cur && cur.length + 1 + w.length > chars) { lines.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) lines.push(cur);
  const say = o.dusk ? (o.strong ? LOOK.cream : LOOK.pale) : o.strong ? LOOK.ink : LOOK.soft;
  return lines.map((l, i) => say(x, y + i * (o.step ?? 15), l, { anchor: o.anchor, ...(o.color ? { color: o.color } : {}) }));
}

export interface KeyItem { text: string; color: string; as?: 'line' | 'dash' | 'dot' | 'ring' | 'box' }

/** A key in a row from (x, y): a mark as it looks on the chart, and its words. */
export function key(x: number, y: number, items: readonly KeyItem[], o: { dusk?: boolean; gap?: number } = {}): SVGElement[] {
  let at = x;
  return items.flatMap((it) => {
    const wide = it.as === 'dot' || it.as === 'ring' || it.as === 'box' ? 10 : 18;
    const mark = it.as === 'dot' ? svg('circle', { cx: at + 4.5, cy: y - 4, r: 4.4, fill: it.color })
      : it.as === 'ring' ? svg('circle', { cx: at + 4.5, cy: y - 4, r: 4, fill: 'none', stroke: it.color, 'stroke-width': 2 })
        : it.as === 'box' ? svg('rect', { x: at, y: y - 9, width: 10, height: 10, rx: 2, fill: it.color })
          : svg('path', { d: `M${n(at)},${y - 4} h18`, stroke: it.color, 'stroke-width': 2.6, ...(it.as === 'dash' ? { 'stroke-dasharray': '5 4' } : { 'stroke-linecap': 'round' }) });
    const t = (o.dusk ? LOOK.pale : LOOK.soft)(at + wide + 5, y, it.text);
    at += wide + 5 + it.text.length * 6.7 + (o.gap ?? 12);
    return [mark, t];
  });
}

/** An arc `r` out from (x, y), `half` either side of `dir` (radians). */
export const arc = (x: number, y: number, r: number, dir: number, half: number): string =>
  `M${n(x + r * Math.cos(dir - half))},${n(y + r * Math.sin(dir - half))}A${n(r)},${n(r)} 0 ${half > Math.PI / 2 ? 1 : 0} 1 ${n(x + r * Math.cos(dir + half))},${n(y + r * Math.sin(dir + half))}`;

/** A wavefront in SVG, as `wave` paints it: a bright edge, brightest straight ahead, with `tail` fainter lines behind. */
export function front(x: number, y: number, r: number, color: string, strength = 1, dir = 0, half = 0.8, tail = 2): SVGElement {
  const g = svg('g', { fill: 'none', stroke: color, 'stroke-linecap': 'round' });
  for (let i = 0; i <= tail; i++) {
    const at = r - i * 5.5;
    if (at < 2) break;
    for (const [part, a, w] of [[1, 0.42, 1.3], [0.68, 0.45, 1.8], [0.35, 0.55, 2.3]]) {
      g.append(svg('path', { d: arc(x, y, at, dir, half * part), 'stroke-width': w, 'stroke-opacity': Math.min(1, a * strength * [1, 0.5, 0.28][i]).toFixed(2) }));
    }
  }
  return g;
}

/** Light on a thing an echo comes from, in SVG. */
export const glowDot = (x: number, y: number, r: number, color: string, strength = 1): SVGElement =>
  svg('g', { fill: color }, ...([[3.4, 0.1], [2.2, 0.2], [1.5, 0.3], [1, 1]] as const).map(([k, a]) => svg('circle', { cx: n(x), cy: n(y), r: n(r * k), opacity: (a * strength).toFixed(2) })));

export interface BatStyle { dusk?: boolean; /** 0 wings down to 1 wings up. */ up?: number; left?: boolean }

/** A bat from the side, flying right (or left), its nose at (x, y) and 45 long at `k` 1. */
export function batSide(x: number, y: number, k = 1, o: BatStyle = {}): SVGElement {
  const [wing, far, body, bone] = o.dusk ? ['#c3adde', '#8a74ab', '#6b578a', '#f0e4fb'] : ['#93809f', '#6b5a7e', COL.bat, '#5d4d70'];
  const u = o.up ?? 0.9;
  const mid = (a: P, b: P): P => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  const one = (fill: string, dx: number, dy: number, s: number): SVGElement[] => {
    const at = (p: P): P => [-15 + dx + p[0] * s, 1 + dy + p[1] * s];
    const [sh, wr] = [at([2, -3]), at(mid([9, 19], [6, -27]))];
    const tips = ([[[14, 41], [10, -51]], [[-6, 40], [-9, -47]], [[-20, 29], [-24, -34]], [[-25, 17], [-29, -16]]] as const).map(([a, b]) => at(mid(a, b)));
    const edge = [...tips, at([-19, 5])];
    let d = `M${sh.map(n)}Q${n((sh[0] + wr[0]) / 2 + 4 * s)},${n((sh[1] + wr[1]) / 2)} ${wr.map(n)}Q${n(wr[0] + 3 * s)},${n((wr[1] + tips[0][1]) / 2)} ${tips[0].map(n)}`;
    for (let i = 1; i < edge.length; i++) {
      const [a, b] = [edge[i - 1], edge[i]];
      const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      d += `Q${n(m[0] + (wr[0] - m[0]) * 0.32)},${n(m[1] + (wr[1] - m[1]) * 0.32)} ${b.map(n)}`;
    }
    const bones = tips.map((q) => `M${wr.map(n)}Q${n((wr[0] + q[0]) / 2 + 2 * s)},${n((wr[1] + q[1]) / 2)} ${q.map(n)}`).join('');
    return [svg('path', { d: `${d}Z`, fill }), svg('path', { d: `M${sh.map(n)}L${wr.map(n)}${bones}`, fill: 'none', stroke: bone, 'stroke-width': 1.1 * s, opacity: 0.8 })];
  };
  return svg('g', { transform: `translate(${n(x)} ${n(y)}) scale(${((o.left ? -1 : 1) * k).toFixed(3)} ${k.toFixed(3)})` },
    ...one(far, 4, -2, 0.8),
    svg('path', { d: 'M-26,2L-41,6L-37,9.5L-27,8Z', fill: far }),
    svg('path', { d: 'M-31,4C-26,-5 -16,-7 -9,-5C-8,5 -18,11 -31,4Z', fill: body }),
    ...one(wing, 0, 0, 1),
    svg('path', { d: 'M-8.4,-4Q-9.6,-12 -5.2,-15.5Q-2.6,-9 -3.5,-4Z', fill: body }),
    svg('path', { d: 'M-12,-1C-11,-7 -5,-6.4 -3,-4Q0,-4 0.6,-1.3L-2,0.6L-1,2.6Q-5,5.4 -9,4.4Q-12,2 -12,-1Z', fill: body }),
    svg('circle', { cx: -4.6, cy: -1.9, r: 1, fill: '#fff3d6' }),
  );
}

/** A bat from above, flying toward `turn` (radians; 0 is right), its middle at (x, y) and 40 across at `k` 1. */
export function batAbove(x: number, y: number, k = 1, turn = 0, dusk = true): SVGElement {
  const [wing, bone, body] = dusk ? ['#c3adde', '#f3e9ff', '#4b3c62'] : ['#93809f', '#5d4d70', COL.bat];
  const half = (s: number) => svg('g', { transform: `scale(1 ${s})` },
    svg('path', { d: 'M5,1.5Q8,5 9,8.5Q9,13 4,17Q1.6,15.4 -6,15.5Q-5.6,12.4 -10.5,11Q-7.4,6 -9.5,3L-7,0Z', fill: wing }),
    svg('path', { d: 'M4,1.5Q8,5 9,8.5L4,17M9,8.5L-6,15.5M9,8.5L-10.5,11', fill: 'none', stroke: bone, 'stroke-width': 0.8 }));
  return svg('g', { transform: `translate(${n(x)} ${n(y)}) rotate(${n((turn * 180) / Math.PI)}) scale(${(k * 1.18).toFixed(2)})` },
    half(1), half(-1),
    svg('ellipse', { cx: -1, cy: 0, rx: 8.5, ry: 3.7, fill: body }), svg('ellipse', { cx: 8, cy: 0, rx: 4, ry: 3.2, fill: body }),
    svg('path', { d: 'M6,1.6L4.6,5.4L9,2.8ZM6,-1.6L4.6,-5.4L9,-2.8Z', fill: '#c9afe0' }));
}

/** A roosting bat, wings folded, hanging head down with its middle at (x, y). */
export const roosting = (x: number, y: number, k: number, fill: string, edge: string, w: number): SVGElement =>
  svg('path', { d: 'M0,-10 C6,-9 8,0 5,6 L5.4,12 L1.8,9.4 Q0,10.2 -1.8,9.4 L-5.4,12 L-5,6 C-8,0 -6,-9 0,-10 Z', transform: `translate(${x} ${y}) scale(${k})`, fill, stroke: edge, 'stroke-width': w / k, 'stroke-linejoin': 'round' });

/** A moth, wings spread, 30 across at `k` 1. */
export const mothTop = (x: number, y: number, k = 1, dusk = false): SVGElement => {
  const w = dusk ? NIGHT.moth : COL.moth;
  const side = (s: number) => svg('g', { transform: `scale(${s} 1)` },
    svg('path', { d: 'M0,1Q6,11 11,7Q12,1 0,-1Z', fill: dusk ? '#c98a3a' : '#a86f20' }),
    svg('path', { d: 'M0,-3Q7,-14 15.5,-11Q14.5,-1.5 0,2Z', fill: w }),
    svg('circle', { cx: 9, cy: -6, r: 1.7, fill: '#6a3c18', opacity: 0.6 }));
  return svg('g', { transform: `translate(${n(x)} ${n(y)}) scale(${k.toFixed(2)})` }, side(1), side(-1),
    svg('path', { d: 'M0.6,-5Q3,-9 6,-9.4M-0.6,-5Q-3,-9 -6,-9.4', fill: 'none', stroke: dusk ? '#ffe6b0' : COL.bat, 'stroke-width': 0.9 }),
    svg('ellipse', { cx: 0, cy: 0, rx: 2.3, ry: 6, fill: dusk ? '#fff0cc' : COL.bat }));
};

/**
 * Draws `children` in `g` as `redraw` does, but keeps the elements already
 * there and changes only what differs: for a picture drawn again every frame.
 */
export function redrawInPlace(g: Element, ...children: (Element | null)[]): void {
  const next = children.filter((c): c is Element => c !== null);
  next.forEach((to, i) => {
    const from = g.children[i];
    if (!from) { g.append(to); return; }
    if (from.tagName !== to.tagName || (!to.children.length !== !from.children.length)) { from.replaceWith(to); return; }
    for (const a of [...from.attributes]) if (!to.hasAttribute(a.name)) from.removeAttribute(a.name);
    for (const a of [...to.attributes]) if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value);
    if (to.children.length) redrawInPlace(from, ...to.children);
    else if (from.textContent !== to.textContent) from.textContent = to.textContent;
  });
  while (g.children.length > next.length) g.lastElementChild!.remove();
}

/** A tick for something done, a ring for something still to do. */
export const tick = (done: boolean): string => (done ? '✓' : '○');
