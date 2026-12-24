// The valley floor of the meanders showpiece: for every spot, the year the
// river last left it, the ridge its last flood dropped there, and how deep a
// lake was left behind. The forest and the lakes follow from those three, so
// the picture is the river's own record. The pictures handed to the shader are
// bytes, four to a cell.

import { bends, course, field, flow, H, northWall, southWall, STEP, W, WIDTH, type Line } from './meanders-valley-river';

/** Cells to a drawing unit, and the grid. */
export const FINE = 1.25;
export const GW = W * FINE;
export const GH = H * FINE;
/** The shader learns how near the river is out to this many channel widths from its middle. */
export const SEEN = 0.8;
/** Years an oxbow lake of full depth takes to fill with mud and plants. */
export const FILL = 320;
/** The oldest ground in the picture, before the year 0 the figure opens on. */
export const DAWN = -3200;
/** Years to one color on the map. */
export const ERA = 250;

const rough = field(41);
const flood = field(57);

export interface Ground {
  line: Line;
  /** The year now. */
  year: number;
  /** Loops cut off inside the picture so far. */
  cuts: number;
  /** One step of the river, and what it does to the ground. How many loops in the picture were cut off. */
  step: (years?: number, mark?: boolean) => number;
  /** Put the river somewhere else at once; the old channel is left as standing water. */
  move: (to: Line) => void;
  /** [distance from the middle of the river, which side is the outer bank, flood ridge, lake] and [height of the treetops or hills, age of the trees, uneven tone, hills]. */
  look: () => { water: Uint8ClampedArray; land: Uint8ClampedArray };
  /** The year the river last ran over each cell. */
  left: Float32Array;
  lake: Float32Array;
  /** Hills, 0 to 1, where the river has not been. */
  hill: Float32Array;
}

/** How grown the trees are, 0 to 255, on ground this many years old. */
export const grown = (age: number) => 255 * (1 - Math.exp(-Math.max(0, age) / 260));

