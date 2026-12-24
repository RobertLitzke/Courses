// The play worked out: twenty-two players who can only run as men run. Each
// has a place he wants to be, a top speed and a limit on how fast he can
// change direction, and nobody may stand in another's space. Receivers run
// their routes; defenders do their coverage's jobs a quarter of a second
// behind what they see. When the ball leaves, everyone near enough breaks for
// the spot it is going to. Whether a throw is caught is read off the
// distance from the ball to the nearest defender when it arrives.
//
// Left out: tipped passes at the line, drops, bad throws, wind, a pump fake,
// and receivers who change their routes with the coverage.

import { at, spot } from 'playboard/play';
import { pocketPlay, RECEIVERS, type Coverage, type Receiver } from './pocket-plays';

export const DT = 1 / 50;
/** Yards a second: 22 meters a second, a firm NFL throw of about 49 miles an hour. */
export const BALL = 22 * 1.0936;
/** Seconds before a defender answers what he sees. */
export const REACT = 0.25;
/** Yards a second a second, and yards a second (8.6 is 17.6 miles an hour). */
export const ACCEL = 7.5;
export const TOP = 8.6;
/** Closer than this at arrival, in yards, and the pass is broken up. The NFL's trackers call it a tight window. */
export const TIGHT = 1;
/** The least room between two players, yards. */
const ROOM = 0.95;
const TACKLE = 1.5;
export const TO_GAIN = 10;
/** A man with the ball under his arm runs a little slower, and the play is called dead by this time. */
const CARRY = 7.6;
const LONGEST = 7.6;

export const MEN = pocketPlay.players.map((p) => p.id);
const DEFS = pocketPlay.players;
export const N = DEFS.length;
export const who = (id: string): number => MEN.indexOf(id);
export const onOffense = (i: number): boolean => DEFS[i].side === 'offense';
const QB = who('QB');
const LINE = ['LT', 'LG', 'C', 'RG', 'RT'].map(who);
/** Which rusher each lineman takes; the center picks up a blitz. */
const BLOCKS: Record<string, string> = { LT: 'LE', LG: 'LDT', C: 'W', RG: 'RDT', RT: 'RE' };
const SHOVE = 1.15;

export interface Throw { to: Receiver; t: number }
export type Ending = 'caught' | 'broken up' | 'picked off' | 'sacked' | 'whistle';

/** Six numbers a man, a moment: x, y, velocity x and y, the way he faces (radians, 0 up the field), and yards run. */
export const STRIDE = 6;

export interface Run {
  cover: Coverage;
  /** Moments DT apart, each N men of STRIDE numbers. */
  frames: Float32Array[];
  duration: number;
  thrown?: Throw & { from: [number, number]; spot: [number, number]; air: number };
  /** Yards from the ball's spot to the nearest defender as it arrives, and who he was. */
  gap?: number;
  near?: number;
  end: Ending;
  /** Yards gained past the line of scrimmage. */
  gain: number;
}

const path = (i: number, t: number) => at(DEFS[i].path, t);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Where a ball thrown at `t` meets a receiver who keeps to his route, and how long it is in the air. */
export function meet(to: Receiver, t: number, from: readonly [number, number]): { spot: [number, number]; air: number } {
  let air = 0.5;
  let where = path(who(to), t);
  for (let k = 0; k < 12; k++) {
    where = path(who(to), t + air);
    air = Math.max(0.12, Math.hypot(where[0] - from[0], where[1] - from[1]) / BALL);
  }
  return { spot: where, air };
}

/** How far a defender still is from a place when a ball thrown now gets there: he drifts for a moment, then breaks as hard as he can. */
export function roomLeft(px: number, py: number, vx: number, vy: number, x: number, y: number, air: number): number {
  const run = Math.max(0, air - REACT);
  const carry = Math.min(air, REACT + run * 0.5);
  const reach = Math.min(0.5 * ACCEL * run * run, TOP * run);
  return Math.max(0, Math.hypot(x - px - vx * carry, y - py - vy * carry) - reach);
}

/** The open grass at one moment: yards of room a ball thrown now would find at (x, y). */
export function openAt(frame: Float32Array, x: number, y: number): number {
  const air = Math.hypot(x - frame[QB * STRIDE], y - frame[QB * STRIDE + 1]) / BALL;
  let least = 99;
  for (let i = 0; i < N; i++) {
    if (onOffense(i)) continue;
    const k = i * STRIDE;
    if (frame[k + 1] < 1.5 && y > 3) continue; // rushers are out of it
    least = Math.min(least, roomLeft(frame[k], frame[k + 1], frame[k + 2], frame[k + 3], x, y, air));
  }
  return least;
}

