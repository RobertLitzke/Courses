// The fungus behind lesson 9's soil window: threads that search from a root,
// and the rule that turns a few of them into cords.
//
// Growing: tips lengthen, branch, lean away from crowded soil, and fuse with
// threads they meet, so the fan is one connected net full of loops.
//
// Trading: each crumb the net has reached sends one unit of phosphorus a day
// to the root, and it divides among all the ways there are as a current
// divides in a net of wires (Kirchhoff's laws). A thread then widens with what
// it carries and thins without it: dD/dt = f(q) - D, with
// f(q) = 2 q^g / (1 + q^g), g = 1.8, so a thread carrying the whole of one
// crumb's trade comes to width 1. That is the rule Tero et al. (Science 327,
// 439, 2010) fitted to a slime mold's network; for a fungus it is a stand-in.
// They drew pairs of food at random; here every crumb trades with the root, all
// at once, and the widenings add up. No thread knows the whole net.
//
// Left out: depth, thread by thread chemistry, crumbs running out, and any
// price: the root always pays.

import { makeRng } from 'didactics/rng';
import { settle, spanning } from './trade-flow';

/** Drawing units to a centimeter, and the leading threads' pace: 3 mm a day, the middle of what is measured in windows like this one. */
export const CM = 20;
export const PACE = 6;
/** Days between two reckonings of growth and flow. */
export const TICK = 0.5;
/** A thread is laid in pieces this long. */
const PIECE = 4;
const GAMMA = 1.8;
/** Days a thread takes to follow its flow. */
const TAU = 2.6;
/** What an idle thread still lets through. It is never quite zero, which is what a cut net falls back on. */
const IDLE = 0.004;
/** Wider than this and a thread counts as a cord. */
export const CORD = 0.12;
/** Days a slit stays open before threads can cross it. */
export const OPEN = 26;
const CELL = 4;
const COARSE = 14;
const MOST = 7000;
/** Most rounds of the solver at one reckoning: the pressures carry over, so it goes on from there at the next. */
const ROUNDS = 40;

export interface Crumb { x: number; y: number; node: number; found: number | null; served: boolean }
export interface Stone { x: number; y: number; rx: number; ry: number }
export interface Slit { x0: number; y0: number; x1: number; y1: number; day: number; ends: [number, number][] }
interface Tip { at: number; dir: number; vigor: number; left: number; /** The crumb it is crowding into; -1 for a searching tip, -2 for one mending a cut. */ home: number; /** How far it has grown past its last node. */ run: number }
export interface Options { w: number; h: number; top: number; roots: readonly { x: number; y: number; dir: number }[]; stones?: readonly Stone[]; seed?: number }

export const CRUMB = 12;
export type Net = ReturnType<typeof makeNet>;

