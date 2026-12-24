// A flood over real land, worked out in the open: shallow water on a coarse
// grid of the scablands' relief, pushed by the slope of its surface and held
// back by friction (the "local inertial" scheme that flood forecasters use;
// Bates, Horritt and Fewtrell, 2010). No page code here, so a test can run it.

import type { Relief } from 'didactics/maps';
import { cellSize, toCell } from 'didactics/maps';
import { inside } from './mapkit';

const G = 9.81;
/** Roughness of the ground (Manning's n): rock, gravel and torn-up soil under deep water. */
const N = 0.045;
/** Deep water carries waves as if it were this deep (meters), so that a time step can be longer; its own depth still sets how much it carries. */
const WAVE = 130;
/** Friction for each half meter of depth: n² over depth to the 7/3. */
const DRAG = Float32Array.from({ length: 1600 }, (_, i) => (G * N * N) / Math.max(0.25, i / 2) ** (7 / 3));
/** Water thinner than this (meters) counts as dry. */
export const DRY = 0.5;

/** The ice sheet's edge about 15,000 years ago, simplified: the Okanogan lobe across the Columbia, and the ice north of the river. */
export const ICE: readonly (readonly [number, number])[] = [
  [-120.6, 48.3], [-120.6, 47.86], [-120.1, 47.72], [-119.75, 47.62], [-119.42, 47.66], [-119.22, 47.8], [-119.06, 47.99], [-118.6, 48.06], [-118.2, 48.0], [-117.9, 48.02], [-117.0, 48.04], [-117.0, 48.3],
];

/** The ice's edge in the cells of a relief, worked out once for each: the land asks for the ice at every point. */
const edges = new WeakMap<Relief, [number, number][]>();
const edge = (r: Relief) => {
  let e = edges.get(r);
  if (!e) edges.set(r, (e = ICE.map(([lon, lat]) => toCell(r, lon, lat) as [number, number])));
  return e;
};

