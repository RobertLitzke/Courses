// Lesson 2, The link that took a website down: one HTTPS request laid out in
// time, and the arithmetic of the lesson's queues. The single server whose
// waiting grows as it nears full load is slashdot-queue.ts, and the web tier in
// front of a database, where one box saturates first, is slashdot-flow.ts.

import { svg } from 'didactics/dom';
import { line, small, still } from 'didactics/draw';
import { mm1Time } from 'sysdiagram/queueing';
import { System } from './diagram';
import { COL, type ColorKey } from './kit';

/** One HTTPS request from Seattle to a server in Virginia, ms: [label, start, end, colour]. */
export const REQUEST: readonly (readonly [string, number, number, ColorKey])[] = [
  ['DNS lookup', 0, 30, 'request'],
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

const W = 440;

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
    const s = still(W, 250);
    const x0 = 150;
    const x1 = W - 14;
    const X = (ms: number) => x0 + (ms / 290) * (x1 - x0);
    const parts: SVGElement[] = [];
    for (const t of [0, 50, 100, 150, 200, 250]) parts.push(line(X(t), 14, X(t), 196, COL.grid, 1), small(X(t), 210, `${t} ms`, { anchor: 'middle', soft: true }));
    REQUEST.forEach(([what, a, b, c], i) => {
      const y = 20 + i * 25;
      parts.push(small(x0 - 6, y + 11, what.trim(), { anchor: 'end', soft: what.startsWith(' ') }));
      parts.push(svg('rect', { x: X(a), y: y + 2, width: Math.max(2, X(b) - X(a)), height: 13, rx: 2, fill: COL[c], opacity: 0.85 }));
      parts.push(small(X(b) + 4, y + 12, `${b - a} ms`, { fill: COL[c], bold: true }));
    });
    parts.push(small(x0, 236, 'A second request on the same connection: 82 ms.', { soft: true }));
    s.svg.append(...parts);
    return { node: s.node };
  },
};
