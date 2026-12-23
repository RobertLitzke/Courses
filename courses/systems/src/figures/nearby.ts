// Lesson M2, Finding the nearest car: cutting a map into cells (a fixed grid
// as geohash does, a quadtree, hexagons as H3 does) and how many drivers a
// search must look at in each; numbering cells along a Z-order or a Hilbert
// curve, and how many ranges of numbers a search becomes; and sharding the
// live positions by cell, with a busy city making one shard hot.

import { svg } from 'didactics/dom';
import { hexagon, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { liveDiagram, type LinkSpec, type PartSpec, type System } from './diagram';
import { COL, figure, named, pick, slider } from './kit';
import { deep, LIT, LOOK, TONE } from './look';

// ---------------------------------------------------------------------------
// Drivers on a 20 km square, and three ways to cut it into cells.

export interface Pt { x: number; y: number }

/** Side of the area, km. */
export const AREA = 20;

/** 320 drivers in a city centre and 80 spread over the country round it. */
export function drivers(seed = 4): Pt[] {
  const rng = makeRng(seed);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
  const out: Pt[] = [];
  while (out.length < 320) {
    const p = { x: 12.5 + gauss() * 1.6, y: 8 + gauss() * 1.6 };
    if (p.x > 0 && p.x < AREA && p.y > 0 && p.y < AREA) out.push(p);
  }
  for (let i = 0; i < 80; i++) out.push({ x: rng() * AREA, y: rng() * AREA });
  return out;
}

export interface Rect { x: number; y: number; w: number; h: number }

const circleHitsRect = (c: Pt, r: number, b: Rect) => {
  const dx = Math.max(b.x - c.x, 0, c.x - (b.x + b.w));
  const dy = Math.max(b.y - c.y, 0, c.y - (b.y + b.h));
  return dx * dx + dy * dy <= r * r;
};

/** The squares of a fixed grid of side `s` km that a circle touches. */
export function gridCells(c: Pt, r: number, s: number): Rect[] {
  const out: Rect[] = [];
  for (let i = Math.floor((c.x - r) / s); i <= Math.floor((c.x + r) / s); i++) {
    for (let j = Math.floor((c.y - r) / s); j <= Math.floor((c.y + r) / s); j++) {
      const b = { x: i * s, y: j * s, w: s, h: s };
      if (b.x >= 0 && b.y >= 0 && b.x < AREA && b.y < AREA && circleHitsRect(c, r, b)) out.push(b);
    }
  }
  return out;
}

/** The leaves of a quadtree over the area that splits any square holding more than `cap` drivers. */
export function quadtree(pts: readonly Pt[], cap: number): Rect[] {
  const leaves: Rect[] = [];
  const split = (b: Rect, inside: Pt[], depth: number) => {
    if (inside.length <= cap || depth >= 7) {
      leaves.push(b);
      return;
    }
    const h = b.w / 2;
    for (const [dx, dy] of [[0, 0], [h, 0], [0, h], [h, h]]) {
      const q = { x: b.x + dx, y: b.y + dy, w: h, h };
      split(q, inside.filter((p) => p.x >= q.x && p.x < q.x + h && p.y >= q.y && p.y < q.y + h), depth + 1);
    }
  };
  split({ x: 0, y: 0, w: AREA, h: AREA }, [...pts], 0);
  return leaves;
}

/** Centres of a pointy-topped hexagon grid with circumradius `R` km over the area. */
export function hexCentres(R: number): Pt[] {
  const out: Pt[] = [];
  const w = Math.sqrt(3) * R;
  const rowH = 1.5 * R;
  for (let row = 0; row * rowH <= AREA + R; row++) {
    for (let col = 0; col * w <= AREA + w; col++) out.push({ x: col * w + (row % 2 ? w / 2 : 0), y: row * rowH });
  }
  return out;
}

/** Which hexagon centre a point belongs to (the nearest). */
export const nearestCentre = (p: Pt, cs: readonly Pt[]) => cs.reduce((b, c, i) => ((c.x - p.x) ** 2 + (c.y - p.y) ** 2 < (cs[b].x - p.x) ** 2 + (cs[b].y - p.y) ** 2 ? i : b), 0);

export type Scheme = 'grid' | 'quad' | 'hex';

export interface Search {
  cells: number;
  /** Drivers in the cells scanned, and those truly within the radius. */
  scanned: number;
  found: number;
  /** Most drivers in any one cell of the scheme. */
  fullest: number;
}

/** A search for drivers within `r` km of `c`, cell by cell. `size` is the grid's or hexagon's size in km, or the quadtree's capacity. */
export function search(pts: readonly Pt[], scheme: Scheme, size: number, c: Pt, r: number): Search {
  const found = pts.filter((p) => (p.x - c.x) ** 2 + (p.y - c.y) ** 2 <= r * r).length;
  const inRect = (b: Rect) => pts.filter((p) => p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h).length;
  if (scheme === 'grid' || scheme === 'quad') {
    const all = scheme === 'grid' ? allGrid(size) : quadtree(pts, size);
    const hit = all.filter((b) => circleHitsRect(c, r, b));
    return { cells: hit.length, scanned: hit.reduce((s, b) => s + inRect(b), 0), found, fullest: Math.max(...all.map(inRect)) };
  }
  const cs = hexCentres(size);
  const owner = pts.map((p) => nearestCentre(p, cs));
  const counts = new Map<number, number>();
  for (const o of owner) counts.set(o, (counts.get(o) ?? 0) + 1);
  const hit = new Set(cs.map((h, i) => ((h.x - c.x) ** 2 + (h.y - c.y) ** 2 <= (r + size) ** 2 ? i : -1)).filter((i) => i >= 0));
  return { cells: hit.size, scanned: owner.filter((o) => hit.has(o)).length, found, fullest: Math.max(...counts.values()) };
}

const allGrid = (s: number): Rect[] => {
  const out: Rect[] = [];
  for (let i = 0; i * s < AREA - 1e-9; i++) for (let j = 0; j * s < AREA - 1e-9; j++) out.push({ x: i * s, y: j * s, w: s, h: s });
  return out;
};

const cellsFigure = figure(['all'], (_ctx, t) => {
  const W = 400;
  const PX = 18.8;
  const M = 12;
  const TOP = 30;
  const H = TOP + AREA * PX + 10;
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const g = svg('g');
  const pts = drivers();
  let scheme: Scheme = 'grid';
  let r = 1.5;
  let c: Pt = { x: 12.6, y: 8.2 };
  const tried = new Set<Scheme>();
  const X = (km: number) => M + km * PX;
  const Y = (km: number) => TOP + km * PX;
  const clip = 'nearby-cells-map';
  const map = svg('g', { 'clip-path': `url(#${clip})` });
  f.svg.append(svg('clipPath', { id: clip }, svg('rect', { x: M, y: TOP, width: AREA * PX, height: AREA * PX })), map, g);
  const sizeOf = () => (scheme === 'grid' ? 2.5 : scheme === 'quad' ? 12 : 1.4);
  const paint = () => {
    const size = sizeOf();
    const s = search(pts, scheme, size, c, r);
    const parts: SVGElement[] = [svg('rect', { x: M, y: TOP, width: AREA * PX, height: AREA * PX, fill: '#0f1830', 'fill-opacity': 0.55 })];
    // The cells a search must scan are lit; the rest are only their outlines.
    const cell = (hit: boolean) => ({ fill: hit ? LIT.request : 'none', 'fill-opacity': 0.26, stroke: hit ? LIT.request : TONE.pale, 'stroke-width': hit ? 1.3 : 0.8, 'stroke-opacity': hit ? 0.95 : 0.36 });
    const lit: SVGElement[] = [];
    if (scheme === 'hex') {
      for (const h of hexCentres(size)) {
        const hit = (h.x - c.x) ** 2 + (h.y - c.y) ** 2 <= (r + size) ** 2;
        if (h.x < -size || h.y < -size || h.x > AREA + size || h.y > AREA + size) continue;
        (hit ? lit : parts).push(hexagon(X(h.x), Y(h.y), size * PX, cell(hit), Math.PI / 6));
      }
    } else {
      for (const b of scheme === 'grid' ? allGrid(size) : quadtree(pts, size)) {
        const hit = circleHitsRect(c, r, b);
        (hit ? lit : parts).push(svg('rect', { x: X(b.x), y: Y(b.y), width: b.w * PX, height: b.h * PX, ...cell(hit) }));
      }
    }
    parts.push(...lit);
    for (const p of pts) {
      const inside = (p.x - c.x) ** 2 + (p.y - c.y) ** 2 <= r * r;
      parts.push(svg('circle', { cx: X(p.x).toFixed(1), cy: Y(p.y).toFixed(1), r: inside ? 2.9 : 2.1, fill: inside ? LIT.answer : TONE.cream, 'fill-opacity': inside ? 1 : 0.72 }));
    }
    parts.push(svg('circle', { cx: X(c.x), cy: Y(c.y), r: r * PX, fill: 'none', stroke: '#0f1830', 'stroke-width': 5, 'stroke-opacity': 0.6 }), svg('circle', { cx: X(c.x), cy: Y(c.y), r: r * PX, fill: 'none', stroke: LIT.answer, 'stroke-width': 2.4 }),
      svg('path', { d: `M${X(c.x)},${Y(c.y) - 7}v14m-7,-7h14`, stroke: '#0f1830', 'stroke-width': 5 }), svg('path', { d: `M${X(c.x)},${Y(c.y) - 7}v14m-7,-7h14`, stroke: LIT.request, 'stroke-width': 2.6 }));
    redraw(map, ...parts);
    // What was looked at against what was wanted, at the size of the numbers.
    const row: SVGElement[] = [svg('rect', { x: M, y: TOP, width: AREA * PX, height: AREA * PX, fill: 'none', stroke: TONE.pale, 'stroke-width': 1.3 })];
    row.push(LOOK.cream(M, 20, `${s.scanned} looked at`, { color: LIT.request }), LOOK.cream(140, 20, `${s.found} near enough`, { color: LIT.answer }), LOOK.pale(W - M, 20, '20 km square', { anchor: 'end' }));
    redraw(g, ...row);
    const name = scheme === 'grid' ? 'Fixed 2.5 km squares' : scheme === 'quad' ? 'Quadtree, split above 12 drivers' : 'Hexagons 2.8 km from corner to corner';
    f.readout.textContent = `${name}: ${s.cells} cells scanned, holding ${s.scanned} drivers, to find the ${s.found} within ${r} km. The fullest cell holds ${s.fullest}.`;
  };
  f.svg.addEventListener('click', (e) => {
    const box = f.svg.getBoundingClientRect();
    if (!box.width) return;
    const scale = W / box.width;
    const x = ((e.clientX - box.left) * scale - M) / PX;
    const y = ((e.clientY - box.top) * scale - TOP) / PX;
    if (x >= 0 && x <= AREA && y >= 0 && y <= AREA) {
      c = { x, y };
      paint();
    }
  });
  f.svg.style.cursor = 'crosshair';
  const schemes = named(pick(['Fixed grid', 'Quadtree', 'Hexagons'], 0, (i) => {
    scheme = (['grid', 'quad', 'hex'] as const)[i];
    tried.add(scheme);
    paint();
    if (tried.size === 3) t.done();
  }), 'Cells:');
  tried.add('grid');
  const radius = slider('Search radius', 0.5, 4, 0.5, r, (v) => `${v} km`, (v) => { r = v; paint(); }, 'request');
  f.controls.append(schemes.node, radius.node);
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// Numbering cells along a curve.

/** The Z-order (Morton) number of cell (x, y): the bits of x and y interleaved, as geohash does. */
export function zOrder(x: number, y: number, bits: number): number {
  let d = 0;
  for (let i = bits - 1; i >= 0; i--) d = d * 4 + ((y >> i) & 1) * 2 + ((x >> i) & 1);
  return d;
}

/** The Hilbert curve number of cell (x, y) on an n × n grid (n a power of two). */
export function hilbert(n: number, x: number, y: number): number {
  let d = 0;
  for (let s = n / 2; s >= 1; s /= 2) {
    const rx = (x & s) > 0 ? 1 : 0;
    const ry = (y & s) > 0 ? 1 : 0;
    d += s * s * ((3 * rx) ^ ry);
    if (ry === 0) {
      if (rx === 1) {
        x = s - 1 - x;
        y = s - 1 - y;
      }
      [x, y] = [y, x];
    }
  }
  return d;
}

/** How many runs of consecutive numbers a set of cell numbers makes: the range scans a sorted store needs. */
export function runs(ids: readonly number[]): number {
  const s = [...ids].sort((a, b) => a - b);
  let n = s.length ? 1 : 0;
  for (let i = 1; i < s.length; i++) if (s[i] !== s[i - 1] + 1) n++;
  return n;
}

/** The ranges a k × k query at (qx, qy) needs on an n × n grid, for each curve. */
export function queryRanges(n: number, qx: number, qy: number, k: number): { z: number; hilbert: number } {
  const bits = Math.log2(n);
  const zs: number[] = [];
  const hs: number[] = [];
  for (let x = qx; x < qx + k; x++) for (let y = qy; y < qy + k; y++) {
    zs.push(zOrder(x, y, bits));
    hs.push(hilbert(n, x, y));
  }
  return { z: runs(zs), hilbert: runs(hs) };
}

const curveFigure = figure(['hilbert'], (_ctx, t) => {
  const N = 8;
  const K = 3;
  const C = 35;
  const f = LOOK.frame(400, N * C + 24, 4);
  const g = svg('g');
  f.svg.append(g);
  let curve: 'z' | 'h' = 'z';
  let qx = 2;
  let qy = 1;
  const x0 = 12;
  const y0 = 12;
  const paint = () => {
    const parts: SVGElement[] = [];
    const num = (x: number, y: number) => (curve === 'z' ? zOrder(x, y, 3) : hilbert(N, x, y));
    const at: Pt[] = new Array(N * N);
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) at[num(x, y)] = { x: x0 + x * C + C / 2, y: y0 + y * C + C / 2 };
    const inQ = (x: number, y: number) => x >= qx && x < qx + K && y >= qy && y < qy + K;
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) {
      parts.push(svg('rect', { x: x0 + x * C, y: y0 + y * C, width: C, height: C, fill: inQ(x, y) ? '#cfe0f2' : '#f7fafc', stroke: TONE.ink, 'stroke-width': 0.8, 'stroke-opacity': 0.2 }));
    }
    const ids: number[] = [];
    for (let x = qx; x < qx + K; x++) for (let y = qy; y < qy + K; y++) ids.push(num(x, y));
    const groups: number[][] = [];
    for (const v of ids.sort((a, b) => a - b)) {
      const last = groups[groups.length - 1];
      if (last && v === last[last.length - 1] + 1) last.push(v);
      else groups.push([v]);
    }
    const path = (from: number, to: number) => at.slice(from, to + 1).map((p) => `${p.x},${p.y}`).join('L');
    parts.push(svg('path', { d: `M${path(0, 63)}`, fill: 'none', stroke: COL.data, 'stroke-width': 1.5, 'stroke-opacity': 0.55, 'stroke-linejoin': 'round' }));
    // The stretches of the curve the search reads, each one scan.
    for (const gr of groups) {
      const p = at[gr[0]];
      parts.push(gr.length > 1 ? svg('path', { d: `M${path(gr[0], gr[gr.length - 1])}`, fill: 'none', stroke: '#93bfe9', 'stroke-width': 18, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }) : svg('circle', { cx: p.x, cy: p.y, r: 9, fill: '#93bfe9' }));
    }
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) {
      const on = inQ(x, y);
      parts.push(LOOK.ink(x0 + x * C + C / 2, y0 + y * C + C / 2 + 4.5, String(num(x, y)), { as: on ? 'name' : 'note', anchor: 'middle', color: on ? deep('request') : TONE.soft, edge: on ? 'none' : '#f7fafc' }));
    }
    parts.push(svg('rect', { x: x0 + qx * C, y: y0 + qy * C, width: K * C, height: K * C, fill: 'none', stroke: COL.request, 'stroke-width': 2.4 }));
    const sx = x0 + N * C + 14;
    parts.push(LOOK.ink(sx, 36, String(groups.length), { as: 'figure', color: deep('request') }), LOOK.ink(sx, 54, groups.length > 1 ? 'range scans' : 'range scan'));
    groups.forEach((gr, i) => parts.push(LOOK.ink(sx, 78 + i * 19, gr.length > 1 ? `${gr[0]} to ${gr[gr.length - 1]}` : `${gr[0]}`, { as: 'note', color: deep('request') })));
    redraw(g, ...parts);
    f.readout.textContent = `${curve === 'z' ? 'Z-order (as geohash numbers its cells)' : 'Hilbert curve (as S2 numbers its cells)'}: the 9 cells around the search make ${groups.length} run${groups.length > 1 ? 's' : ''} of consecutive numbers, so a store sorted by cell number answers with ${groups.length} range scan${groups.length > 1 ? 's' : ''}.`;
    if (curve === 'h') t.done();
  };
  const curves = named(pick(['Z-order', 'Hilbert'], 0, (i) => { curve = i ? 'h' : 'z'; paint(); }), 'Curve:');
  const across = slider('Search across', 0, N - K, 1, qx, (v) => `${v}`, (v) => { qx = v; paint(); }, 'request');
  const down = slider('Search down', 0, N - K, 1, qy, (v) => `${v}`, (v) => { qy = v; paint(); }, 'request');
  f.controls.append(curves.node, across.node, down.node);
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// Sharding the live positions by cell.

const SHARDS = 4;

const shardParts = (rps: number, fine: boolean): PartSpec[] => [
  { id: 'phones', kind: 'client', label: 'Driver apps', x: 40, y: 134, rps: rps / SCALE, keys: fine ? 400 : 40, skew: fine ? 0.5 : 1.3, timeoutMs: 1500 * SCALE },
  { id: 'router', kind: 'lb', label: 'By cell', x: 138, y: 134, policy: { type: 'hash' } },
  ...Array.from({ length: SHARDS }, (_, i): PartSpec => ({ id: `s${i}`, kind: 'shard', label: `Shard ${i + 1}`, x: 272, y: 44 + i * 62, serviceMs: 8 * SCALE, servers: 2 })),
];

const shardLinks = (): LinkSpec[] => [
  { from: 'phones', to: 'router', ms: 40 },
  ...Array.from({ length: SHARDS }, (_, i): LinkSpec => ({ from: 'router', to: `s${i}`, ms: 60 })),
];
/** The drawing runs at an eighth of the real rate, with work that takes eight times as long. */
const SCALE = 8;

const shardsFigure = figure(['split'], (ctx, t) => {
  let rps = 300;
  let fine = false;
  /** When each shard finished its last updates. */
  const served = new Map<string, number[]>();
  const spec = () => ({ parts: shardParts(rps, fine), links: shardLinks(), seed: 5 });
  const SPAN = 3000;
  let clock = SPAN;
  const rate = (id: string, now: number) => {
    const at = (served.get(id) ?? []).filter((x) => x > now - SPAN);
    served.set(id, at);
    return (at.length / (Math.min(SPAN, Math.max(1, now)) / 1000)) * SCALE;
  };
  /** Two at a time, 8 ms each: the most a shard can do in a second. */
  const MOST = 250;
  const d = liveDiagram(ctx, spec(), {
    w: 400, h: 276, lines: 4, warm: SPAN,
    names: (p) => (p.kind === 'shard' ? 'right' : 'below'),
    sub: (p) => {
      if (p.kind !== 'shard') return undefined;
      const v = rate(p.id, clock);
      return { text: `${Math.round(v / 10) * 10} a second`, color: v > 0.85 * MOST || p.waiting.length > 6 ? LIT.busy : TONE.pale };
    },
    mark: (m) => (m.what === 'request' ? LIT.write : undefined),
    onBuild: (sys: System) => {
      served.clear();
      clock = SPAN;
      sys.hooks.serve = (p, _call, now) => { if (p.kind === 'shard') (served.get(p.id) ?? served.set(p.id, []).get(p.id)!).push(now); };
    },
    onFrame: (sys) => {
      clock = sys.now;
      const all = Array.from({ length: SHARDS }, (_, i) => rate(`s${i}`, sys.now));
      const top = Math.max(...all);
      const total = all.reduce((a, b) => a + b, 0) || 1;
      const line = Math.max(...Array.from({ length: SHARDS }, (_, i) => sys.part(`s${i}`).waiting.length));
      d.f.readout.textContent = `${fine ? 'Smaller cells where drivers are dense' : 'One cell size everywhere, so the city centre is a few cells'}. The busiest shard takes ${Math.round((top / total) * 100)}% of the updates${top > 0.85 * MOST || line > 6 ? `, close to the ${MOST} a second it can do, with ${line} waiting` : ''}; an even split would be 25%.`;
    },
  });
  const rebuild = () => d.rebuild(spec());
  const check = () => { if (fine && rps >= 400) t.done(); };
  const load = slider('Updates a second', 100, 600, 50, rps, (v) => `${v}`, (v) => { rps = v; d.sys.setRate('phones', v / SCALE); d.skip(SPAN / 2); check(); }, 'write');
  const cells = named(pick(['One size', 'Smaller where busy'], 0, (i) => { fine = i === 1; rebuild(); check(); }), 'Cells:');
  d.f.controls.append(load.node, cells.node);
  return d.f.node;
});

export const FIGS = {
  'nearby-cells': cellsFigure,
  'nearby-curve': curveFigure,
  'nearby-shards': shardsFigure,
};