/** The top of the ice at a relief cell, meters, rising from its edge; null off the ice. */
export function iceTop(r: Relief, col: number, row: number): number | null {
  const poly = edge(r);
  if (!inside(col, row, poly)) return null;
  let near = Infinity;
  poly.forEach(([x1, y1], k) => {
    const [x2, y2] = poly[(k + 1) % poly.length];
    // The map's own edges are not the ice's.
    if ((x1 < 0 && x2 < 0) || (y1 < 0 && y2 < 0) || (x1 > r.width && x2 > r.width)) return;
    const u = Math.max(0, Math.min(1, ((col - x1) * (x2 - x1) + (row - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2)));
    near = Math.min(near, Math.hypot(col - x1 - u * (x2 - x1), row - y1 - u * (y2 - y1)));
  });
  return 780 + 90 * Math.sqrt(near);
}

/** The three great spillways, each told by a line across it (lon, lat to lon, lat). */
export const WAYS = [
  { name: 'Grand Coulee', at: [[-119.4, 47.62], [-119.12, 47.62]] },
  { name: 'Crab Creek', at: [[-118.95, 47.4], [-118.2, 47.4]] },
  { name: 'Cheney–Palouse', at: [[-118.1, 47.2], [-117.45, 47.2]] },
] as const;

export interface Flood {
  w: number;
  h: number;
  /** Relief cells to a grid cell. */
  step: number;
  /** Ground (with the ice on it), depth of water, and how hard the flood has scoured each cell. */
  ground: Float32Array;
  depth: Float32Array;
  scour: Float32Array;
  ice: Uint8Array;
  /** Water crossing each cell's east and south side, square meters a second. */
  qx: Float32Array;
  qy: Float32Array;
  /** Seconds since the flood began. */
  time: number;
  /** Run about `seconds` of flood with `flow` cubic meters a second coming in; gives up after `budget` milliseconds. */
  run: (seconds: number, flow: number, budget?: number) => void;
  /** Water through each of WAYS, cubic meters a second. */
  through: () => number[];
  /** The deepest water near Pasco, meters. */
  atPasco: () => number;
  /** Back to the lake behind the ice, with no flood yet. */
  reset: () => void;
}

/** Upper Grand Coulee, which the floods had yet to cut through the divide south of the Columbia. */
const COULEE = [[-119.12, 47.99], [-118.93, 47.97], [-119.02, 47.78], [-119.2, 47.66], [-119.36, 47.6], [-119.42, 47.7], [-119.25, 47.85]] as const;

export function makeFlood(r: Relief, o: { step?: number; cut?: boolean } = {}): Flood {
  const step = o.step ?? 4;
  const w = Math.floor(r.width / step);
  const h = Math.floor(r.height / step);
  const dx = cellSize(r) * step;
  const ground = new Float32Array(w * h);
  const ice = new Uint8Array(w * h);
  const icePoly = edge(r);
  const couleePoly = COULEE.map(([lon, lat]) => toCell(r, lon, lat));
  const block: number[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      block.length = 0;
      for (let b = 0; b < step; b++) for (let a = 0; a < step; a++) block.push(r.z[(y * step + b) * r.width + x * step + a]);
      block.sort((p, q) => p - q);
      // Toward the low side of the block, so that canyons narrower than a cell stay open.
      ground[y * w + x] = block[Math.floor(block.length * 0.3)];
      if (!o.cut && inside((x + 0.5) * step, (y + 0.5) * step, couleePoly)) ground[y * w + x] = Math.max(ground[y * w + x], 700);
      if (inside((x + 0.5) * step, (y + 0.5) * step, icePoly)) {
        ice[y * w + x] = 1;
        ground[y * w + x] += 700;
      }
    }
  // A wall round the map: water leaves only where it is let out.
  for (let i = 0; i < w * h; i++) if (i < w || i >= w * (h - 1) || i % w === 0 || i % w === w - 1) ground[i] = 3000;
  const cell = (lon: number, lat: number) => {
    const [c, row] = toCell(r, lon, lat);
    return [Math.max(1, Math.min(w - 2, Math.floor(c / step))), Math.max(1, Math.min(h - 2, Math.floor(row / step)))] as const;
  };
  const depth = new Float32Array(w * h);
  const scour = new Float32Array(w * h);
  const qx = new Float32Array(w * h);
  const qy = new Float32Array(w * h);

  // The flood comes in down the Spokane valley, at the map's east side.
  const [, ya] = cell(-117.22, 47.76);
  const [, yb] = cell(-117.22, 47.62);
  const doors: number[] = [];
  for (let y = ya; y <= yb; y++) if (ground[y * w + w - 2] < 700) doors.push(y * w + w - 2);
  // It leaves by the Columbia at Wallula Gap, just past the south side.
  const [xa, ys] = cell(-119.1, 46.1);
  const [xb] = cell(-118.85, 46.1);
  const gate: number[] = [];
  for (let x = xa; x <= xb; x++) if (ground[ys * w + x] < 250) gate.push(ys * w + x);

  const lake = () => {
    // Glacial Lake Columbia: the river ponded behind the ice, up to the sill of Grand Coulee.
    const level = o.cut ? SILL : 560;
    const [sx, sy] = cell(-118.0, 47.87);
    let low = sy * w + sx;
    for (let y = sy - 4; y <= sy + 4; y++) for (let x = sx - 4; x <= sx + 4; x++) if (ground[y * w + x] < ground[low]) low = y * w + x;
    const seen = new Uint8Array(w * h);
    const todo = [low];
    seen[low] = 1;
    while (todo.length) {
      const i = todo.pop()!;
      if (ground[i] >= level) continue;
      depth[i] = level - ground[i];
      const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !seen[j]) { seen[j] = 1; todo.push(j); }
    }
  };

  let deepest = 100;
  const tick = (dt: number, flow: number) => {
    const share = (flow * dt) / (dx * dx * doors.length);
    for (const i of doors) depth[i] += share;
    // Wallula Gap: about 3 km wide, passing water at the critical depth.
    if (gate.length) {
      let top = 0;
      for (const i of gate) top = Math.max(top, ground[i] + depth[i]);
      let floor = Infinity;
      for (const i of gate) floor = Math.min(floor, ground[i]);
      const out = 1.7 * 2600 * Math.max(0, top - floor) ** 1.5;
      let left = (out * dt) / (dx * dx);
      for (const i of gate) { const take = Math.min(depth[i], left / gate.length); depth[i] -= take; }
      left = 0;
    }
    const gdt = G * dt;
    for (let y = 1; y < h - 1; y++)
      for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
        const di = depth[i];
        const zi = ground[i];
        const si = zi + di;
        // East, then south.
        for (let k = 0; k < 2; k++) {
          const j = k ? i + w : i + 1;
          const dj = depth[j];
          const q = k ? qy : qx;
          if (di <= 0.01 && dj <= 0.01) { if (q[i]) q[i] = 0; continue; }
          const zj = ground[j];
          const sj = zj + dj;
          const hf = Math.max(si, sj) - Math.max(zi, zj);
          if (hf <= 0.01) { q[i] = 0; continue; }
          const was = q[i];
          // In deep water both the push and the drag are scaled down together, which leaves the steady flow as it was.
          const slow = hf > WAVE ? WAVE / hf : 1;
          let next = (was - gdt * hf * slow * ((sj - si) / dx)) / (1 + dt * slow * (was < 0 ? -was : was) * DRAG[hf * 2 | 0]);
          // Never faster than critical flow, as over a weir.
          const most = hf * Math.sqrt(G * hf);
          if (next > most) next = most;
          else if (next < -most) next = -most;
          q[i] = next;
        }
      }
    // No cell gives more than it holds: what leaves it is cut back to its water.
    const f = dt / dx;
    for (let y = 1; y < h - 1; y++)
      for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
        if (!depth[i]) continue;
        const [e, s, a, b] = [qx[i], qy[i], qx[i - 1], qy[i - w]];
        const out = ((e > 0 ? e : 0) + (s > 0 ? s : 0) - (a < 0 ? a : 0) - (b < 0 ? b : 0)) * f;
        if (out <= depth[i]) continue;
        const k = depth[i] / out;
        if (e > 0) qx[i] = e * k;
        if (s > 0) qy[i] = s * k;
        if (a < 0) qx[i - 1] = a * k;
        if (b < 0) qy[i - w] = b * k;
      }
    deepest = 20;
    for (let y = 1; y < h - 1; y++)
      for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
        const net = qx[i - 1] - qx[i] + qy[i - w] - qy[i];
        if (!net && !depth[i]) continue;
        const d = depth[i] + net * f;
        depth[i] = d > 0 ? d : 0;
        if (d > deepest) deepest = d;
        if (d > 2) {
          // Stream power, roughly: the pull of the water on its bed times its speed.
          const u = Math.hypot(qx[i] + qx[i - 1], qy[i] + qy[i - w]) / 2 / d;
          scour[i] += (u * u * u * dt) / 3.6e6;
        }
      }
  };

  const flood: Flood = {
    w, h, step, ground, depth, scour, ice, qx, qy, time: 0,
    run(seconds, flow, budget = 1e9) {
      const until = flood.time + seconds;
      const start = performance.now();
      while (flood.time < until - 0.01) {
        // Whole shares of what is left, so that no step is a sliver.
        const left = until - flood.time;
        const dt = left / Math.ceil((left * Math.sqrt(G * Math.min(WAVE, deepest))) / (0.65 * dx));
        tick(dt, flow);
        flood.time += dt;
        if (performance.now() - start > budget) break;
      }
    },
    through() {
      return WAYS.map(({ at }) => {
        const [x0, y0] = cell(at[0][0], at[0][1]);
        const [x1] = cell(at[1][0], at[1][1]);
        let sum = 0;
        for (let x = x0; x <= x1; x++) sum += Math.max(0, qy[y0 * w + x]) * dx;
        return sum;
      });
    },
    atPasco() {
      const [cx, cy] = cell(-119.1, 46.24);
      let most = 0;
      for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) most = Math.max(most, depth[y * w + x]);
      return most;
    },
    reset() {
      depth.fill(0);
      scour.fill(0);
      qx.fill(0);
      qy.fill(0);
      flood.time = 0;
      lake();
    },
  };
  flood.reset();
  return flood;
}

/** The lake's level behind the ice before the flood, meters above today's sea level: the floor of upper Grand Coulee. */
export const SILL = 470;