export function makeNet(o: Options) {
  const rng = makeRng(o.seed ?? 5);
  /** Nodes. */
  const x: number[] = [];
  const y: number[] = [];
  const near: number[][] = [];
  /** Segments, by index: their ends, length, birthday, width gained by use, life left in an idle one (1 to 0), and what they carry. */
  const a: number[] = [];
  const b: number[] = [];
  const len: number[] = [];
  const born: number[] = [];
  const wide: number[] = [];
  const life: number[] = [];
  const carry: number[] = [];
  const alive: boolean[] = [];
  const vigor: number[] = [];
  const crumbs: Crumb[] = [];
  const slits: Slit[] = [];
  const roots: number[] = [];
  let tips: Tip[] = [];
  let day = 0;
  let stale = true;
  const cols = Math.ceil(o.w / CELL) + 1;
  const wideCols = Math.ceil(o.w / COARSE) + 1;
  const fine = new Int32Array(cols * (Math.ceil(o.h / CELL) + 1)).fill(-1);
  const crowd = new Float32Array(wideCols * (Math.ceil(o.h / COARSE) + 1));
  const cell = (px: number, py: number) => Math.floor(py / CELL) * cols + Math.floor(px / CELL);
  const block = (px: number, py: number) => Math.floor(py / COARSE) * wideCols + Math.floor(px / COARSE);
  const inside = (px: number, py: number) => px > 3 && px < o.w - 3 && py > o.top && py < o.h - 3;
  const stony = (px: number, py: number) => (o.stones ?? []).some((s) => ((px - s.x) / (s.rx + 2)) ** 2 + ((py - s.y) / (s.ry + 2)) ** 2 < 1);
  const thick = (px: number, py: number) => (inside(px, py) && !stony(px, py) ? crowd[block(px, py)] : 9);

  const node = (px: number, py: number) => { x.push(px); y.push(py); near.push([]); return x.length - 1; };
  const join = (p: number, q: number, v: number) => {
    const i = a.length;
    a.push(p); b.push(q); len.push(Math.max(0.5, Math.hypot(x[p] - x[q], y[p] - y[q])));
    born.push(day); wide.push(0); life.push(1); carry.push(0); alive.push(true); vigor.push(v);
    near[p].push(i); near[q].push(i);
    crowd[block(x[q], y[q])] += len[i] / COARSE;
    stale = true;
    return i;
  };
  const crosses = (ax: number, ay: number, bx: number, by: number, s: Slit) => {
    const side = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) => (qx - px) * (ry - py) - (qy - py) * (rx - px);
    return side(ax, ay, bx, by, s.x0, s.y0) * side(ax, ay, bx, by, s.x1, s.y1) < 0 && side(s.x0, s.y0, s.x1, s.y1, ax, ay) * side(s.x0, s.y0, s.x1, s.y1, bx, by) < 0;
  };

  for (const r of o.roots) {
    const n = node(r.x, r.y);
    roots.push(n);
    for (let k = 0; k < 11; k++) tips.push({ at: n, dir: r.dir + ((k - 5) / 5) * 1.75 + (rng() - 0.5) * 0.2, vigor: 0.8 + rng() * 0.2, left: 200, home: -1, run: 0 });
  }

  const reach = (c: Crumb, i: number, from: number) => {
    if (near[c.node].length < 9 && !near[c.node].some((s) => a[s] === from || b[s] === from)) join(from, c.node, 1);
    if (c.found !== null) return;
    c.found = day;
    // The threads that find food crowd into it.
    for (let k = 0; k < 16; k++) tips.push({ at: k % 3 ? c.node : from, dir: (k / 16) * 6.283 + rng() * 0.4, vigor: 0.5 + rng() * 0.25, left: 3 + rng() * 5, home: i, run: 0 });
  };
  const at = (px: number, py: number) => crumbs.findIndex((c) => Math.hypot(c.x - px, c.y - py) < CRUMB);

  const grow = () => {
    const next: Tip[] = [];
    const any = crumbs.some((c) => c.found !== null);
    for (const t of tips) {
      if (a.length > (t.home === -1 ? MOST : MOST + 1500)) continue;
      t.run += PACE * TICK * t.vigor;
      if (t.run < PIECE) { next.push(t); continue; }
      t.run -= PIECE;
      const [px, py] = [x[t.at], y[t.at]];
      const local = t.home >= 0;
      const [qx, qy] = [px + Math.cos(t.dir) * PIECE, py + Math.sin(t.dir) * PIECE];
      if (!inside(qx, qy) || stony(qx, qy) || slits.some((s) => day - s.day < OPEN && crosses(px, py, qx, qy, s))) continue;
      const other = fine[cell(qx, qy)];
      if (other >= 0 && other !== t.at && !near[t.at].some((s) => a[s] === other || b[s] === other) && rng() < (local ? 0.4 : 0.85)) {
        join(t.at, other, t.vigor);
        const c = at(x[other], y[other]);
        if (c >= 0) reach(crumbs[c], c, other);
        continue;
      }
      const n = node(qx, qy);
      join(t.at, n, t.vigor);
      if (fine[cell(qx, qy)] < 0) fine[cell(qx, qy)] = n;
      const c = at(qx, qy);
      if (c >= 0 && t.home !== c) { reach(crumbs[c], c, n); continue; }
      if (local && Math.hypot(qx - crumbs[t.home].x, qy - crumbs[t.home].y) > CRUMB * 2.2) continue;
      if (--t.left < 0 || (any && !local && rng() < 0.015)) continue;
      const was = t.dir;
      if (local) t.dir += (rng() - 0.5) * 1.3;
      else {
        // Lean away from the crowd, and round a stone.
        const ahead = (turn: number, far: number) => thick(qx + Math.cos(t.dir + turn) * far, qy + Math.sin(t.dir + turn) * far);
        t.dir += Math.max(-0.4, Math.min(0.4, (ahead(-0.7, 20) - ahead(0.7, 20)) * 0.12)) + (rng() - 0.5) * 0.42;
        const turn = rng() < 0.5 ? -0.35 : 0.35;
        for (let k = 0; k < 8 && stony(qx + Math.cos(t.dir) * 7, qy + Math.sin(t.dir) * 7); k++) t.dir += turn;
      }
      t.at = n;
      next.push(t);
      // Side threads: finer, slower and shorter than the one they leave.
      if (rng() < (local ? 0.2 : 0.42 * t.vigor) && thick(qx, qy) < 2.6) {
        const v = Math.max(0.45, t.vigor * (0.55 + rng() * 0.45));
        next.push({ at: n, dir: was + (rng() < 0.5 ? -1 : 1) * (0.5 + rng() * 0.8), vigor: v, left: local ? 3 : v > 0.8 ? 200 : 4 + rng() * 22, home: t.home, run: 0 });
      }
    }
    tips = next;
    // Where soil has been left empty beside a living thread, a new tip sets out into it.
    const seek = tips.length < 20 && crumbs.some((c) => c.found === null);
    for (let k = 0; k < (seek ? 500 : 14) && tips.length < 260 && a.length < MOST + (seek ? 1500 : 0); k++) {
      const i = Math.floor(rng() * a.length);
      if (!alive[i] || (!seek && Math.max(life[i], wide[i] * 4) < 0.35)) continue;
      const dir = Math.atan2(y[b[i]] - y[a[i]], x[b[i]] - x[a[i]]) + (rng() < 0.5 ? 1.3 : -1.3);
      const [qx, qy] = [x[b[i]] + Math.cos(dir) * 13, y[b[i]] + Math.sin(dir) * 13];
      if (thick(qx, qy) < 1.3) tips.push({ at: b[i], dir, vigor: 0.6 + rng() * 0.35, left: 10 + rng() * 25, home: seek ? -2 : -1, run: 0 });
    }
    // A slit closes in time, and the cut ends grow on across it.
    for (const s of slits) {
      if (day - s.day < OPEN) continue;
      for (const [n, dir] of s.ends) tips.push({ at: n, dir, vigor: 0.8, left: 12, home: -2, run: 0 });
      s.ends = [];
    }
    for (let i = slits.length - 1; i >= 0; i--) if (day - slits[i].day > OPEN) slits.splice(i, 1);
  };

  // ---- The flow: the net without its dead ends, as ways between the points where it forks ----
  let ways: { segs: number[]; signs: number[] }[] = [];
  /** The two ends of each way, and how easily it lets things through. */
  let p0 = new Int32Array(0);
  let q0 = new Int32Array(0);
  let hold = new Float64Array(0);
  let forks: number[] = [];
  let slot = new Int32Array(0);
  const lay = () => {
    stale = false;
    const n = x.length;
    const reached = new Uint8Array(n);
    const queue = [...roots];
    for (const r of roots) reached[r] = 1;
    for (let h = 0; h < queue.length; h++) for (const s of near[queue[h]]) if (alive[s]) { const m = a[s] === queue[h] ? b[s] : a[s]; if (!reached[m]) { reached[m] = 1; queue.push(m); } }
    const end = new Uint8Array(n);
    for (const r of roots) end[r] = 1;
    for (const c of crumbs) { c.served = c.found !== null && reached[c.node] === 1; if (c.served) end[c.node] = 1; }
    const deg = new Int32Array(n);
    for (let s = 0; s < a.length; s++) if (alive[s] && reached[a[s]]) { deg[a[s]]++; deg[b[s]]++; }
    const live = new Uint8Array(a.length);
    for (let s = 0; s < a.length; s++) live[s] = alive[s] && reached[a[s]] ? 1 : 0;
    const leaves: number[] = [];
    for (const m of queue) if (deg[m] === 1 && !end[m]) leaves.push(m);
    while (leaves.length) {
      const m = leaves.pop()!;
      for (const s of near[m]) if (live[s]) { live[s] = 0; deg[m]--; const k = a[s] === m ? b[s] : a[s]; if (--deg[k] === 1 && !end[k]) leaves.push(k); }
    }
    forks = queue.filter((m) => deg[m] > 0 && (end[m] || deg[m] > 2));
    slot = new Int32Array(n).fill(-1);
    forks.forEach((m, i) => { slot[m] = i; });
    ways = [];
    const [ps, qs]: number[][] = [[], []];
    const seen = new Uint8Array(a.length);
    for (const f of forks) for (const s0 of near[f]) {
      if (!live[s0] || seen[s0]) continue;
      const way = { segs: [] as number[], signs: [] as number[] };
      let [m, s] = [f, s0];
      for (;;) {
        seen[s] = 1;
        way.segs.push(s); way.signs.push(a[s] === m ? 1 : -1);
        m = a[s] === m ? b[s] : a[s];
        if (slot[m] >= 0) break;
        s = near[m].find((k) => live[k] && !seen[k])!;
        if (s === undefined) break;
      }
      if (slot[m] >= 0 && m !== f) { ps.push(slot[f]); qs.push(slot[m]); ways.push(way); }
    }
    [p0, q0, hold] = [Int32Array.from(ps), Int32Array.from(qs), new Float64Array(ps.length)];
  };
  /** Pressure at each node from each crumb, kept from one reckoning to the next so that few rounds are needed. */
  const press: Float64Array[] = [];
  let fixed = new Uint8Array(0);
  let diag = new Float64Array(0);
  let through = new Float64Array(0);
  let more = new Float64Array(0);
  const ready = () => {
    if (stale) lay();
    fixed = Uint8Array.from(forks, (m) => (roots.includes(m) ? 1 : 0));
    diag = new Float64Array(forks.length);
    through = new Float64Array(ways.length);
    more = new Float64Array(ways.length);
    ways.forEach((w, i) => {
      let r = 0;
      for (const s of w.segs) r += len[s] / (IDLE + wide[s]);
      hold[i] = 1 / r;
      diag[p0[i]] += hold[i]; diag[q0[i]] += hold[i];
    });
  };
  const trade = (k: number) => {
    const c = crumbs[k];
    if (!c?.served || slot[c.node] < 0) return;
    const fresh = !press[k];
    let all = press[k] ?? new Float64Array(0);
    if (all.length < x.length) { const g = new Float64Array(x.length + 2000); g.set(all); press[k] = all = g; }
    const u = Float64Array.from(forks, (m, i) => (fixed[i] ? 0 : all[m]));
    settle(u, slot[c.node], fixed, diag, p0, q0, hold, fresh ? 4 * ROUNDS : ROUNDS);
    for (let i = 0; i < forks.length; i++) all[forks[i]] = u[i];
    for (let i = 0; i < hold.length; i++) {
      const f = hold[i] * (u[p0[i]] - u[q0[i]]);
      through[i] += f;
      if (f < 0.003 && f > -0.003) continue;
      const g = Math.abs(f) ** GAMMA;
      more[i] += (2 * g) / (1 + g);
    }
  };
  /** The nodes a cord runs through; its ends stay where they are. */
  const corded = () => {
    const on = new Map<number, number>();
    for (let s = 0; s < a.length; s++) if (alive[s] && wide[s] > CORD) for (const m of [a[s], b[s]]) on.set(m, (on.get(m) ?? 0) + 1);
    return [...on].filter(([m, n]) => n > 1 && !roots.includes(m) && !crumbs.some((c) => c.node === m)).map(([m]) => m);
  };
  const follow = (dt: number) => {
    const gain = new Float64Array(a.length);
    carry.fill(0);
    ways.forEach((w, i) => { for (let j = 0; j < w.segs.length; j++) { carry[w.segs[j]] = through[i] * w.signs[j]; gain[w.segs[j]] = more[i]; } });
    const any = crumbs.some((c) => c.served);
    const k = 1 - Math.exp(-dt / TAU);
    let moved = 0;
    for (let s = 0; s < a.length; s++) {
      if (!alive[s]) continue;
      const d = (gain[s] - wide[s]) * k;
      wide[s] += d;
      moved = Math.max(moved, Math.abs(d));
      // With trade to pay for, threads that bring nothing are given up.
      life[s] += ((wide[s] > CORD ? 1 : 0) - life[s]) * (wide[s] > CORD ? 0.1 : any ? 0.028 : 0.004) * dt * 2;
    }
    // A cord draws straighter as threads along it cut its corners.
    for (const m of corded()) {
      let [sx, sy, sum] = [0, 0, 0];
      for (const s of near[m]) if (alive[s] && wide[s] > CORD) { const k = a[s] === m ? b[s] : a[s]; sx += x[k] * wide[s]; sy += y[k] * wide[s]; sum += wide[s]; }
      const [nx, ny] = [x[m] + (sx / sum - x[m]) * 0.12 * dt, y[m] + (sy / sum - y[m]) * 0.12 * dt];
      if (!stony(nx, ny)) { x[m] = nx; y[m] = ny; }
      for (const s of near[m]) len[s] = Math.max(0.5, Math.hypot(x[a[s]] - x[b[s]], y[a[s]] - y[b[s]]));
    }
    return moved;
  };

  let owed = 0;
  let moved = 1;
  /** One reckoning in short jobs, so that a phone can do it over several frames. */
  let jobs: (() => void)[] = [];
  let share = 1;
  const begin = () => {
    jobs = [() => { day += TICK; grow(); }, ready, ...crumbs.map((_, k) => () => trade(k)), () => { moved = follow(TICK); }];
    share = Math.ceil(jobs.length / 5);
  };
  const finish = () => { for (const j of jobs) j(); jobs = []; };

  return {
    x, y, a, b, len, born, wide, life, carry, alive, vigor, near, crumbs, slits, roots,
    get day() { return day; },
    get tips() { return tips; },
    /** Part of a growth step gone by since the last, 0 to 1. */
    get part() { return owed / TICK; },
    /** Nothing is growing or changing any more. */
    get settled() { return tips.length < 6 && moved < 0.002 && !slits.length && crumbs.every((c) => c.found !== null); },
    step(days: number, spread = false) {
      for (owed += days; owed >= TICK; owed -= TICK) { finish(); begin(); }
      if (spread) for (const j of jobs.splice(0, share)) j();
      else finish();
    },
    /** Put a crumb of rotting leaf at a point; threads already there find it at once. False where it cannot go. */
    put(px: number, py: number): boolean {
      if (px < 14 || px > o.w - 14 || py < o.top + 8 || py > o.h - 14 || stony(px, py) || crumbs.length >= 7) return false;
      if (crumbs.some((c) => Math.hypot(c.x - px, c.y - py) < 32) || roots.some((r) => Math.hypot(x[r] - px, y[r] - py) < 30)) return false;
      finish();
      const n = node(px, py);
      crumbs.push({ x: px, y: py, node: n, found: null, served: false });
      const there = x.map((_, i) => i).filter((i) => i !== n && near[i].some((s) => alive[s]) && Math.hypot(x[i] - px, y[i] - py) < CRUMB * 0.9);
      for (let k = 0; k < Math.min(6, there.length); k++) reach(crumbs[crumbs.length - 1], crumbs.length - 1, there[Math.floor((k * there.length) / 6)]);
      moved = 1;
      return true;
    },
    /** Take a crumb out again. */
    take(i: number) {
      finish();
      for (const s of near[crumbs[i].node]) alive[s] = false;
      crumbs.splice(i, 1);
      press.splice(i, 1);
      tips = tips.filter((t) => t.home < 0);
      stale = true;
      moved = 1;
    },
    /** Slit the soil along a line. Gives how much cord it cut. */
    cut(x0: number, y0: number, x1: number, y1: number): number {
      finish();
      const s: Slit = { x0, y0, x1, y1, day, ends: [] };
      let lost = 0;
      for (let i = 0; i < a.length; i++) {
        if (!alive[i] || !crosses(x[a[i]], y[a[i]], x[b[i]], y[b[i]], s)) continue;
        alive[i] = false;
        if (wide[i] > CORD) lost = Math.max(lost, wide[i]);
        const dir = Math.atan2(y[b[i]] - y[a[i]], x[b[i]] - x[a[i]]);
        s.ends.push([a[i], dir], [b[i], dir + Math.PI]);
      }
      slits.push(s);
      stale = true;
      moved = 1;
      return lost;
    },
    /** Length of all threads, and of the cords, in centimeters. */
    threads: () => a.reduce((t, _, i) => t + (alive[i] ? len[i] : 0), 0) / CM,
    cords: () => a.reduce((t, _, i) => t + (alive[i] && wide[i] > CORD ? len[i] : 0), 0) / CM,
    /** The shortest set of straight lines that ties every crumb being traded with to the root, its tips counted as one place. */
    shortest: () => spanning(roots.map((r) => [x[r], y[r]] as const), crumbs.filter((c) => c.served).map((c) => [c.x, c.y] as const)),
  };
}
