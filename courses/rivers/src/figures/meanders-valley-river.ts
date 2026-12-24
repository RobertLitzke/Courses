// The river of the meanders showpiece: a line that moves by one rule. Each
// point of the bank gives way in proportion to the bend of the river there and
// just upstream (Howard and Knutson 1984, after Ikeda, Parker and Sawai 1981):
//
//   rate = K · (−c + 2.5 · c̄),  c = width ÷ radius of the bend,
//
// where c̄ is c averaged over the channel upstream, fading with distance as
// e^(−s/REACH). The minus and the lag together give the loops their spacing
// and carry them down the valley; nothing here says how long a loop should be.
// Left out: discharge, slope, tougher clay in old channels, and chutes.

import { makeRng } from 'didactics/rng';

/** The picture's size and the channel's width, in drawing units. The river is 50 m wide, so a unit is about 7 m. */
export const W = 400;
export const H = 372;
export const WIDTH = 7;
export const METERS = 50 / WIDTH;
/** The river is worked out this far past each side of the picture, so its bends arrive already grown. */
const BEFORE = 170;
const AFTER = 90;
const DS = WIDTH / 2;
/** Years to a step. */
export const STEP = 2;
/** Channel widths over which the pull of an upstream bend fades to a third: depth ÷ (2 × friction), for a river 1.5 m deep with friction 0.0088. */
export const REACH = 1.7;
/** Widths a year for a rate of 1. A grown bend then moves about a meter a year. */
const K = 0.09;

export interface Line { x: number[]; y: number[] }

/** Smooth noise over a plane, about −1 to 1. */
export function field(seed: number): (x: number, y: number) => number {
  const rng = makeRng(seed);
  const t = Float32Array.from({ length: 65536 }, () => rng() * 2 - 1);
  const at = (x: number, y: number) => t[((y & 255) << 8) | (x & 255)];
  return (x, y) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [x - i, y - j];
    const [a, b] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)];
    const top = at(i, j) + (at(i + 1, j) - at(i, j)) * a;
    return top + (at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * a - top) * b;
  };
}

const rough = field(5);
/** Where the flat valley floor ends, above and below, at `x`. */
export const northWall = (x: number) => 40 + 13 * rough(x / 74, 0.5) + 5 * rough(x / 21, 3.5);
export const southWall = (x: number) => H - 32 + 11 * rough(x / 82, 7.5) + 5 * rough(x / 23, 9.5);

const soft = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
/** How readily the ground gives way: a little uneven on the valley floor, hardly at all in the hills. */
const bank = field(11);
export function gives(x: number, y: number): number {
  const room = Math.min(y - northWall(x), southWall(x) - y) - WIDTH * 0.5;
  return (0.03 + 0.97 * soft(room / 24)) * (1 + 0.3 * bank(x / 26, y / 26));
}

const seeds = field(23);

/** Width over radius at every point, positive turning one way and negative the other. */
export function bends({ x, y }: Line): number[] {
  const n = x.length;
  const c = new Array<number>(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const [ax, ay, bx, by] = [x[i] - x[i - 1], y[i] - y[i - 1], x[i + 1] - x[i], y[i + 1] - y[i]];
    c[i] = (WIDTH * Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) / Math.max(1e-6, 0.5 * (Math.hypot(ax, ay) + Math.hypot(bx, by)));
  }
  for (let pass = 0; pass < 2; pass++) for (let i = 1, was = c[0]; i < n - 1; i++) { const here = c[i]; c[i] = (was + 2 * here + c[i + 1]) / 4; was = here; }
  return c;
}

/** The pull on the outer bank at every point: the bend's own, turned about, and 2.5 times the average upstream. */
export function pull(line: Line, year = 0): number[] {
  const c = bends(line);
  let up = 0;
  return c.map((v, i) => {
    const s = i ? Math.hypot(line.x[i] - line.x[i - 1], line.y[i] - line.y[i - 1]) : DS;
    // A fallen tree or a gravel bar sets the water a little to one side: the small unevenness every bend starts from.
    const here = v + 0.012 * seeds(i * 0.31, year / 60);
    const keep = Math.exp(-s / (REACH * WIDTH));
    up = up * keep + here * (1 - keep);
    return -here + 2.5 * up;
  });
}

/** Points about half a channel width apart. */
function spaced({ x, y }: Line): Line {
  const [nx, ny] = [[x[0]], [y[0]]];
  for (let i = 1; i < x.length; i++) {
    const m = nx.length - 1;
    const d = Math.hypot(x[i] - nx[m], y[i] - ny[m]);
    if (d < DS * 0.55 && i < x.length - 1) continue;
    if (d > DS * 1.5) {
      // Halfway, on the curve through the neighbors.
      const [a, b] = [Math.max(0, m - 1), Math.min(x.length - 1, i + 1)];
      const parts = d > DS * 3 ? Math.ceil(d / DS) : 2;
      for (let p = 1; p < parts; p++) {
        const k = p / parts;
        const bow = parts === 2 ? 1 / 16 : 0;
        nx.push(nx[m] + (x[i] - nx[m]) * k + bow * (nx[m] + x[i] - nx[a] - x[b]));
        ny.push(ny[m] + (y[i] - ny[m]) * k + bow * (ny[m] + y[i] - ny[a] - y[b]));
      }
    }
    nx.push(x[i]);
    ny.push(y[i]);
  }
  return { x: nx, y: ny };
}

