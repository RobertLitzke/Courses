// Lesson 2, Waiting in line: one server, requests arriving at random. What the
// reader should feel: the line outside a server barely shows for most of the
// range and then runs away well before the server is full. They turn the load
// up and the chart is drawn only as far as they have been, on an even scale,
// so the wall at the end is something they walk into. Goal 'ninety'.

import { svg } from 'didactics/dom';
import { line, redraw, type P } from 'didactics/draw';
import { mm1Quantile, mm1Time } from 'sysdiagram/queueing';
import { duration as sayMs } from 'sysdiagram/numbers';
import { System } from './diagram';
import { measureServer, SERVICE, LINK, slowdown } from './slashdot';
import { animate, COL, figure, slider, tint } from './kit';
import { TRAIL, traffic, type Mover } from '../../../../models/diagram-art/src/traffic';
import { deep, LOOK, machine, plot, TONE } from './look';

const duration = (ms: number) => (ms >= 995 ? `${(ms / 1000).toFixed(1)} s` : sayMs(ms));
/** New words in a label, only when they differ. */
const write = (label: SVGElement, s: string) => { if (label.textContent !== s) label.textContent = s; };
const W = 400;
const H = 362;
/** How long a request takes to cross the drawing, ms of the model's clock. The chart is of time at the server, so this changes nothing on it. */
const CROSSING = 130;
/** How much of the model's clock passes in a second on screen, ms: a crossing in 0.85 s, about 280 units a second. */
const PACE = 153;
/** Places drawn in the line before the rest are given as a number. */
const SHOWN = 22;
/** The lane going out, and the lane coming back. */
const ROAD = 52;
const BACK = 72;
const DOOR = 316;

