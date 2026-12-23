// Lesson 1: a crystal against a glass, as a still. The same atoms, silicon
// and oxygen, drawn flat, each silicon joined to three oxygens on the page
// (standing for the four it has in three dimensions), as Zachariasen drew
// glass in 1932. In the crystal every ring is made of six silicons. In the
// glass the bonds are as many and as long, but the rings come in several
// sizes, so no patch of the pattern is ever repeated. Each ring carries the
// number of silicons round it.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { PAPER, stillSheet } from '../../../../models/diagram-art/src/sheet';
import { words } from '../../../../models/diagram-art/src/type';
import { COL } from './kit';

const W = 400;
const H = 236;
type P = [number, number];
/** Atoms, and rings as lists of atoms in order. */
export interface Net { at: P[]; rings: number[][] }

/** The corners where three of the points' cells meet, joined into one ring round each point well inside the box: a network with three bonds to every atom. */
function cells(pts: readonly P[], inside: (p: P) => boolean): Net {
  const at: P[] = [];
  const corners: number[][] = pts.map(() => []);
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) > 90) continue;
    for (let k = j + 1; k < pts.length; k++) {
      const [[ax, ay], [bx, by], [cx, cy]] = [pts[i], pts[j], pts[k]];
      const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
      if (Math.abs(d) < 1e-6) continue;
      const [a2, b2, c2] = [ax * ax + ay * ay, bx * bx + by * by, cx * cx + cy * cy];
      const x = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
      const y = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
      const r = Math.hypot(ax - x, ay - y);
      if (r > 60 || pts.some((p, n) => n !== i && n !== j && n !== k && Math.hypot(p[0] - x, p[1] - y) < r - 1e-6)) continue;
      const n = at.push([x, y]) - 1;
      for (const m of [i, j, k]) corners[m].push(n);
    }
  }
  const rings = pts.map((p, i) => ({ p, c: corners[i] })).filter(({ p, c }) => inside(p) && c.length > 2)
    .map(({ p, c }) => [...c].sort((a, b) => Math.atan2(at[a][1] - p[1], at[a][0] - p[0]) - Math.atan2(at[b][1] - p[1], at[b][0] - p[0])));
  return { at, rings };
}

/** The pairs of atoms that are joined. */
export function bondsOf(net: Net): [number, number][] {
  const seen = new Map<string, [number, number]>();
  for (const r of net.rings) r.forEach((a, i) => {
    const b = r[(i + 1) % r.length];
    seen.set(a < b ? `${a},${b}` : `${b},${a}`, [a, b]);
  });
  return [...seen.values()];
}

/** A network in a box: `jumble` 0 for the crystal, about 0.5 for a glass. Bonds are eased to the length `b`. */
export function network(w: number, h: number, b: number, jumble: number, seed: number): Net {
  const rng = makeRng(seed);
  const dx = Math.sqrt(3) * b;
  const pts: P[] = [];
  for (let j = -2; j * 1.5 * b < h + 3 * b; j++) for (let i = -2; i * dx < w + 2 * dx; i++) {
    pts.push([i * dx + (j & 1 ? dx / 2 : 0) + (rng() - 0.5) * 2 * jumble * dx + 1e-4 * rng(), j * 1.5 * b + (rng() - 0.5) * 2 * jumble * dx + 1e-4 * rng()]);
  }
  const net = cells(pts, ([x, y]) => x > b * 0.7 && x < w - b * 0.7 && y > b * 0.7 && y < h - b * 0.7);
  const bonds = bondsOf(net);
  for (let step = 0; jumble && step < 260; step++) {
    const move = net.at.map((): P => [0, 0]);
    for (const [p, q] of bonds) {
      const [vx, vy] = [net.at[q][0] - net.at[p][0], net.at[q][1] - net.at[p][1]];
      const len = Math.hypot(vx, vy) || 1;
      const k = (0.2 * (len - b)) / len;
      move[p][0] += vx * k; move[p][1] += vy * k; move[q][0] -= vx * k; move[q][1] -= vy * k;
    }
    // Every ring is pushed open toward its regular shape.
    for (const r of net.rings) {
      const cx = r.reduce((s, a) => s + net.at[a][0], 0) / r.length;
      const cy = r.reduce((s, a) => s + net.at[a][1], 0) / r.length;
      const want = b / (2 * Math.sin(Math.PI / r.length));
      for (const a of r) {
        const [vx, vy] = [net.at[a][0] - cx, net.at[a][1] - cy];
        const len = Math.hypot(vx, vy) || 1;
        const k = (0.12 * (want - len)) / len;
        move[a][0] += vx * k; move[a][1] += vy * k;
      }
    }
    net.at.forEach((p, i) => { p[0] += move[i][0]; p[1] += move[i][1]; });
  }
  return net;
}

