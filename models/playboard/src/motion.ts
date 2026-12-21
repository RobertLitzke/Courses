// Where every player is through the whole play, past the end of his written
// path. A play's paths say what each player sets out to do; most end well
// before the whistle (a block met, a drop reached), and a board that froze
// them there would show a field of statues around a lone runner. So once a
// player's path runs out:
//
// - a defender locked on a blocker keeps driving toward the ball, slowly,
//   and the blocker stays on him;
// - a free defender pursues the ball carrier once the ball is run, caught or
//   kicked, and stops when he reaches him; while the passer still holds it,
//   he squeezes toward the nearest receiver instead;
// - a blocker whose path ends on a defender stays on that defender;
// - any other offensive player jogs toward a runner to look for someone to
//   block, and otherwise holds his spot;
// - after an interception the offense chases the defender with the ball.
//
// Blockers are also kept a disc's width off the defender they meet, so
// neither hides the other, always on the side they came from; the ball
// carrier never is, so that he runs a clean line and the tacklers reach him.
// Last, any two players who would still overlap are eased apart (the ball
// carrier holds his line and the other gives way).
//
// Nothing here changes a path or the diagram: it fills in what the paths
// leave out, worked out once per play at fifty moments a second.

import { at, ballAt, endOf, firstMoment, type Play, type PlayerDef } from './play';

/** Seconds between the worked-out moments. */
const DT = 1 / 50;
/** Closest a blocker's path ends to a defender, in yards, for the two to count as locked. */
const LOCK = 2.2;
/** How far apart a blocker's disc and a defender's are kept, in yards. */
export const ENGAGED = 1.6;
/** A free defender's top speed in pursuit, yards a second, and how close he gets. */
const PURSUE = 5.5;
const TACKLE = 1.3;
/** A locked pair's drive toward the ball, yards a second, and how close it gets. */
const GRIND = 0.9;
const GRIND_STOP = 1.8;
/** A cover man squeezing a receiver while the passer holds the ball. */
const SQUEEZE = 1.4;
const SQUEEZE_STOP = 1.8;
const SQUEEZE_RANGE = 8;
/** An offensive player jogging toward the runner, yards a second, and how close he gets. */
const JOG = 3;
const JOG_STOP = 3;
/** The fastest a disc is moved to keep it off a defender, yards a second. */
const TOP = 13;
/** The least distance between two discs, in yards, about a disc's width. */
export const SPACE = 1.0;
/** How fast that push can grow or fade, yards a second. */
const EASE = 8;
/** Seconds to reach full speed from a standstill. */
const RAMP = 0.35;

type Pt = [number, number];

export interface Track {
  /** Where a player is drawn at time t. */
  at(id: string, t: number): Pt;
  /** The places he has been from the snap (or the play's first moment) up to t, for his trail. */
  trail(id: string, t: number): Pt[];
}

const cache = new WeakMap<Play, Track>();

/** The whole play's motion, worked out once per play (and per what-if, since each is its own play). */
export function track(play: Play): Track {
  let t = cache.get(play);
  if (!t) cache.set(play, (t = work(play)));
  return t;
}

