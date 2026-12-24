// Where the slices in the pan lie, for mushroom-pan.ts: a loose heap that a
// finger can push about. Each slice is a disc with a place in the heap's
// order. It rests on whatever lies under it, tips over the edge of a neighbor,
// and touches the metal only as far as nothing lifts it. A pushed slice shoves
// the ones level with it and rides over the ones below. Friction holds the
// rest, so a heap stays a heap until somebody spreads it.

import { makeRng } from 'didactics/rng';
import { FLOOR, JUICE, slice, type Slice } from './pan-heat';

/** Radius and thickness of a fresh slice, cm. */
export const R = 2.15;
export const THICK = 0.85;
/** As many as the pan is given. */
export const MOST = 56;

export interface Piece extends Slice {
  seed: number;
  /** Turned about the upright, radians. */
  spin: number;
  /** Height of its lower face, cm, and how it tips: the direction it is lifted from, times the angle. */
  z: number;
  tip: [number, number];
  /** Place in the heap, low ones first. */
  rank: number;
  /** Seconds left in the air, of `long`; and whether it turns over on the way. */
  air: number;
  long: number;
  over: boolean;
  hop: number;
  /** How far it was just pushed, fading. */
  live: number;
}

/** A slice shrinks as its water leaves. */
export const sizeOf = (s: Slice): number => 1 - 0.2 * (1 - s.juice / JUICE);
const smooth = (k: number) => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t); };

export interface Heap {
  list: Piece[];
  /** Tip a handful in, over the pan's middle or a given spot. */
  add: (n: number, at?: [number, number]) => void;
  /** Turn one over, or every one. */
  turn: (p: Piece) => void;
  turnAll: () => void;
  /** Push with a fingertip at a point, moving by a step; `held` goes along with it. */
  push: (x: number, y: number, dx: number, dy: number, held?: Piece | null) => void;
  /** Settle for a moment; whether anything still moves. */
  settle: (dt: number) => boolean;
  clear: () => void;
}

