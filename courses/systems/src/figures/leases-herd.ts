// Lesson 15, The key that was just deleted: a hot key's herd. The readers' road
// runs from the web servers to the cache and on to the database, with a chart
// of the queries under it. What the reader should work out: the database
// shares its time, so every reader sent to it delays the one query that would
// refill the cache; a lease sends one. Goal 'calm'.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import type { FigureContext } from 'didactics/figure';
import { block } from 'sysdiagram/block';
import { axes } from '../../../../models/diagram-art/src/axes';
import type { Pt } from '../../../../models/diagram-art/src/lines';
import { PACE, TRAIL, traffic, type Mover } from '../../../../models/diagram-art/src/traffic';
import { DIAGRAM } from './diagram';
import { deep, LOOK, TONE } from './look';
import { animate, COL, figure, guessFirst, pick, player, slider, tint, type Task } from './kit';
import { herd, herdText, many, sec, type HerdRun } from './leases';

/** Where the three machines stand, all at one height. */
const STAND = { web: 46, cache: 196, db: 344, y: 112 };

function herdFigure(ctx: FigureContext, t: Task) {
  const f = LOOK.frame(400, 346, 4);
  const g = svg('g');
  let reads = 20000;
  let leases = false;
  let now = 0;
  let runs = { off: herd({ reads, leases: false }), on: herd({ reads, leases: true }) };
  const ax = axes(LOOK, {
    x: 52, y: 196, w: 330, h: 106,
    across: { from: 0, to: 2000, marks: [0, 500, 1000, 1500, 2000].map((v) => [v, v ? `${v / 1000} s` : '0'] as const), name: 'time since the key expired' },
    up: { from: 0.5, to: 100000, log: true, marks: [1, 10, 100, 1000, 10000, 100000].map((v) => [v, v >= 1000 ? `${v / 1000}k` : String(v)] as const), name: 'Queries in the database at once' },
  });
  const cars = traffic();
  const place = (kind: 'client' | 'cache' | 'db', x: number) => {
    const b = block(kind, 50, 32, 0, DIAGRAM, DIAGRAM.fill![kind]).node;
    b.setAttribute('transform', `translate(${x} ${STAND.y})`);
    return b;
  };
  const road = (a: number, b: number) => svg('rect', { x: a, y: STAND.y - 11, width: b - a, height: 22, fill: tint(TONE.ink, 0.09) });
  const middle = { anchor: 'middle' } as const;
  f.svg.append(...ax.ground, road(STAND.web, STAND.cache), road(STAND.cache, STAND.db), cars.node, place('client', STAND.web), place('cache', STAND.cache), place('db', STAND.db),
    LOOK.ink(STAND.web, 148, 'Web servers', middle), LOOK.ink(STAND.cache, 148, 'memcache', middle), LOOK.ink(STAND.db, 148, 'Database', middle), g);
  let open = () => false;
  const run = () => (leases ? runs.on : runs.off);
  /** The queries the database holds as a crowd: a square for each thousand, the last one filled as far as it goes. */
  const crowd = (n: number) => {
    const [x, y, p] = [268, 34, 6];
    let d = '';
    for (let i = 0; i < Math.ceil(n / 1000); i++) {
      const k = Math.min(1, n / 1000 - i);
      d += `M${x + (i % 20) * p},${y + (4 - Math.floor(i / 20)) * p + 5}h5v${(-5 * k).toFixed(1)}h-5Z`;
    }
    return svg('path', { d, fill: COL.busy });
  };
  const paint = () => {
    const r = run();
    const inDb = r.inflight[Math.min(r.inflight.length - 1, Math.round(now))];
    const missing = now < r.refilledAt;
    const parts: SVGElement[] = [
      LOOK.ink(12, 22, `${many(reads)} reads a second`), LOOK.soft(12, 38, 'all of the same key'),
      LOOK.ink(388, 22, `${many(inDb)} ${inDb === 1 ? 'query' : 'queries'} at once`, { anchor: 'end', color: inDb > 100 ? deep('error') : TONE.ink }),
      svg('rect', { x: 266, y: 31, width: 122, height: 33, fill: '#f7fafc', 'fill-opacity': 0.8, stroke: TONE.soft, 'stroke-width': 1 }), crowd(inDb),
      LOOK.soft(388, 79, 'a square is 1,000', { anchor: 'end' }),
      LOOK.ink(STAND.cache, 164, missing ? (leases && now >= 1 ? 'missing; 1 lease given' : 'the key is missing') : 'holds the key', { ...middle, color: deep(missing ? 'error' : 'cache') }),
    ];
    if (!open()) return redraw(g, ...parts, LOOK.soft(217, 240, 'Lock in a guess to see the run.', middle));
    const series = (h: HerdRun) => h.inflight.map((v, ms): Pt => [ms, Math.max(0.6, v)]).filter((_, ms) => ms % 5 === 0);
    const [off, on] = [ax.curve(series(runs.off), COL.error, leases ? 1.4 : 2.8), ax.curve(series(runs.on), COL.answer, leases ? 2.8 : 1.4)];
    const dead = Math.min(1950, Number.isFinite(runs.off.refilledAt) ? runs.off.refilledAt : 1950);
    parts.push(...(leases ? [off, on] : [on, off]),
      LOOK.ink(ax.X(dead) - 4, ax.Y(runs.off.peak) + 18, 'leases off', { anchor: 'end', color: deep('error'), edge: '#eef3f7' }), LOOK.ink(ax.X(120), ax.Y(1) - 6, 'leases on: 1 query', { color: deep('answer'), edge: '#eef3f7' }),
      line(ax.X(now), 196, ax.X(now), 302, COL.clock, 1.6, { 'stroke-dasharray': '4 3' }));
    redraw(g, ...parts);
    f.readout.textContent = herdText(r, leases);
    if (t.goal === 'calm' && leases && now >= 1900) t.done();
  };
  // Reads on the roads. A hit goes back green; a miss goes on to the database, or with leases, goes back to wait.
  interface Trip { a: number; b: number; gone: number; color: string; end?: () => void }
  let trips: Trip[] = [];
  let due = 0;
  let asked = false;
  const go = (a: number, b: number, color: string, end?: () => void) => trips.push({ a, b, gone: 0, color, end });
  animate(f.svg, ctx, (dt) => {
    const missing = now < run().refilledAt;
    if (!missing) asked = false;
    if (open() && (due -= dt) <= 0) {
      due = 0.17;
      go(STAND.web, STAND.cache, COL.request, () => {
        if (now >= run().refilledAt) go(STAND.cache, STAND.web, COL.answer);
        else if (!leases || !asked) {
          asked = true;
          go(STAND.cache, STAND.db, COL.request);
        } else go(STAND.cache, STAND.web, COL.busy);
      });
    }
    trips = trips.filter((x) => {
      if ((x.gone += dt * PACE) < Math.abs(x.b - x.a)) return true;
      x.end?.();
      return false;
    });
    cars.draw(trips.map((x): Mover => {
      const way = Math.sign(x.b - x.a);
      return { key: x, x: x.a + way * x.gone, y: STAND.y + 5.4 * way, angle: way > 0 ? 0 : 180, color: x.color, trail: Math.min(TRAIL, x.gone) };
    }));
  });
  const rate = slider('Reads a second', { min: 1000, max: 50000, scale: 'log', step: 100, value: reads, color: 'request', show: (v) => many(v), onInput: (v) => {
    reads = v;
    runs = { off: herd({ reads, leases: false }), on: herd({ reads, leases: true }) };
    paint();
  } });
  const time = slider('Time', 0, 2000, 2, 0, (v) => sec(v), (v) => {
    now = v;
    paint();
  }, 'clock');
  const play = player(time, ctx, { seconds: 8 });
  const mode = pick(['Leases off', 'Leases on'], 0, (i) => {
    leases = i === 1;
    paint();
  });
  f.controls.append(mode.node, play.node, time.node, rate.node);
  paint();
  open = guessFirst(t, f, {
    ask: 'The key is read 20,000 times a second; refilling it takes a 50 ms query; the database runs 100 queries at full speed. With no leases, how long is the key missing?',
    options: ['About 50 ms', 'About half a second', 'Tens of seconds'],
    answer: 2,
    sliders: [time, rate],
    hidden: [mode.node],
    after: () => paint(),
  });
  return f.node;
}

export const FIGS = { 'leases-herd': figure(['calm'], (ctx, t) => herdFigure(ctx, t)) };