const lastKey = (p: PlayerDef) => p.path[p.path.length - 1][2];
const dist = (a: readonly [number, number], b: readonly [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function work(play: Play): Track {
  const t0 = firstMoment(play);
  const steps = Math.max(1, Math.ceil((play.duration - t0) / DT));
  const byId = new Map(play.players.map((p) => [p.id, p]));
  const offense = play.players.filter((p) => p.side === 'offense');
  const defense = play.players.filter((p) => p.side === 'defense');
  const blockers = offense.filter((p) => endOf(p) === 'block');
  const receivers = offense.filter((p) => endOf(p) === 'arrow');
  const firstHolder = play.ball[0]?.to;
  const frames: Map<string, Pt>[] = [];
  const glued = new Map<string, { to: string; dx: number; dy: number }>();
  const locked = new Set<string>();
  const done = new Set<string>();
  const moving = new Map<string, number>();
  const offsets = new Map<string, Pt>();
  let rawPrev = new Map<string, Pt>();
  const ramp = (id: string, t: number) => {
    if (!moving.has(id)) moving.set(id, t);
    const u = Math.min(1, (t - moving.get(id)! + DT) / RAMP);
    return u * u * (3 - 2 * u);
  };
  const step = (id: string, t: number, from: Pt, to: Pt | undefined, speed: number, stop: number): Pt => {
    if (!to) {
      moving.delete(id);
      return from;
    }
    return toward(from, to, speed * ramp(id, t) * DT, stop);
  };

  // Whom to chase: whoever has the ball once it has been handed or thrown on from the first holder,
  // or the first holder once he crosses the line (or always, on a kick); the catcher while a pass is in the air.
  const runner = (t: number, now: Map<string, Pt>): string | undefined => {
    const b = ballAt(play, t);
    if (b.air) {
      const m = [...play.ball].reverse().find((x) => x.t <= t);
      if (!m || (m === play.ball[0] && play.start !== 'kick')) return undefined;
      return m.to;
    }
    const h = b.holder;
    if (!h || t <= 0) return undefined;
    if (byId.get(h)?.side === 'defense' || play.start === 'kick' || h !== firstHolder) return h;
    return (now.get(h)?.[1] ?? 0) > 0 ? h : undefined;
  };

  let prev = new Map<string, Pt>();
  for (let i = 0; i <= steps; i++) {
    const t = Math.min(play.duration, t0 + i * DT);
    const now = new Map<string, Pt>();
    for (const p of play.players) if (i === 0 || t <= lastKey(p)) now.set(p.id, at(p.path, t));
    const onPath = new Set(now.keys());
    const rawNow = new Map(now);
    const chase = runner(t, now);
    const chaser = chase ? byId.get(chase)!.side : undefined;
    const where = (id: string) => now.get(id) ?? prev.get(id);
    const holder = ballAt(play, t).holder;
    const passer = holder && byId.get(holder)?.side === 'offense' ? where(holder) : undefined;

    for (const p of defense) {
      if (now.has(p.id)) continue;
      const here = prev.get(p.id)!;
      if (!done.has(p.id)) {
        done.add(p.id);
        if (blockers.some((o) => lastKey(o) <= t + 0.6 && dist(at(o.path, lastKey(o)), here) < LOCK)) locked.add(p.id);
      }
      if (chaser === 'defense') {
        now.set(p.id, chase === p.id ? here : step(p.id, t, here, where(chase!), JOG, JOG_STOP));
      } else if (locked.has(p.id)) {
        now.set(p.id, step(p.id, t, here, chase ? where(chase) : passer, GRIND, GRIND_STOP));
      } else if (chase) {
        now.set(p.id, step(p.id, t, here, where(chase), PURSUE, TACKLE));
      } else {
        // The passer still has it: squeeze the nearest receiver in range.
        let near: Pt | undefined, nd = SQUEEZE_RANGE;
        for (const r of receivers) {
          if (r.id === holder) continue;
          const q = where(r.id)!;
          const d = dist(q, here);
          if (d < nd && q[1] > 0) [near, nd] = [q, d];
        }
        now.set(p.id, step(p.id, t, here, near, SQUEEZE, SQUEEZE_STOP));
      }
    }
    for (const p of offense) {
      if (now.has(p.id)) continue;
      const here = prev.get(p.id)!;
      if (!done.has(p.id)) {
        done.add(p.id);
        if (endOf(p) === 'block') {
          let best: string | undefined, bd = LOCK;
          for (const d of defense) {
            const dd = dist(where(d.id)!, here);
            if (dd < bd) [best, bd] = [d.id, dd];
          }
          if (best) {
            const d = where(best)!;
            glued.set(p.id, { to: best, dx: here[0] - d[0], dy: here[1] - d[1] });
          }
        }
      }
      const g = glued.get(p.id);
      if (chaser === 'defense') {
        glued.delete(p.id);
        now.set(p.id, step(p.id, t, here, where(chase!), PURSUE, TACKLE));
      } else if (g) {
        const d = where(g.to)!;
        now.set(p.id, [d[0] + g.dx, d[1] + g.dy]);
      } else {
        now.set(p.id, step(p.id, t, here, chase && chase !== p.id ? where(chase) : undefined, JOG, JOG_STOP));
      }
    }

    // Keep each blocker a disc's width off the nearest defender, on the side he was on a moment ago.
    if (t > 0) {
      for (const p of blockers) {
        if (p.id === holder) continue;
        const q = now.get(p.id)!;
        let near: Pt | undefined, nd = ENGAGED;
        for (const d of defense) {
          const dq = now.get(d.id)!;
          const dd = dist(q, dq);
          if (dd < nd) [near, nd] = [dq, dd];
        }
        let want: Pt = q;
        if (near) {
          const from = prev.get(p.id) ?? q;
          let ux = from[0] - near[0], uy = from[1] - near[1];
          let len = Math.hypot(ux, uy);
          if (len < 0.05) [ux, uy, len] = [q[0] - near[0], q[1] - near[1] - 0.1, Math.hypot(q[0] - near[0], q[1] - near[1] - 0.1)];
          // Blend toward where his path takes him, so he slides round the defender rather than sticking.
          const vx = q[0] - near[0], vy = q[1] - near[1], vl = Math.hypot(vx, vy);
          if (vl > 0.05 && ux * vx + uy * vy > 0) [ux, uy, len] = [ux / len + vx / vl, uy / len + vy / vl, Math.hypot(ux / len + vx / vl, uy / len + vy / vl)];
          want = [near[0] + (ux * ENGAGED) / len, near[1] + (uy * ENGAGED) / len];
        }
        // Never faster than a player can move, so a disc slides round a defender instead of jumping past him.
        const was = prev.get(p.id);
        const move = was ? dist(want, was) : 0;
        now.set(p.id, was && move > TOP * DT ? [was[0] + ((want[0] - was[0]) * TOP * DT) / move, was[1] + ((want[1] - was[1]) * TOP * DT) / move] : want);
      }
    }
    if (t > 0) separate(now, holder, onPath, offsets, prev, rawPrev, rawNow);
    rawPrev = rawNow;
    frames.push(now);
    prev = now;
  }

  const index = (t: number) => Math.max(0, Math.min(steps, (t - t0) / DT));
  const sample = (id: string, f: number): Pt => {
    const i = Math.floor(f), j = Math.min(steps, i + 1), u = f - i;
    const a = frames[i].get(id)!, b = frames[j].get(id)!;
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  };
  return {
    at: (id, t) => sample(id, index(t)),
    trail(id, t) {
      const out: Pt[] = [];
      const end = index(t);
      for (let i = 0; i < end; i += 2) out.push(frames[i].get(id)!);
      out.push(sample(id, end));
      return out;
    },
  };
}

/**
 * Push apart any two discs closer than SPACE, so that no two players are
 * drawn on top of each other when paths cross or a pursuer meets a blocker.
 * The ball carrier is never moved (he runs his line; others give way). A
 * player on his written path keeps the push from one moment to the next as
 * an offset, and no push changes faster than EASE, so nobody jumps.
 */
function separate(now: Map<string, Pt>, holder: string | undefined, onPath: Set<string>, offsets: Map<string, Pt>, prev: Map<string, Pt>, rawPrev: Map<string, Pt>, rawNow: Map<string, Pt>): void {
  const ids = [...now.keys()];
  const raw = new Map(now);
  const base = new Map<string, Pt>();
  for (const id of ids) {
    const r = raw.get(id)!;
    const o = onPath.has(id) ? offsets.get(id) : undefined;
    base.set(id, o ? [r[0] + o[0], r[1] + o[1]] : r);
  }
  const want = new Map(base);
  for (let round = 0; round < 3; round++) {
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = want.get(ids[i])!, b = want.get(ids[j])!;
        let dx = b[0] - a[0], dy = b[1] - a[1];
        let d = Math.hypot(dx, dy);
        if (d >= SPACE) continue;
        if (d < 1e-6) [dx, dy, d] = [0.01, 0, 0.01];
        const fixA = ids[i] === holder, fixB = ids[j] === holder;
        if (fixA && fixB) continue;
        const push = SPACE - d;
        const ka = fixA ? 0 : fixB ? 1 : 0.5, kb = fixB ? 0 : fixA ? 1 : 0.5;
        want.set(ids[i], [a[0] - (dx / d) * push * ka, a[1] - (dy / d) * push * ka]);
        want.set(ids[j], [b[0] + (dx / d) * push * kb, b[1] + (dy / d) * push * kb]);
      }
    }
  }
  const most = EASE * DT;
  for (const id of ids) {
    const b = base.get(id)!, w = want.get(id)!;
    let dx = w[0] - b[0], dy = w[1] - b[1];
    const d = Math.hypot(dx, dy);
    if (d > most) [dx, dy] = [(dx * most) / d, (dy * most) / d];
    // Off his path, an eased offset drifts back to nothing.
    const o = onPath.has(id) ? offsets.get(id) : undefined;
    let f: Pt = [b[0] + dx, b[1] + dy];
    if (o && d < 1e-6) {
      const ol = Math.hypot(o[0], o[1]);
      const back = Math.min(ol, most);
      if (ol > 1e-6) f = [b[0] - (o[0] * back) / ol, b[1] - (o[1] * back) / ol];
    }
    // And never faster, all told, than he was already moving (or TOP).
    const was = prev.get(id), rp = rawPrev.get(id);
    if (was && id !== holder) {
      const r = rawNow.get(id) ?? raw.get(id)!;
      const own = rp && onPath.has(id) ? Math.hypot(r[0] - rp[0], r[1] - rp[1]) * 1.15 : 0;
      const cap = Math.max(TOP * DT, own);
      const m = Math.hypot(f[0] - was[0], f[1] - was[1]);
      if (m > cap) f = [was[0] + ((f[0] - was[0]) * cap) / m, was[1] + ((f[1] - was[1]) * cap) / m];
    }
    now.set(id, f);
    if (onPath.has(id)) {
      const r = raw.get(id)!;
      offsets.set(id, [f[0] - r[0], f[1] - r[1]]);
    } else offsets.delete(id);
  }
}

/** A step of at most `step` yards from `from` toward `to`, stopping `stop` yards short. */
function toward(from: Pt, to: Pt, step: number, stop: number): Pt {
  const d = dist(from, to);
  if (d <= stop || d < 1e-6) return from;
  const s = Math.min(step, d - stop);
  return [from[0] + ((to[0] - from[0]) * s) / d, from[1] + ((to[1] - from[1]) * s) / d];
}