export function makeHeap(seed = 10): Heap {
  const rng = makeRng(seed);
  const list: Piece[] = [];
  let top = 0;
  const put = (x: number, y: number, wait: number): Piece => {
    const p: Piece = { ...slice(x, y), down: rng() < 0.5 ? 0 : 1, touch: 0, seed: rng(), spin: rng() * 6.283, z: 0, tip: [0, 0], rank: ++top, air: 0.34 + wait, long: 0.34, over: false, hop: 0, live: 0 };
    list.push(p);
    return p;
  };
  const inside = (p: Piece) => {
    const far = Math.hypot(p.x, p.y);
    const most = FLOOR - R * 0.62 * sizeOf(p);
    if (far > most) { p.x *= most / far; p.y *= most / far; }
  };

  /** Rest every slice on what lies under it. */
  const rest = (ease: number) => {
    list.sort((a, b) => a.rank - b.rank);
    list.forEach((p, i) => {
      const [r, half] = [R * sizeOf(p), sizeOf(p)];
      let [high, sum, ux, uy] = [0, 0, 0, 0];
      for (let j = 0; j < i; j++) {
        const q = list[j];
        const [dx, dy] = [q.x - p.x, q.y - p.y];
        const reach = (r + R * sizeOf(q)) * 0.9;
        const d2 = dx * dx + dy * dy;
        if (d2 >= reach * reach || q.air > 0) continue;
        const d = Math.sqrt(d2) || 0.01;
        const k = smooth((1 - d / reach) / 0.6);
        const lift = (q.z + THICK * half) * k;
        if (lift > high) high = lift;
        sum += lift;
        ux += (dx / d) * lift;
        uy += (dy / d) * lift;
      }
      const lean = sum > 0 ? Math.hypot(ux, uy) / sum : 0;
      const angle = Math.min(0.5, Math.atan((high * lean) / (1.7 * r)));
      const z = high * (1 - 0.5 * lean);
      p.z += (z - p.z) * ease;
      const l = Math.hypot(ux, uy) || 1;
      p.tip = [p.tip[0] + ((ux / l) * angle - p.tip[0]) * ease, p.tip[1] + ((uy / l) * angle - p.tip[1]) * ease];
      // Tipped over a neighbor it still touches along its low edge.
      p.touch = p.air > 0 ? 0 : Math.max(0, 1 - (p.z / THICK) * (lean > 0.5 ? 1.5 : 2.2));
      const c = Math.cos(p.spin);
      const s = Math.sin(p.spin);
      const off = 1 - p.touch;
      const [wx, wy] = [(-ux / l) * off, (-uy / l) * off];
      p.side = [wx * c + wy * s, (-wx * s + wy * c) * (p.down === 0 ? -1 : 1)];
    });
  };

  /** Level slices shoulder each other aside; `slack` is the overlap friction allows. */
  const part = (): boolean => {
    let moved = false;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const [p, q] = [list[i], list[j]];
      if (p.air > 0 || q.air > 0) continue;
      const [dx, dy] = [q.x - p.x, q.y - p.y];
      const reach = R * (sizeOf(p) + sizeOf(q)) * 0.93;
      const d2 = dx * dx + dy * dy;
      if (d2 >= reach * reach) continue;
      const alive = Math.max(p.live, q.live);
      const level = Math.abs(p.z - q.z) < THICK * 0.62;
      const tall = Math.max(p.z, q.z) > THICK * 2.3;
      if (!level && !tall) continue;
      const d = Math.sqrt(d2) || 0.01;
      const deep = 1 - d / reach - (tall ? 0.1 : alive > 0.05 ? 0.03 : 0.36);
      if (deep <= 0) continue;
      const [nx, ny] = [dx / d, dy / d];
      const give = Math.min(0.5, deep * reach * (alive > 0.05 ? 0.55 : 0.12));
      // The one being pushed yields less than the one in its way.
      const [a, b] = p.live > q.live + 0.02 ? [0.2, 0.8] : q.live > p.live + 0.02 ? [0.8, 0.2] : [0.5, 0.5];
      p.x -= nx * give * a; p.y -= ny * give * a;
      q.x += nx * give * b; q.y += ny * give * b;
      const turn = (nx * (p.seed - 0.5) + ny * (q.seed - 0.5)) * give * 0.18;
      p.spin += turn; q.spin -= turn;
      if (alive > 0.05) { p.live = Math.max(p.live, alive * 0.8); q.live = Math.max(q.live, alive * 0.8); }
      inside(p); inside(q);
      if (give > 0.004) moved = true;
    }
    return moved;
  };

  const lift = (p: Piece, over: boolean, wait = 0) => {
    p.long = 0.42;
    p.air = p.long + wait;
    p.over = over;
    p.hop = 3.6 + rng() * 1.4;
    p.rank = ++top;
  };

  return {
    list,
    add(n, at) {
      const a = rng() * 6.283;
      const [cx, cy] = at ?? [Math.cos(a) * 3.4, Math.sin(a) * 3.4];
      for (let i = 0; i < n && list.length < MOST; i++) {
        const [b, r] = [rng() * 6.283, 4.6 * Math.sqrt(rng())];
        inside(put(cx + Math.cos(b) * r, cy + Math.sin(b) * r, i * 0.035));
      }
    },
    turn(p) { if (p.air <= 0) lift(p, true); },
    turnAll() {
      const order = [...list].sort((a, b) => b.rank - a.rank);
      order.forEach((p) => {
        if (p.air > 0) return;
        lift(p, true, rng() * 0.12);
        // A spatula loosens the heap a little as it turns it.
        p.x += (rng() - 0.5) * 1.4;
        p.y += (rng() - 0.5) * 1.4;
        inside(p);
      });
    },
    push(x, y, dx, dy, held) {
      const far = Math.hypot(dx, dy);
      if (held) {
        held.x += dx; held.y += dy; held.live = 0.4;
        inside(held);
        return;
      }
      for (const p of list) {
        if (p.air > 0) continue;
        const [ox, oy] = [p.x - x, p.y - y];
        const d = Math.hypot(ox, oy) || 0.01;
        const reach = R * sizeOf(p) + 0.9;
        if (d > reach) continue;
        // Moved out of the finger's way, mostly the way the finger goes.
        const out = (reach - d) * 0.5;
        p.x += (ox / d) * out + dx * 0.4;
        p.y += (oy / d) * out + dy * 0.4;
        p.spin += ((ox * dy - oy * dx) / (d * 14));
        p.live = Math.max(p.live, Math.min(0.4, 0.15 + far));
        inside(p);
      }
    },
    settle(dt) {
      let busy = false;
      for (const p of list) {
        if (p.air > 0) {
          const before = p.air;
          p.air = Math.max(0, p.air - dt);
          busy = true;
          if (p.over && before > p.long / 2 && p.air <= p.long / 2) { p.down = p.down === 0 ? 1 : 0; }
          if (p.air === 0) p.over = false;
        }
        if (p.live > 0) { p.live = Math.max(0, p.live - dt * 1.6); busy = true; }
      }
      for (let i = 0; i < 3; i++) busy = part() || busy;
      rest(Math.min(1, dt * 16));
      return busy;
    },
    clear() { list.length = 0; },
  };
}