const queueFigure = figure(['ninety'], (ctx, t) => {
  let rate = 15;
  const f = LOOK.frame(W, H, 4);
  const sys = new System({
    parts: [{ id: 'users', kind: 'client', x: 0, y: 0, rps: rate, timeoutMs: 20_000 }, { id: 'srv', kind: 'server', x: 0, y: 0, serviceMs: SERVICE, servers: 1 }],
    links: [{ from: 'users', to: 'srv', ms: CROSSING }], seed: 2,
  });

  /** The top of the chart, ms. */
  const TOP = 1000;
  const p = plot({
    x: 58, y: 150, w: 322, h: 162, fx: (v) => v, fy: (v) => v / TOP,
    xs: [[0, '0%'], [0.25, '25%'], [0.5, '50%'], [0.75, '75%'], [0.9, '90%'], [1, 'full']],
    ys: [[0, '0'], [200, '0.2 s'], [400, '0.4 s'], [600, '0.6 s'], [800, '0.8 s'], [1000, '1 s']],
  });
  const curve = (fn: (rho: number) => number, k = 1): P[] => Array.from({ length: 197 }, (_, i): P => [i / 200, fn(i / 200)]).filter(([r, v]) => r <= k + 1e-9 && v <= TOP);
  const mean = (r: number) => mm1Time(r, SERVICE);
  const p99 = (r: number) => mm1Quantile(r, SERVICE, 0.99);

  const cars = traffic();
  const lit = svg('g');
  const crowd = LOOK.soft(DOOR - 8, 98, '', { anchor: 'end' });
  const more = LOOK.ink(DOOR - 178, ROAD - 9, '', { anchor: 'end', color: '#94590a' });
  const strip = svg('g', {}, cars.node,
    machine({ x: 14, y: 46, w: 15, h: 28, deep: 9 }), machine({ x: 34, y: 52, w: 24, h: 22, deep: 9 }), lit,
    LOOK.ink(12, 98, 'Readers'), LOOK.ink(DOOR + 24, 98, 'Server', { anchor: 'middle' }),
    LOOK.soft(72, 98, 'answers', { color: COL.answer }), LOOK.soft(72, ROAD - 14, 'requests', { color: COL.request }), crowd, more);
  let window = -1;
  /** Work shorter than a blink still shows: the window stays lit a moment after it ends. */
  let glow = 0;
  const curves = svg('g');
  const marks = svg('g');
  f.svg.append(
    line(66, ROAD, DOOR, ROAD, tint(TONE.ink, 0.35), 1), line(66, BACK, DOOR, BACK, tint(TONE.ink, 0.35), 1), strip,
    ...p.ground, curves,
    p.curve([[0, 10 * SERVICE], [1, 10 * SERVICE]], COL.busy, 1.6, '5 4'), 
    marks,
    LOOK.ink(12, 138, 'Time at the server'), LOOK.soft(384, 350, 'how busy the server is', { anchor: 'end' }),
  );

  let meas = measureServer(rate, SERVICE, LINK);
  /** The highest load tried so far: the chart is drawn that far. */
  let been = 0;

  function chart(): void {
    const rho = (rate * SERVICE) / 1000;
    been = Math.max(been, rho);
    const mid = curve(mean, been);
    redraw(curves, p.between(mid, mid.map(([r]): P => [r, SERVICE]), '#f3b13f', 0.45), p.between([[0, SERVICE], [been, SERVICE]], [[0, 0], [been, 0]], TONE.ink, 0.3), p.curve(curve(p99, been), COL.model, 1.8), p.curve(mid, COL.ink));
    const here = p.X(rho);
    const [ya, yb] = [p.Y(Math.min(TOP, mean(rho))), p.Y(Math.min(TOP, p99(rho)))];
    const left = rho > 0.5;
    const near = { anchor: left ? 'end' : 'start', edge: tint('#f7fafc', 0.9) } as const;
    const x = here + (left ? -10 : 10);
    // The waiting at this load, as a bar from the work up to the average.
    redraw(marks,
      LOOK.soft(p.X(left ? 0.02 : 1) - (left ? 0 : 4), p.Y(10 * SERVICE) - 6, 'ten times the work', { color: deep('busy'), anchor: left ? 'start' : 'end' }),
      line(here, p.Y(0), here, yb, COL.request, 1.3, { 'stroke-dasharray': '3 3' }),
      line(here, p.Y(SERVICE), here, ya, COL.busy, 6),
      ...[[ya, meas.mean], [yb, meas.p99]].map(([, m]) => svg('circle', { cx: here, cy: p.Y(Math.min(TOP, m)), r: 4.4, fill: TONE.ink, stroke: '#ffffff', 'stroke-width': 1.4 })),
      LOOK.ink(x, Math.min(ya - 6, p.Y(60)), `average ${duration(mean(rho))}`, near),
      LOOK.soft(x, Math.max(164, Math.min(yb, p.Y(left ? 220 : 330)) - (rho > 0.8 ? -14 : 4)), `slowest 1 in 100: ${duration(p99(rho))}`, { ...near, color: COL.model }));
  }

  /** Each request that has waited keeps the row it joined, so the line only ever moves forward. */
  const row = new WeakMap<object, number>();
  let joined = 0;
  /** Requests that have stood past the last place drawn: they come into view from the back. */
  const late = new WeakSet<object>();

  /** How many wait on average: Little's law on the time spent waiting. */
  const usual = () => (rate / 1000) * (mean((rate * SERVICE) / 1000) - SERVICE);

  function road(dt = 0): void {
    const srv = sys.part('srv');
    const wait = srv.waiting.length;
    const moving = sys.wires.map((w): Mover => {
      const gone = Math.min(1, (sys.now - w.sent) / (w.arrive - w.sent)) * (DOOR - 82);
      return w.what === 'request'
        ? { key: w, x: 70 + gone, y: ROAD, angle: 0, color: COL.request, trail: Math.min(TRAIL, gone) }
        : { key: w, x: DOOR - 12 - gone, y: BACK, angle: 180, color: COL[w.what], trail: Math.min(TRAIL, gone) };
    });
    const ahead = [0, 0];
    for (const call of srv.waiting) if (!row.has(call)) row.set(call, joined++ % 2);
    for (const call of srv.waiting.slice(SHOWN)) late.add(call);
    cars.draw([...srv.waiting.slice(0, SHOWN).map((call): Mover => {
      const r = row.get(call)!;
      const [x, y] = [DOOR - 12 - ahead[r]++ * 14, ROAD - 6 - r * 14];
      return { key: call, x, y, color: COL.busy, from: late.has(call) ? [x - 14, y] : [DOOR - 12, ROAD] };
    }), ...moving]);
    glow = srv.busy ? 0.12 : glow - dt;
    if (window !== Number(glow > 0)) {
      window = Number(glow > 0);
      redraw(lit, machine({ x: DOOR, y: 36, w: 48, h: 44, deep: 15, windows: [window] }));
    }
    write(crowd, `${wait} waiting (average ${usual() < 9.5 ? Number(usual().toFixed(1)) : Math.round(usual())})`);
    write(more, wait > SHOWN ? `+${wait - SHOWN}` : '');
  }

  const say = () => {
    const rho = (rate * SERVICE) / 1000;
    const times = slowdown(rho);
    f.readout.textContent = `${Math.round(rho * 100)}% busy: a request that needs 20 ms of work takes ${duration(mean(rho))} on average, ${Number(times.toFixed(1))} times as long. `
      + (rho < 0.5 ? 'The line outside is mostly empty.' : rho < 0.75 ? 'At least half of that is waiting, and there is still hardly a line to see.' : rho < 0.9 ? 'There is spare time left, yet most of a request’s stay is now spent in line.' : 'The server still has idle moments, and nearly all of a request’s time goes to standing in line.');
  };

  const rs = slider('Requests a second', 2, 49, 1, rate, (v) => `${v} (${Math.round((v * SERVICE) / 10)}% busy)`, (v) => {
    rate = v;
    sys.setRate('users', v);
    meas = measureServer(v, SERVICE, LINK);
    // Time goes by unseen until the line is about as long as it usually is at this load: it takes a minute to build near the end.
    sys.run(4000);
    for (let i = 0; i < 600 && sys.part('srv').waiting.length < Math.round(usual()); i++) sys.run(200);
    chart();
    say();
    if (v * SERVICE >= 900 && t.goal === 'ninety') t.done();
  }, 'request');
  f.controls.append(rs.node);
  chart();
  say();
  animate(f.svg, ctx, (dt) => { sys.run(dt * PACE); road(dt); });
  road();
  return f.node;
});

export const FIGS = { 'slashdot-queue': queueFigure };
