// A square of cloth held by two pegs, worked out thread by thread. The mesh lies
// along the threads, whichever way the square was cut, so each rule below is a
// rule about yarn:
//
//   weave   a thread gives `crimp` and then no more, because the yarn itself does
//           not get longer. The mesh of threads can lean from squares to diamonds
//           until they jam, at `jam` along the diagonal.
//   knit    one yarn in a loop is shared between the loop's width and its height:
//           a wider loop is a shorter one (`loop` is its fit to knit-art.ts).
//
// Bending follows the bending length, the length of cloth that droops under its
// own weight, which textile labs measure. Solved by position-based dynamics
// (XPBD, small steps): stable at any pull, and it comes to rest. Left out: friction
// between threads, so all of the stretch is given back, and cloth touching itself.
// Lengths are in sides of the square, which stands for 50 cm.

import { lay, type Cut, type Sheet } from './cloth-mesh';
import { STRETCH } from './knit-art';

export type { Cut, Sheet };
export type Cloth = 'plain' | 'denim' | 'knit';

interface Make {
  /** Bending length, cm. */
  bend: number;
  /** Shear and thread stiffness against the weight of the cloth, in (sides/s)². */
  shear: number;
  thread: number;
}
export const MAKES: Record<Cloth, Make> = {
  plain: { bend: 1.7, shear: 190, thread: 6000 },
  denim: { bend: 3.6, shear: 190, thread: 6000 },
  knit: { bend: 1.2, shear: 60, thread: 90 },
};
/** How much longer a woven thread's line gets as its bends flatten: the same 3% as in the knit figure. */
export const CRIMP = 1 + STRETCH.woven;
/** How much longer the diagonal of a mesh is when its threads jam: 17%, which with the crimp is the 20% of the knit figure. */
export const JAM = (1 + STRETCH.bias) / CRIMP;
/** The shares of a loop's yarn that lie across and up: from the knit figure's loop, 60% wider and a third shorter. */
export const LOOP = { across: 0.36, up: 0.64 } as const;

const GRAVITY = 9.81 / 0.5;
const STEP = 1 / 480;
/** The strongest pull of the hand, as an acceleration of the whole cloth in g. The same for every cloth. */
const HAND = 26;
export const PEGS = [[-0.37, 0, 0], [0.37, 0, 0]] as const;
export const WALL = -0.26;

export interface Give {
  /** How much longer the cloth is from the peg that carries the pull to the hand, 0.1 for 10%. Below nothing it hangs slack. */
  more: number;
  /** The angle between that line and the nearest thread, in the cloth as cut, 0 to 45 degrees; and whether that thread is a weft (or a row of loops). */
  angle: number;
  weft: boolean;
  /** The peg's side of that line. */
  from: [number, number, number];
}

export interface Hanging {
  sheet: Sheet;
  /** Move on by so many seconds. */
  run: (seconds: number) => void;
  /** Take hold at a point, and say where the hand is. */
  grab: (point: number) => void;
  pull: (x: number, y: number, z: number) => void;
  release: () => void;
  held: () => number;
  give: () => Give | null;
  /** Another cloth, cut the same, in the same place. */
  change: (cloth: Cloth) => void;
  /** Motion and height energy per unit of mass, and the fastest point. */
  energy: () => number;
  speed: () => number;
}