export function makeGround(line: Line, year: number): Ground {
  const n = GW * GH;
  const left = new Float32Array(n);
  const lake = new Float32Array(n);
  const ridge = new Uint8Array(n);
  const hill = new Float32Array(n);
  const near = new Uint8Array(n);
  const side = new Uint8Array(n);
  const best = new Float32Array(n);
  const water = new Uint8ClampedArray(n * 4);
  const land = new Uint8ClampedArray(n * 4);
  const trees = Uint8Array.from({ length: 2048 }, (_, a) => Math.round(110 * (1 - Math.exp(-a / 70))));
  const ages = Uint8Array.from({ length: 2048 }, (_, a) => Math.round(grown(a)));
  for (let j = 0, k = 0; j < GH; j++) for (let i = 0; i < GW; i++, k++) {
    const [x, y] = [i / FINE, j / FINE];
    const up = Math.max(northWall(x) - y, y - southWall(x));
    // Hills rise from the edge of the floor, cut by gullies that run down to it.
    if (up > 0) {
      const gully = 1 - Math.abs(rough(x / 15 + 0.25 * rough(x / 9, y / 9), y / 60));
      hill[k] = Math.min(1, (up / 34) * (0.62 + 0.6 * gully * gully) + 0.06 * rough(x / 5, y / 5));
    }
    left[k] = DAWN - 400 * (1 + rough(x / 40, y / 40));
    ridge[k] = 128 + 60 * rough(x / 30, y / 7);
    land[k * 4 + 2] = 128 + 80 * rough(x / 19, y / 19) + 40 * rough(x / 6, y / 6);
    land[k * 4 + 3] = hill[k] * 255;
  }

  /**
   * Lay a channel on the ground: `each` gets every cell within `reach` of it,
   * with the squared distance, the point of the channel, and the side.
   */
  const along = (l: Line, reach: number, each: (k: number, d2: number, i: number, over: number) => void) => {
    const [r2, box] = [reach * reach, reach * FINE];
    const { x, y } = l;
    for (let i = 1; i < x.length; i++) {
      const [ax, ay, bx, by] = [x[i - 1] * FINE, y[i - 1] * FINE, x[i] * FINE, y[i] * FINE];
      if ((ax < -box && bx < -box) || (ax > GW + box && bx > GW + box)) continue;
      const ux = bx - ax;
      const uy = by - ay;
      const l2 = ux * ux + uy * uy || 1e-6;
      const j1 = Math.min(GH - 1, Math.floor(Math.max(ay, by) + box));
      const b2 = r2 * FINE * FINE;
      for (let j = Math.max(0, Math.ceil(Math.min(ay, by) - box)); j <= j1; j++) {
        // Only the part of this row the channel can reach.
        const py = j - ay;
        const i1 = Math.min(GW - 1, Math.floor(Math.max(ax, bx) + box));
        for (let q = Math.max(0, Math.ceil(Math.min(ax, bx) - box)); q <= i1; q++) {
          const px = q - ax;
          let t = (px * ux + py * uy) / l2;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const dx = px - ux * t;
          const dy = py - uy * t;
          const d2 = dx * dx + dy * dy;
          if (d2 < b2) each(j * GW + q, d2 / (FINE * FINE), i, ux * py - uy * px);
        }
      }
    }
  };
  const HALF2 = (WIDTH / 2) ** 2;
  /** Standing water left in a channel the river no longer uses: deepest in the middle, plugged with sand at both ends. */
  const strand = (l: Line, plugged: boolean) => {
    const m = l.x.length;
    along(l, WIDTH * 0.52, (k, d2, i) => {
      const end = plugged ? Math.min(1, Math.min(i, m - i) / 9) : 1;
      const deep = (1 - 0.75 * (d2 / HALF2)) * end * (0.72 + 0.4 * rough(l.x[i] / 23, l.y[i] / 23 + 9));
      if (deep > lake[k]) lake[k] = deep;
    });
  };

  const g: Ground = {
    line, year, cuts: 0, left, lake, hill,
    step(years = STEP, mark = true) {
      const next = flow(g.line, g.year, years);
      g.year += years;
      const seen = next.loops.filter((o) => o.x.some((x, i) => x > 6 && x < W - 6 && o.y[i] > 0));
      for (const o of next.loops) strand(o, true);
      g.line = next.line;
      if (mark) wear();
      g.cuts += seen.length;
      return seen.length;
    },
    move(to) {
      strand(g.line, false);
      g.line = to;
      wear();
    },
    look() {
      sound();
      const now = g.year;
      for (let k = 0, o = 0; k < n; k++, o += 4) {
        const river = near[k] > 0 && near[k] < 128 / SEEN;
        let age = now - left[k];
        let pool = 0;
        if (lake[k] > 0) {
          pool = lake[k] - age / FILL;
          age -= lake[k] * FILL;
        }
        const a = age < 0 ? 0 : age > 2047 ? 2047 : age | 0;
        water[o] = near[k] || 255;
        water[o + 1] = side[k] || 128;
        water[o + 2] = ridge[k];
        water[o + 3] = pool > 0 ? pool * 255 : 0;
        land[o] = Math.min(255, (river || pool > 0.04 ? 0 : trees[a]) + hill[k] * 145);
        land[o + 1] = river ? 0 : ages[a];
      }
      return { water, land };
    },
  };
  /** The river as it lies now wipes out what was there. Big floods come unevenly, and each leaves a ridge on the inside of the bend. */
  function wear() {
    const bar = Math.round(128 + 118 * Math.max(-1, Math.min(1, 1.5 * flood(g.year / 13, 0.5))));
    along(g.line, WIDTH / 2, (k) => { left[k] = g.year; lake[k] = 0; ridge[k] = bar; });
  }
  /** How near the river each cell is, and on which side of it. */
  function sound() {
    near.fill(0);
    side.fill(0);
    best.fill(1e9);
    // The deep water lies a little downstream of each bend's sharpest point.
    let lag = 0;
    const deep = bends(g.line).map((v) => Math.max(-1, Math.min(1, (lag = lag * 0.8 + v * 0.2) * 3.4)));
    along(g.line, SEEN * WIDTH, (k, d2, i, over) => {
      if (d2 >= best[k]) return;
      best[k] = d2;
      const d = Math.sqrt(d2) / WIDTH;
      near[k] = Math.max(1, (d / SEEN) * 254);
      side[k] = Math.max(1, 128 - 127 * Math.min(1, 2 * d) * (over < 0 ? -1 : 1) * deep[i]);
    });
  }
  wear();
  return g;
}

/** The valley the figure opens on: a river that has crossed it for thousands of years and changed its course three times. Gives the ground as it stands every 40 years, so that the figure can show it being laid down. */
export function* oldValley(): Generator<Ground, Ground> {
  const g = makeGround(course([[0, 110], [200, 80], [400, 130]]), DAWN);
  const moves: [number, [number, number][]][] = [[-2300, [[0, 260], [180, 300], [400, 250]]], [-1600, [[0, 90], [150, 200], [400, 110]]], [-800, [[0, 200], [200, 250], [400, 180]]]];
  for (let i = 0; g.year < 0; i++) {
    if (moves.length && g.year >= moves[0][0]) g.move(course(moves.shift()![1]));
    g.step(4, i % 2 === 0);
    if (i % 10 === 0) yield g;
  }
  g.cuts = 0;
  return g;
}