/** The open grass around where each receiver will be: a ball thrown now to one of them, and the room it would find near there. */
export function openNear(frame: Float32Array, t: number): (x: number, y: number) => number {
  const from: [number, number] = [frame[QB * STRIDE], frame[QB * STRIDE + 1]];
  const spots = RECEIVERS.map((id) => meet(id, t, from).spot);
  return (x, y) => {
    let d = 99;
    for (const s of spots) d = Math.min(d, Math.hypot(x - s[0], y - s[1]));
    return d > 6 ? 0 : openAt(frame, x, y) * (1 - clamp((d - 2.5) / 3.5, 0, 1) ** 2);
  };
}

/** One snap against a coverage, with a throw or without one, to the whistle. With `before`, the same snap with no throw, only what follows the throw is worked out. */
export function run(cover: Coverage, thrown?: Throw, before?: Run): Run {
  const p = new Float32Array(N * STRIDE);
  DEFS.forEach((q, i) => { [p[i * STRIDE], p[i * STRIDE + 1]] = spot(q); p[i * STRIDE + 4] = onOffense(i) ? 0 : Math.PI; });
  const frames: Float32Array[] = [p.slice()];
  const out: Run = { cover, frames, duration: LONGEST, end: 'whistle', gain: 0 };
  let first = 1;
  if (thrown && before && before.cover === cover && !before.thrown) {
    first = Math.max(1, Math.min(before.frames.length - 1, Math.floor(thrown.t / DT) - 1));
    for (let k = 1; k < first; k++) frames.push(before.frames[k]);
    p.set(before.frames[first - 1]);
  }
  const target = new Float32Array(N * 6); // x, y, top speed, acceleration, and the velocity to arrive with
  let ball: Run['thrown'];
  let holder = QB;
  let tackled = -1;
  const lag = Math.round(REACT / DT);

  const aim = (i: number, x: number, y: number, top: number, accel = ACCEL, vx = 0, vy = 0) => {
    const n = i * 6;
    target[n] = x; target[n + 1] = y; target[n + 2] = top; target[n + 3] = accel; target[n + 4] = vx; target[n + 5] = vy;
  };
  /** Where a receiver will be shortly, as a defender a moment behind would guess it. */
  const seen = (i: number): [number, number, number, number] => {
    const f = frames[Math.max(0, frames.length - 1 - lag)];
    const k = i * STRIDE;
    return [f[k] + f[k + 2] * REACT * 1.2, f[k + 1] + f[k + 3] * REACT * 1.2, f[k + 2], f[k + 3]];
  };

  const defend = (i: number, t: number): void => {
    const job = cover.jobs[MEN[i]];
    const k = i * STRIDE;
    const sway = Math.sin(t * 2.6 + i * 1.7) * 0.5;
    if (job.do === 'rush') {
      const [qx, qy] = [p[QB * STRIDE], p[QB * STRIDE + 1]];
      const wide = Math.abs(p[k]) > 3 && p[k + 1] > -4.4;
      const through = wide ? [Math.sign(p[k]) * 4.6, -5.4] : [qx + job.x * 0.5, qy];
      if (t > job.free) aim(i, qx, qy, 5.2, 9);
      else aim(i, through[0] + sway * 0.6, through[1], MEN[i] === 'W' && t < 0.7 ? 6 : job.pace, 12);
    } else if (job.do === 'man') {
      const r = who(job.who);
      const [x, y, vx, vy] = seen(r);
      const inside = x - Math.sign(DEFS[r].path[0][0]) * job.side;
      // While the receiver is still in front of him he gives ground to stay on top; once passed, he runs at his hip.
      if (y < p[k + 1] - 0.8) aim(i, inside, y + 2 + Math.max(0, vy) * 0.85, TOP);
      else aim(i, inside, y + 0.3, TOP, ACCEL, vx, vy);
    } else if (job.do === 'deep') {
      // Midway between the men who threaten his grass, and deeper than the deepest.
      let [sum, n, far, front, pace] = [0, 0, 0, 0, 0];
      for (const id of RECEIVERS) {
        const [x, y, , vy] = seen(who(id));
        if (y + vy < 9 || x < job.x0 - 1.5 || x > job.x1 + 1.5) continue;
        sum += x; n++; far = Math.max(far, y + vy * 0.35); front = y; pace = vy;
      }
      const home = job.home ?? clamp((job.x0 + job.x1) / 2, -14, 14);
      const x = n ? clamp(n === 1 ? sum : (sum / n) * 0.65 + home * 0.35, job.x0 + 2, job.x1 - 2) : home;
      const depth = Math.min(job.y, 12.5 + 3.4 * Math.max(0, t - 0.2));
// One man to carry: stay a stride over him, at his speed once he is near.
      if (n === 1 && front + pace > p[k + 1]) aim(i, x, front + 1, TOP + 0.4, ACCEL, 0, pace);
      else aim(i, x + sway, Math.max(depth, n > 1 ? far + 1.6 : n ? far : 0) + sway * 0.6, TOP);
    } else {
      let [near, nd] = [-1, job.reach];
      for (const id of RECEIVERS) {
        const [x, y] = seen(who(id));
        const gap = Math.hypot(x - job.x, y - job.y);
        if (y > 0.5 && y < job.y + 7 && gap < nd) [near, nd] = [who(id), gap];
      }
      let [x, y] = [job.x + sway, job.y + sway * 0.7];
      if (near >= 0) {
        const s = seen(near);
        x = job.x + (s[0] - job.x) * 0.6;
        y = Math.max(3, job.y + (s[1] - job.y) * 0.5 - 0.4);
      }
      aim(i, x, y, 6.6);
    }
  };

  for (let step = first; step * DT <= LONGEST + 1e-6; step++) {
    const t = step * DT;
    if (thrown && !ball && t >= thrown.t) {
      const from: [number, number] = [p[QB * STRIDE], p[QB * STRIDE + 1]];
      ball = out.thrown = { ...thrown, from, ...meet(thrown.to, thrown.t, from) };
      holder = -1;
    }
    const lands = ball ? ball.t + ball.air : Infinity;

    for (let i = 0; i < N; i++) {
      const k = i * STRIDE;
      if (onOffense(i)) {
        if (LINE.includes(i)) {
          const id = MEN[i];
          let r = who(BLOCKS[id]);
          if (cover.jobs[MEN[r]].do !== 'rush') r = who('LDT'); // nobody for the center: he helps on the tackle beside him
          const [dx, dy] = [p[QB * STRIDE] - p[r * STRIDE], p[QB * STRIDE + 1] - p[r * STRIDE + 1]];
          const far = Math.hypot(dx, dy) || 1;
          const help = id === 'C' && MEN[r] !== 'W' ? 0.95 : 0;
          const rush = cover.jobs[MEN[r]];
          if (rush.do === 'rush' && t > rush.free) aim(i, p[k] + Math.sign(dx || 1) * -0.6, p[k + 1] - 1, 2.2, 9); // beaten
          else aim(i, p[r * STRIDE] + (dx / far) * SHOVE + help, Math.min(p[r * STRIDE + 1] + (dy / far) * SHOVE, -1.2), 4, 14);
        } else if (i === holder && i !== QB) {
          // The runner: up the field, bending away from the nearest man in front of him.
          let bend = 0;
          for (let j = 0; j < N; j++) {
            if (onOffense(j)) continue;
            const [dx, dy] = [p[j * STRIDE] - p[k], p[j * STRIDE + 1] - p[k + 1]];
            const far = Math.hypot(dx, dy);
            if (dy > -1 && far < 7) bend -= (Math.sign(dx) || 1) * (7 - far) * 0.3;
          }
          if (Math.abs(p[k] + bend) > 24) bend = Math.sign(p[k]) * 24 - p[k];
          aim(i, p[k] + clamp(bend, -5, 5), p[k + 1] + 6, tackled >= 0 ? 1.2 : CARRY, tackled >= 0 ? 16 : ACCEL);
        } else {
          const [x, y] = path(i, t);
          const [x2, y2] = path(i, t + DT);
          const hot = holder >= 0 && holder !== QB;
          // His own route as it is written; after a catch, he slows and looks for a block.
          if (hot) aim(i, p[k] + (p[holder * STRIDE] - p[k]) * 0.3, p[k + 1] + 3, i === QB ? 1.5 : 4);
          else {
            aim(i, x, y, 11, 60);
            p[k + 2] = (x2 - x) / DT; p[k + 3] = (y2 - y) / DT;
          }
        }
        continue;
      }
      defend(i, t);
      const rushing = cover.jobs[MEN[i]].do === 'rush';
      if (ball && t > ball.t + REACT && !(rushing && t < lands)) {
        const caught = t >= lands;
        if (caught && holder >= 0) {
          // After the runner, at the place he will be when they meet.
          const h = holder * STRIDE;
          const lead = Math.min(1.2, Math.hypot(p[h] - p[k], p[h + 1] - p[k + 1]) / 14);
          aim(i, p[h] + p[h + 2] * lead, p[h + 1] + p[h + 3] * lead, rushing ? 4 : 8.8, ACCEL, p[h + 2], p[h + 3]);
        } else if (!caught) {
          const [dx, dy] = [ball.spot[0] - p[k], ball.spot[1] - p[k + 1]];
          const far = Math.hypot(dx, dy) || 1;
          // Everyone who can help goes, at the speed that gets him there as the ball does; a man in man coverage across the field stays with his own.
          const left = Math.max(0.06, lands - t);
          if (cover.jobs[MEN[i]].do !== 'man' || far < 9) aim(i, p[k], p[k + 1], TOP, ACCEL, dx / left, dy / left);
        }
      }
    }

    // Everyone steps, no harder than he can.
    for (let i = 0; i < N; i++) {
      const k = i * STRIDE;
      const free = onOffense(i) && !LINE.includes(i) && !(holder >= 0 && holder !== QB);
      const n = i * 6;
      const [gx, gy, top, accel, wx, wy] = [target[n], target[n + 1], target[n + 2], target[n + 3], target[n + 4], target[n + 5]];
      const [dx, dy] = [gx - p[k], gy - p[k + 1]];
      const far = Math.hypot(dx, dy) || 1e-6;
      if (!free) {
        const close = Math.sqrt(2 * accel * 0.7 * far);
        let [ux, uy] = [wx + (dx / far) * close, wy + (dy / far) * close];
        const u = Math.hypot(ux, uy);
        if (u > top) { ux *= top / u; uy *= top / u; }
        let [ax, ay] = [ux - p[k + 2], uy - p[k + 3]];
        const a = Math.hypot(ax, ay);
        const most = accel * DT;
        if (a > most) [ax, ay] = [(ax / a) * most, (ay / a) * most];
        p[k + 2] += ax; p[k + 3] += ay;
      }
      let [vx, vy] = [p[k + 2], p[k + 3]];
      if (free) {
        // Knocked off his route, he works back to it, no faster than he can run.
        vx += dx * 3; vy += dy * 3;
        const v = Math.hypot(vx, vy);
        const most = Math.max(9, Math.hypot(p[k + 2], p[k + 3]));
        if (v > most) { vx *= most / v; vy *= most / v; }
      }
      p[k] += vx * DT; p[k + 1] += vy * DT;
      p[k + 5] += Math.hypot(vx, vy) * DT;
    }
    // Nobody stands in anybody's space; the man with the ball holds his line.
    for (let round = 0; round < 3; round++)
      for (let i = 0; i < N; i++)
        for (let j = i + 1; j < N; j++) {
          // Gone through a quarter of a million times a play, so with no arrays made on the way.
          const a = i * STRIDE;
          const b = j * STRIDE;
          const dx = p[b] - p[a];
          const dy = p[b + 1] - p[a + 1];
          if (dx >= ROOM || dx <= -ROOM || dy >= ROOM || dy <= -ROOM) continue;
          const far = Math.hypot(dx, dy) || 0.01;
          if (far >= ROOM) continue;
          const push = Math.min(ROOM - far, 0.07);
          const [wi, wj] = [i === holder || i === QB ? 0 : 1, j === holder || j === QB ? 0 : 1];
          const all = wi + wj || 1;
          p[a] -= (dx / far) * push * (wi / all); p[a + 1] -= (dy / far) * push * (wi / all);
          p[b] += (dx / far) * push * (wj / all); p[b + 1] += (dy / far) * push * (wj / all);
        }

    // Which way each man looks: up the field on offense, at the passer in a zone, and the way he runs once he runs.
    for (let i = 0; i < N; i++) {
      const k = i * STRIDE;
      const v = Math.hypot(p[k + 2], p[k + 3]);
      const toBall = Math.atan2(p[QB * STRIDE] - p[k], p[QB * STRIDE + 1] - p[k + 1]);
      const run_ = Math.atan2(p[k + 2], p[k + 3]);
      let want = onOffense(i) ? (LINE.includes(i) || i === QB ? 0 : v > 1 ? run_ : p[k + 4]) : v > 4.8 ? run_ : toBall;
      if (i === QB && ball) want = Math.atan2(ball.spot[0] - p[k], ball.spot[1] - p[k + 1]);
      let turn = want - p[k + 4];
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      p[k + 4] += clamp(turn, -9 * DT, 9 * DT);
    }
    frames.push(p.slice());

    // What happened this moment.
    if (ball && holder < 0 && t >= lands) {
      let [near, nd] = [-1, 99];
      for (let j = 0; j < N; j++) {
        if (onOffense(j)) continue;
        const far = Math.hypot(p[j * STRIDE] - ball.spot[0], p[j * STRIDE + 1] - ball.spot[1]);
        if (far < nd) [near, nd] = [j, far];
      }
      out.gap = nd;
      out.near = near;
      const r = who(ball.to);
      // A defender who gets there on the passer's side of the receiver has the better claim to it.
      const inFront = Math.hypot(p[near * STRIDE] - ball.from[0], p[near * STRIDE + 1] - ball.from[1]) < Math.hypot(ball.spot[0] - ball.from[0], ball.spot[1] - ball.from[1]) - 0.6;
      if (nd < TIGHT) {
        out.end = inFront ? 'picked off' : 'broken up';
        holder = QB;
        out.duration = Math.min(LONGEST, t + 0.7);
        tackled = -2;
      } else {
        // Turning to take the ball in costs him some of his speed.
        holder = r;
        out.end = 'caught';
        p[r * STRIDE + 2] *= 0.7; p[r * STRIDE + 3] *= 0.7;
      }
    }
    if (out.end === 'caught') {
      const r = who(ball!.to);
      out.gain = Math.max(tackled >= 0 ? out.gain : -9, p[r * STRIDE + 1]);
      if (tackled < 0) for (let j = 0; j < N; j++) {
        if (onOffense(j) || Math.hypot(p[j * STRIDE] - p[r * STRIDE], p[j * STRIDE + 1] - p[r * STRIDE + 1]) > TACKLE) continue;
        if (t < lands + 0.1) continue;
        tackled = j;
        out.duration = Math.min(LONGEST, t + 0.6);
        break;
      }
    }
    if (!ball && out.end === 'whistle') for (let j = 0; j < N; j++) {
      if (onOffense(j) || cover.jobs[MEN[j]].do !== 'rush') continue;
      if (Math.hypot(p[j * STRIDE] - p[QB * STRIDE], p[j * STRIDE + 1] - p[QB * STRIDE + 1]) > 1.05) continue;
      out.end = 'sacked';
      out.gain = p[QB * STRIDE + 1];
      out.duration = t + 0.3;
      break;
    }
    if (t >= out.duration) break;
  }
  out.duration = (frames.length - 1) * DT;
  return out;
}