const RING: Record<number, string> = { 4: '#7b5ea0', 5: '#d98a3c', 6: '#9db4c8', 7: '#4f8f7c', 8: '#b0528a' };

function drawNet(net: Net, x0: number, y0: number): SVGElement[] {
  const at = net.at.map(([x, y]): P => [x0 + x, y0 + y]);
  const out: SVGElement[] = [];
  for (const r of net.rings) {
    out.push(svg('polygon', { points: r.map((a) => at[a].map((v) => v.toFixed(1)).join(',')).join(' '), fill: RING[r.length] ?? RING[8], opacity: r.length === 6 ? 0.28 : 0.55 }));
    const [cx, cy] = [0, 1].map((k) => r.reduce((s, a) => s + at[a][k], 0) / r.length);
    out.push(words(cx, cy + 4.5, `${r.length}`, { anchor: 'middle', edge: 'none', color: COL.ink }));
  }
  for (const [a, b] of bondsOf(net)) out.push(svg('line', { x1: at[a][0], y1: at[a][1], x2: at[b][0], y2: at[b][1], stroke: COL.strong, 'stroke-width': 1.8 }));
  for (const [a, b] of bondsOf(net)) out.push(svg('circle', { cx: (at[a][0] + at[b][0]) / 2, cy: (at[a][1] + at[b][1]) / 2, r: 3.6, fill: COL.oxygen }));
  for (const a of new Set(net.rings.flat())) out.push(svg('circle', { cx: at[a][0], cy: at[a][1], r: 4, fill: COL.silicon, stroke: '#fbf1dc', 'stroke-width': 0.8 }));
  return out;
}

export function orderStill(): { node: HTMLElement } {
  const art = stillSheet(W, H, PAPER);
  const plain = { as: 'note', edge: 'none', color: COL.ink } as const;
  art.svg.append(
    words(102, 20, 'Quartz, a crystal', { as: 'title', anchor: 'middle', edge: 'none', color: COL.ink }),
    words(298, 20, 'Obsidian, a glass', { as: 'title', anchor: 'middle', edge: 'none', color: COL.ink }),
    words(102, 37, 'every ring the same', { ...plain, anchor: 'middle' }),
    words(298, 37, 'rings of every size', { ...plain, anchor: 'middle' }),
    svg('line', { x1: 200, y1: 12, x2: 200, y2: 208, stroke: COL.grid, 'stroke-width': 1 }),
    ...drawNet(network(176, 160, 21, 0, 3), 14, 47),
    ...drawNet(network(176, 160, 21, 0.42, 8), 210, 47),
    svg('circle', { cx: 20, cy: 225, r: 4, fill: COL.silicon }), words(28, 229, 'silicon', plain),
    svg('circle', { cx: 82, cy: 225, r: 3.6, fill: COL.oxygen }), words(90, 229, 'oxygen', plain),
    words(390, 229, 'number: silicons in that ring', { ...plain, anchor: 'end' }),
  );
  return { node: art.node };
}