export function hang(cloth: Cloth, cut: Cut): Hanging {
  const { sheet, find, nodes } = lay(cut);
  const { at, flat, count, mesh } = sheet;
  let make = MAKES[cloth];
  let knit = cloth === 'knit';
  const was = new Float64Array(count * 3);
  const v = new Float64Array(count * 3);
  const w = new Float64Array(count).fill(1);

  // ---- Which points each rule joins ----
  const lists = { threads: [] as number[], diagonals: [] as number[], bends: [] as number[], loops: [] as number[] };
  nodes.forEach(([i, j], a) => {
    const [r, d] = [sheet.next[2 * a], sheet.next[2 * a + 1]];
    if (r >= 0) lists.threads.push(a, r);
    if (d >= 0) lists.threads.push(a, d);
    if (r >= 0 && d >= 0) lists.loops.push(a, r, d);
    for (const b of [find(i + 1, j + 1), find(i - 1, j + 1)]) if (b >= 0) lists.diagonals.push(a, b);
    if (r >= 0 && find(i + 2, j) >= 0) lists.bends.push(a, r, find(i + 2, j));
    if (d >= 0 && find(i, j + 2) >= 0) lists.bends.push(a, d, find(i, j + 2));
  });
  const [threads, diagonals, bends, loops] = [lists.threads, lists.diagonals, lists.bends, lists.loops].map((l) => Int32Array.from(l));
  // The pegs hold the two top corners, a little way in.
  const corner = [0, 0]; // point 0 is an outer corner in one cut and, in the other, the far one: never an inner one
  for (let k = 0; k < count; k++) {
    const [x, y] = [flat[2 * k], flat[2 * k + 1]];
    if (y < -1e-6 || Math.abs(x) < 0.5 - 0.045) continue;
    w[k] = 0;
    // Pulls are reckoned from the inner side of the peg.
    const side = x < 0 ? 0 : 1;
    if (!corner[side] || Math.abs(x) < Math.abs(flat[2 * corner[side]])) corner[side] = k;
  }
  /** The furthest a point can be from each peg with every thread straight and every mesh jammed: nothing in the cloth reaches further. */
  const reach = new Float64Array(count * 2);
  const reaches = () => {
    const sin = JAM * JAM - 1;
    for (let k = 0; k < count; k++) {
      for (let p = 0; p < 2; p++) {
        const [du, dv] = [nodes[k][0] - nodes[corner[p]][0], nodes[k][1] - nodes[corner[p]][1]].map((q) => Math.abs(q) * mesh);
        reach[2 * k + p] = knit ? Math.hypot(1.6 * du, 1.3 * dv) : CRIMP * Math.sqrt(du * du + dv * dv + 2 * du * dv * sin);
      }
    }
  };
  reaches();

  // ---- Hung up in loose folds, to fall the last little way ----
  for (let k = 0; k < count; k++) {
    const [x, y] = [flat[2 * k], flat[2 * k + 1]];
    const sag = Math.cos(Math.PI * x);
    at[3 * k] = w[k] ? x * 0.75 : Math.sign(x) * (0.39 + (Math.abs(x) - 0.5));
    at[3 * k + 1] = w[k] ? y - 0.3 * sag * Math.exp(y * 2.4) : y;
    at[3 * k + 2] = w[k] ? 0.1 * sag * (Math.sin(x * 15 + 0.6) + 0.5 * Math.sin(x * 6 - y * 5)) * Math.min(1, 0.35 - y) : 0;
  }

  // ---- The hand ----
  let hand = -1;
  let chief = 0;
  let patch: [number, number][] = [];
  const to = [0, 0, 0];
  const force = [0, 0, 0];
  /** How hard the hand is pulling, 0 to 1 of what it can. */
  let strain = 0;
  const middle = () => {
    const m = [0, 0, 0];
    for (const [k, b] of patch) for (let c = 0; c < 3; c++) m[c] += b * at[3 * k + c];
    return m;
  };

  /** Pull two points together (or push apart) by `far`, softened by `soft`. */
  const join = (a: number, b: number, want: number, soft: number, most: number) => {
    const sum = w[a] + w[b];
    if (!sum) return;
    const p = 3 * a, q = 3 * b;
    const x = at[q] - at[p];
    const y = at[q + 1] - at[p + 1];
    const z = at[q + 2] - at[p + 2];
    const len = Math.sqrt(x * x + y * y + z * z) || 1e-9;
    let move = (len - want) / (sum + soft);
    if (len - move * sum > most) move = (len - most) / sum;
    const k = move / len;
    const ka = k * w[a], kb = k * w[b];
    at[p] += x * ka; at[p + 1] += y * ka; at[p + 2] += z * ka;
    at[q] -= x * kb; at[q + 1] -= y * kb; at[q + 2] -= z * kb;
  };
  const share = (a: number, b: number, c: number) => {
    const p = 3 * a, q = 3 * b, r = 3 * c;
    const x1 = at[q] - at[p], y1 = at[q + 1] - at[p + 1], z1 = at[q + 2] - at[p + 2];
    const x2 = at[r] - at[p], y2 = at[r + 1] - at[p + 1], z2 = at[r + 2] - at[p + 2];
    const l1 = Math.sqrt(x1 * x1 + y1 * y1 + z1 * z1) || 1e-9;
    const l2 = Math.sqrt(x2 * x2 + y2 * y2 + z2 * z2) || 1e-9;
    const over = LOOP.across * l1 + LOOP.up * l2 - mesh;
    if (over <= 0) return;
    const [g1, g2] = [LOOP.across / l1, LOOP.up / l2];
    const [gx, gy, gz] = [g1 * x1 + g2 * x2, g1 * y1 + g2 * y2, g1 * z1 + g2 * z2];
    const sum = w[a] * (gx * gx + gy * gy + gz * gz) + w[b] * LOOP.across ** 2 + w[c] * LOOP.up ** 2;
    if (!sum) return;
    const k = over / sum;
    at[p] += k * w[a] * gx; at[p + 1] += k * w[a] * gy; at[p + 2] += k * w[a] * gz;
    at[q] -= k * w[b] * g1 * x1; at[q + 1] -= k * w[b] * g1 * y1; at[q + 2] -= k * w[b] * g1 * z1;
    at[r] -= k * w[c] * g2 * x2; at[r + 1] -= k * w[c] * g2 * y2; at[r + 2] -= k * w[c] * g2 * z2;
  };

  const solve = (back: boolean, first: boolean) => {
    const dt2 = STEP * STEP;
    const area = mesh * mesh;
    const soft = area / (make.thread * dt2);
    const lean = area / (make.shear * dt2);
    if (first) {
      // Bending: E = B κ² / 2 on each mesh, with B / weight the cube of the bending length.
      const stiff = (GRAVITY * (make.bend / 50) ** 3) / (area * area);
      const give = 1 / (stiff * dt2);
      for (let n = 0; n < bends.length; n += 3) {
        const a = bends[n], b = bends[n + 1], c = bends[n + 2];
        const sum = w[a] + 4 * w[b] + w[c] + give;
        for (let k = 0; k < 3; k++) {
          const l = (at[3 * a + k] - 2 * at[3 * b + k] + at[3 * c + k]) / sum;
          at[3 * a + k] -= w[a] * l;
          at[3 * b + k] += 2 * w[b] * l;
          at[3 * c + k] -= w[c] * l;
        }
      }
    }
    const [s, d] = [mesh, mesh * Math.SQRT2];
    const [jam, most] = [d * (knit ? 1.5 : JAM * CRIMP), s * (knit ? 1.65 : CRIMP)];
    // Down the cloth and back up again, so that a pull at the hem is felt at the pegs within one step.
    for (let m = 0, e = diagonals.length - 2; m <= e; m += 2) { const n = back ? e - m : m; join(diagonals[n], diagonals[n + 1], d, lean, jam); }
    for (let m = 0, e = threads.length - 2; m <= e; m += 2) { const n = back ? e - m : m; join(threads[n], threads[n + 1], s, soft, most); }
    if (knit) for (let m = 0, e = loops.length - 3; m <= e; m += 3) { const n = back ? e - m : m; share(loops[n], loops[n + 1], loops[n + 2]); }
    if (hand >= 0) {
      const m = middle();
      const sum = patch.reduce((t, [k, b]) => t + b * b * w[k], 0);
      const stretchy = 0.02;
      const want = [0, 1, 2].map((c) => force[c] + (to[c] - m[c] - stretchy * force[c]) / (sum + stretchy));
      const cap = (HAND * GRAVITY * count * dt2) / Math.max(1e-12, Math.hypot(...want));
      strain = Math.min(1, 1 / cap);
      for (let c = 0; c < 3; c++) {
        const next = want[c] * Math.min(1, cap);
        for (const [k, b] of patch) at[3 * k + c] += w[k] * b * (next - force[c]);
        force[c] = next;
      }
    }
    // The yarn has the last word.
    if (hand >= 0 && knit) for (let m = 0, e = loops.length - 3; m <= e; m += 3) { const n = back ? m : e - m; share(loops[n], loops[n + 1], loops[n + 2]); }
    else if (hand >= 0) for (let m = 0, e = threads.length - 2; m <= e; m += 2) { const n = back ? m : e - m; join(threads[n], threads[n + 1], s, soft, most); }
    for (let k = 0; k < count; k++) {
      if (!w[k]) continue;
      for (let p = 0; p < 2; p++) {
        const o = 3 * corner[p];
        const x = at[3 * k] - at[o], y = at[3 * k + 1] - at[o + 1], z = at[3 * k + 2] - at[o + 2];
        const len = Math.sqrt(x * x + y * y + z * z);
        const over = len / reach[2 * k + p];
        if (over > 1) { at[3 * k] = at[o] + x / over; at[3 * k + 1] = at[o + 1] + y / over; at[3 * k + 2] = at[o + 2] + z / over; }
      }
      if (at[3 * k + 2] < WALL) at[3 * k + 2] = WALL;
    }
  };

  /** Seconds since the hand last moved: the swing is damped harder as it goes on, so the cloth always comes to rest. Cloth drawn tight does not swing at all. */
  let quiet = 0;
  let owed = 0;
  const step = () => {
    quiet += STEP;
    const keep = Math.exp(-STEP * ((hand >= 0 ? 5 + 70 * strain : 1.6) + 2.2 * Math.max(0, quiet - 0.6)));
    for (let k = 0; k < count; k++) {
      if (!w[k]) continue;
      for (let c = 0; c < 3; c++) {
        const i = 3 * k + c;
        was[i] = at[i];
        v[i] = v[i] * keep - (c === 1 ? GRAVITY * STEP : 0);
        at[i] += v[i] * STEP;
      }
    }
    force.fill(0);
    strain = 0;
    solve(false, true);
    solve(true, false);
    // Friction takes hold as the cloth slows, sooner in a hand that has stopped, and from 3.4 seconds on nothing moves.
    const hold = Math.max(0, Math.min(1, hand >= 0 ? (quiet - 0.3) / 1.6 : (quiet - 1) / 2.4)) ** 2;
    if (hold) for (let k = 0; k < count; k++) if (w[k]) for (let i = 3 * k; i < 3 * k + 3; i++) at[i] += (was[i] - at[i]) * hold;
    for (let k = 0; k < count; k++) if (w[k]) for (let i = 3 * k; i < 3 * k + 3; i++) v[i] = Math.max(-9, Math.min(9, (at[i] - was[i]) / STEP));
    // Yarn rubs on yarn: neighbors along a thread take on some of each other's speed, which stills any shiver.
    const rub = hand >= 0 ? 0.24 : 0.12;
    for (let n = 0; n < threads.length; n += 2) {
      const a = threads[n], b = threads[n + 1];
      if (!w[a] || !w[b]) continue;
      for (let c = 0; c < 3; c++) {
        const give = (v[3 * b + c] - v[3 * a + c]) * rub;
        v[3 * a + c] += give;
        v[3 * b + c] -= give;
      }
    }
  };

  return {
    sheet,
    run: (seconds) => {
      owed += seconds;
      for (; owed > STEP / 2; owed -= STEP) if (quiet < 3.5) step();
    },
    grab: (point) => {
      hand = point;
      const near: [number, number][] = [];
      for (let k = 0; k < count; k++) {
        const d = Math.hypot(flat[2 * k] - flat[2 * point], flat[2 * k + 1] - flat[2 * point + 1]);
        if (d < 0.062 && w[k]) near.push([k, 1 - (d / 0.064) ** 2]);
      }
      const sum = near.reduce((t, [, b]) => t + b, 0) || 1;
      patch = near.map(([k, b]) => [k, b / sum]);
      const m = middle();
      for (let c = 0; c < 3; c++) to[c] = m[c];
      quiet = 0;
    },
    pull: (x, y, z) => {
      [to[0], to[1], to[2]] = [x, y, z];
      // A hand further off than the cloth can reach pulls no harder: it is brought back to where both pegs' reaches meet.
      for (let i = 0; i < 40; i++) {
        const o = 3 * corner[i % 2];
        const [dx, dy, dz] = [to[0] - at[o], to[1] - at[o + 1], to[2] - at[o + 2]];
        const over = Math.hypot(dx, dy, dz) / patch.reduce((t, [k, b]) => t + b * reach[2 * k + (i % 2)], 0);
        if (over > 1) [to[0], to[1], to[2]] = [at[o] + dx / over, at[o + 1] + dy / over, at[o + 2] + dz / over];
      }
      quiet = 0;
    },
    release: () => { hand = -1; patch = []; quiet = 0; },
    held: () => hand,
    give: () => {
      if (hand < 0) return null;
      let best: Give | null = null;
      let most = 0;
      const now = middle();
      const [hx, hy, hi, hj] = patch.reduce((t, [k, b]) => [t[0] + b * flat[2 * k], t[1] + b * flat[2 * k + 1], t[2] + b * nodes[k][0], t[3] + b * nodes[k][1]], [0, 0, 0, 0]);
      for (let p = 0; p < 2; p++) {
        const o = corner[p];
        const was = Math.hypot(hx - flat[2 * o], hy - flat[2 * o + 1]);
        const line = [0, 1, 2].map((c) => now[c] - at[3 * o + c]);
        const long = Math.hypot(...line) || 1;
        const [du, dv] = [Math.abs(hi - nodes[o][0]), Math.abs(hj - nodes[o][1])];
        // The peg that carries the pull: the one nearest the end of its reach. It keeps the job till the other is clearly tighter.
        const tight = long / patch.reduce((t, [k, b]) => t + b * reach[2 * k + p], 0) + (p === chief ? 0.015 : 0);
        if (was > 0.2 && tight > most) {
          most = tight;
          chief = p;
          best = { more: long / was - 1, angle: (Math.atan2(Math.min(du, dv), Math.max(du, dv)) * 180) / Math.PI, weft: du > dv, from: [at[3 * o], at[3 * o + 1], at[3 * o + 2]] };
        }
      }
      return best;
    },
    change: (next) => { make = MAKES[next]; knit = next === 'knit'; reaches(); quiet = 0; },
    energy: () => {
      let e = 0;
      for (let k = 0; k < count; k++) e += GRAVITY * at[3 * k + 1] + (v[3 * k] ** 2 + v[3 * k + 1] ** 2 + v[3 * k + 2] ** 2) / 2;
      return e / count;
    },
    speed: () => {
      let top = 0;
      for (let k = 0; k < count; k++) top = Math.max(top, v[3 * k] ** 2 + v[3 * k + 1] ** 2 + v[3 * k + 2] ** 2);
      return Math.sqrt(top);
    },
  };
}