/** The line-up at time t, between two moments. */
export function frameAt(r: Run, t: number, into: Float32Array): Float32Array {
  const f = clamp(t / DT, 0, r.frames.length - 1);
  const i = Math.floor(f);
  const [a, b, u] = [r.frames[i], r.frames[Math.min(r.frames.length - 1, i + 1)], f - i];
  for (let k = 0; k < into.length; k++) into[k] = a[k] + (b[k] - a[k]) * u;
  return into;
}

/** Where the ball is at t and how high, or nothing while a receiver has it. The arc is the one gravity gives a ball thrown and caught at shoulder height. */
export function ballAt(r: Run, t: number): [number, number, number] | null {
  if (t < 0) return [0, -0.6, 0.15];
  const at = (id: number, s: number) => { const f = r.frames[Math.max(0, Math.min(r.frames.length - 1, Math.round(s / DT)))]; return [f[id * STRIDE], f[id * STRIDE + 1]]; };
  if (t < 0.3) {
    const [x, y] = at(QB, 0.3);
    const k = t / 0.3;
    return [x * k, -0.8 + (y + 0.8) * k, 0.4 + 0.9 * k];
  }
  const b = r.thrown;
  if (!b || t < b.t) return null;
  const k = Math.min(1, (t - b.t) / b.air);
  if (k >= 1 && r.end === 'caught') return null;
  const s = k * b.air;
  const high = 1.9 + (1.5 - 1.9) * k + 0.5 * 10.72 * s * (b.air - s);
  const late = Math.max(0, t - b.t - b.air);
  // Broken up, it falls dead.
  return [b.spot[0] * k + b.from[0] * (1 - k) + (r.end === 'broken up' ? late * 1.5 : 0), b.spot[1] * k + b.from[1] * (1 - k), r.end === 'broken up' ? Math.max(0.12, high + 0.8 * late - 5.4 * late * late) : high];
}