/** Where a loop has closed on itself the river takes the short way: the line without it, and every loop cut off. */
export function cutNecks(line: Line, near = WIDTH * 1.25): { line: Line; loops: Line[] } {
  let { x, y } = line;
  const loops: Line[] = [];
  const gap = Math.ceil((4.5 * WIDTH) / DS);
  const grid = new Map<number, number[]>();
  const key = (i: number, j: number) => (i + 500) * 4096 + j + 500;
  for (let i = 0; i < x.length; i++) {
    const [cx, cy] = [Math.floor(x[i] / near), Math.floor(y[i] / near)];
    let to = -1;
    for (let a = cx - 1; a <= cx + 1; a++) for (let b = cy - 1; b <= cy + 1; b++) {
      for (const j of grid.get(key(a, b)) ?? []) if (i - j > gap && (to < 0 || j < to) && Math.hypot(x[i] - x[j], y[i] - y[j]) < near) to = j;
    }
    if (to >= 0) {
      loops.push({ x: x.slice(to, i + 1), y: y.slice(to, i + 1) });
      x = [...x.slice(0, to + 1), ...x.slice(i)];
      y = [...y.slice(0, to + 1), ...y.slice(i)];
      grid.clear();
      i = -1;
      continue;
    }
    const k = key(cx, cy);
    const list = grid.get(k);
    if (list) list.push(i);
    else grid.set(k, [i]);
  }
  return { line: { x, y }, loops };
}

/** `STEP` years on, or as many as `years`. */
export function flow(line: Line, year: number, years = STEP): { line: Line; loops: Line[] } {
  const { x, y } = line;
  const n = x.length;
  const p = pull(line, year);
  const [nx, ny] = [x.slice(), y.slice()];
  for (let i = 1; i < n - 1; i++) {
    const [tx, ty] = [x[i + 1] - x[i - 1], y[i + 1] - y[i - 1]];
    const len = Math.hypot(tx, ty) || 1;
    const ease = Math.min(1, i / 12, (n - 1 - i) / 12);
    const m = K * WIDTH * years * p[i] * gives(x[i], y[i]) * ease;
    nx[i] += (ty / len) * m;
    ny[i] -= (tx / len) * m;
  }
  return cutNecks(spaced({ x: nx, y: ny }));
}

/** A course through these points, run on to both sides of the picture and kept to the valley floor. */
export function course(pts: readonly (readonly [number, number])[]): Line {
  const ahead = pts[0][0] <= pts[pts.length - 1][0] ? pts : [...pts].reverse();
  const [a, b] = [ahead[0], ahead[ahead.length - 1]];
  const run: [number, number][] = [[-BEFORE, (a[1] + H / 2) / 2], ...ahead.map(([x, y]) => [x, y] as [number, number]), [W + AFTER, (b[1] + H / 2) / 2]];
  let line: Line = { x: [run[0][0]], y: [run[0][1]] };
  let left = DS;
  for (let i = 1; i < run.length; i++) {
    const [p, q] = [run[i - 1], run[i]];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    let s = left;
    for (; s <= d; s += DS) { line.x.push(p[0] + ((q[0] - p[0]) * s) / d); line.y.push(p[1] + ((q[1] - p[1]) * s) / d); }
    left = s - d;
  }
  // A finger shakes: ease the line, but keep its shape.
  for (let pass = 0; pass < 10; pass++) for (const v of [line.x, line.y]) for (let i = 1, was = v[0]; i < v.length - 1; i++) { const here = v[i]; v[i] = (was + 2 * here + v[i + 1]) / 4; was = here; }
  line.y = line.y.map((y, i) => Math.max(northWall(line.x[i]) + WIDTH, Math.min(southWall(line.x[i]) - WIDTH, y)));
  line = cutNecks(spaced(line)).line;
  return line;
}

export interface Shape { /** Channel length over valley length. */ winding: number; /** Down the valley from one loop to the next on the same side, in channel widths. */ spacing: number }

/** The river inside the picture, measured. */
export function measure(line: Line, x0 = 0, x1 = W): Shape {
  const { x, y } = line;
  const c = bends(line);
  let from = x.findIndex((v) => v >= x0);
  let to = x.length - 1;
  while (to > from && x[to] > x1) to--;
  from = Math.max(1, from);
  let len = 0;
  const turns: number[] = [];
  let sum = 0;
  let mid = 0;
  for (let i = from; i <= to; i++) {
    const d = Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
    len += d;
    if (Math.sign(c[i]) !== Math.sign(sum) && sum) {
      // One bend is over: it counts if the river turned through 15 degrees or more.
      if (Math.abs(sum) > 0.26) turns.push(mid / sum);
      sum = 0;
      mid = 0;
    }
    sum += (c[i] * d) / WIDTH;
    mid += ((c[i] * d) / WIDTH) * x[i];
  }
  const spacing = turns.length > 2 ? (2 * (turns[turns.length - 1] - turns[0])) / (turns.length - 1) / WIDTH : 0;
  return { winding: len / Math.max(1, x[to] - x[from - 1]), spacing };
}
