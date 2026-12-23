// Lesson 2, The link that took a website down: one HTTPS request laid out in
// time, and the arithmetic of the lesson's queues. The single server whose
// waiting grows as it nears full load is slashdot-queue.ts, and the web tier in
// front of a database, where one box saturates first, is slashdot-flow.ts.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { mm1Time } from 'sysdiagram/queueing';
import { System } from './diagram';
import { COL, type ColorKey } from './kit';
import { deep, LOOK, TONE } from './look';

/** One HTTPS request from Seattle to a server in Virginia, ms: [label, start, end, colour]. */
export const REQUEST: readonly (readonly [string, number, number, ColorKey])[] = [
  ['DNS lookup', 0, 30, 'soft'],
  ['TCP handshake: one round trip', 30, 100, 'request'],
  ['TLS 1.3 handshake: one more', 100, 170, 'request'],
  ['The request crosses the country', 170, 205, 'request'],
  ['The server works', 205, 217, 'busy'],
  ['   of which a database query', 209, 212, 'data'],
  ['The reply comes back', 217, 252, 'answer'],
];

/** Utilisation over a recent window: how busy each part was in the last `windowMs` of system time. */
export class Busy {
  private marks: { t: number; busy: Map<string, number> }[] = [];
  constructor(private windowMs = 2000) {}
  sample(sys: System): Map<string, number> {
    const now = { t: sys.now, busy: new Map([...sys.parts.values()].map((p) => [p.id, p.busyMs])) };
    this.marks.push(now);
    while (this.marks.length > 2 && this.marks[1].t <= sys.now - this.windowMs) this.marks.shift();
    const old = this.marks[0];
    const out = new Map<string, number>();
    const dt = now.t - old.t;
    for (const p of sys.parts.values()) out.set(p.id, dt > 0 ? (p.busyMs - (old.busy.get(p.id) ?? 0)) / (p.servers * dt) : 0);
    return out;
  }
}

/** Time a request spends at a server that is busy a share `rho` of the time, as a multiple of its service time: 1 / (1 − ρ). */
export const slowdown = (rho: number) => mm1Time(rho, 1);

/** Little's law, solved for what a pool must hold: requests a second × seconds each. */
export const inFlight = (perSec: number, seconds: number) => perSec * seconds;

/**
 * What a server doing `serviceMs` of work on requests arriving at random `rate` a second really delivers,
 * measured by running the same model for `seconds` of its own clock. A few seconds of a busy server are too
 * few to show the long-run curve (the line it builds takes seconds to come and go), so the live figure
 * measures this way, not from the slow-motion run on screen.
 */
export function measureServer(rate: number, serviceMs: number, linkMs: number, seconds = 1800, seed = 2) {
  const sys = new System({
    parts: [
      { id: 'users', kind: 'client', x: 0, y: 0, rps: rate, timeoutMs: 1e9 },
      { id: 'srv', kind: 'server', x: 1, y: 0, serviceMs, servers: 1 },
    ],
    links: [{ from: 'users', to: 'srv', ms: linkMs }],
    seed,
    keepMs: seconds * 1000,
  });
  sys.run(seconds * 1000);
  const s = sys.stats(seconds * 1000);
  return { median: s.p50 - 2 * linkMs, p99: s.p99 - 2 * linkMs, mean: s.mean - 2 * linkMs, count: s.count };
}
/** The single server's work on a request, and the way to it, ms. */
export const SERVICE = 20;
export const LINK = 25;
/** How many requests the database will hold waiting; the next one is turned away. */
export const DB_QUEUE = 40;

export const FIGS = {
  'slashdot-request': () => {
    const s = LOOK.still(400, 318);
    const X = (ms: number) => 14 + ms * 1.44;
    const parts: SVGElement[] = [svg('rect', { x: X(0), y: 14, width: X(252) - X(0), height: 210, fill: '#ffffff', opacity: 0.4 })];
    for (const t of [0, 50, 100, 150, 200, 250]) parts.push(line(X(t), 14, X(t), 224, TONE.ink, 0.8, { opacity: 0.18 }), LOOK.soft(X(t), 240, `${t}${t ? '' : ' ms'}`, { anchor: t ? 'middle' : 'start' }));
    parts.push(line(X(0), 224, X(252), 224, TONE.ink, 1.3));
    REQUEST.forEach(([what, a, b, c], i) => {
      const y = 22 + i * 29;
      const [x, w] = [X(a), Math.max(4, X(b) - X(a))];
      const inside = w > 42;
      const early = a < 60;
      const ms = `${b - a} ms`;
      parts.push(svg('rect', { x, y, width: w, height: 18, fill: COL[c] }));
      if (inside) parts.push(LOOK.ink(x + w / 2, y + 13.5, ms, { anchor: 'middle', color: '#ffffff' }));
      if (what.startsWith('TLS')) {
        // The one name too long for the space before its bar.
        parts.push(LOOK.ink(x - 7, y + 7, 'TLS 1.3 handshake:', { anchor: 'end', edge: '#edf3f7' }), LOOK.ink(x - 7, y + 21, 'one more round trip', { anchor: 'end', edge: '#edf3f7' }));
        return;
      }
      // Early steps are named after their bar, late ones before it.
      parts.push(LOOK.ink(early ? x + w + 7 : x - 7, y + 13.5, inside ? what.trim() : early ? `${ms}  ${what.trim()}` : `${what.trim()}  ${ms}`, { anchor: early ? 'start' : 'end', as: what.startsWith(' ') ? 'note' : 'name', color: inside ? TONE.ink : deep(c), edge: '#edf3f7' }));
    });
    // The same 252 ms added up by what they were spent on.
    const sums: readonly (readonly [number, ColorKey])[] = [[30, 'soft'], [210, 'request'], [12, 'busy']];
    let at = 0;
    for (const [ms, c] of sums) {
      parts.push(svg('rect', { x: X(at) + 0.7, y: 256, width: ms * 1.44 - 1.4, height: 14, fill: COL[c] }));
      at += ms;
    }
    parts.push(
      LOOK.ink(X(0), 285, 'DNS 30', { color: deep('soft') }), LOOK.ink(X(135), 285, 'three trips across the country 210', { anchor: 'middle', color: deep('request') }), LOOK.ink(X(252), 285, 'work 12', { anchor: 'end', color: deep('busy') }),
      LOOK.soft(X(0), 308, 'A second request on the same connection: 82 ms.'));
    s.svg.append(...parts);
    return { node: s.node };
  },
};
