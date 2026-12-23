// Lesson 2, Waiting in line: one server, requests arriving at random. What the
// reader should work out: time at a server is its work divided by the share of
// time it stands free, so waiting is small for most of the range and most of
// the time near the end. Guess first where the time doubles, then find it: the
// line outside the server and the amber waiting on the chart grow together.

import { svg } from 'didactics/dom';
import { line, redraw, type P } from 'didactics/draw';
import { mm1Quantile, mm1Time } from 'sysdiagram/queueing';
import { duration as sayMs } from 'sysdiagram/numbers';
import { System } from './diagram';
import { measureServer, SERVICE, LINK, slowdown } from './slashdot';
import { animate, COL, figure, guessFirst, slider, tint } from './kit';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { TRAIL, traffic, type Mover } from '../../../../models/diagram-art/src/traffic';
import { LOOK, machine, plot, TONE } from './look';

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

  const log = (v: number) => Math.log(v / 10) / Math.log(300);
  const p = plot({
    x: 58, y: 150, w: 322, h: 162, fx: (v) => v, fy: log,
    xs: [[0, '0%'], [0.25, '25%'], [0.5, '50%'], [0.75, '75%'], [0.9, '90%'], [1, 'full']],
    ys: [[10, '10 ms'], [30, '30 ms'], [100, '100 ms'], [300, '300 ms'], [1000, '1 s'], [3000, '3 s']],
  });
  const curve = (fn: (rho: number) => number, k = 1): P[] => Array.from({ length: 197 }, (_, i): P => [i / 200, fn(i / 200)]).filter(([r, v]) => r <= k && v <= 3000);
  const mean = (r: number) => mm1Time(r, SERVICE);
  const p99 = (r: number) => mm1Quantile(r, SERVICE, 0.99);

  const cars = traffic();
  const lit = svg('g');
  const crowd = LOOK.soft(DOOR - 8, 98, '', { anchor: 'end' });
  const more = LOOK.ink(DOOR - 164, ROAD - 9, '', { anchor: 'end', color: '#94590a' });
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
    p.curve([[0, SERVICE], [1, SERVICE]], COL.busy, 1.6, '5 4'), LOOK.soft(p.X(0.02), p.Y(SERVICE) + 14, 'the work itself: 20 ms'),
    marks,
    LOOK.ink(12, 138, 'Time at the server'), LOOK.soft(384, 350, 'how busy the server is', { anchor: 'end' }),
  );

  let meas = measureServer(rate, SERVICE, LINK);
  let grown = 0;
  const reveal = glide((k) => { grown = k; chart(); }, 1.1);

  function chart(): void {
    const rho = (rate * SERVICE) / 1000;
    if (!open()) return redraw(curves);
    const line50 = curve(mean, grown);
    redraw(curves, p.between(line50, line50.map(([r]): P => [r, SERVICE]), '#f3b13f', 0.3), p.curve(curve(p99, grown), COL.model, 1.8), p.curve(line50, COL.ink));
    if (grown < 1) return redraw(marks);
    const here = p.X(rho);
    // The curves' names keep clear of the reading.
    const names = rho < 0.4 ? 0.5 : 0.02;
    const [ya, yb] = [p.Y(mean(rho)), p.Y(Math.min(3000, p99(rho)))];
    // The waiting at this load, as a bar from the work up to the average.
    redraw(marks,
      LOOK.soft(p.X(names), p.Y(p99(names + 0.34)) - 6, 'slowest 1 in 100', { color: COL.model }), LOOK.ink(p.X(names), p.Y(mean(names + 0.22)) - 7, 'average'),
      line(here, p.Y(10), here, yb, COL.request, 1.3, { 'stroke-dasharray': '3 3' }),
      line(here, p.Y(SERVICE), here, ya, COL.busy, 6),
      ...[[ya, meas.mean], [yb, meas.p99]].map(([, m]) => svg('circle', { cx: here, cy: p.Y(Math.max(10, Math.min(3000, m))), r: 4.4, fill: TONE.ink, stroke: '#ffffff', 'stroke-width': 1.4 })),
      LOOK.ink(here + (rho > 0.6 ? -9 : 9), ya + (rho > 0.94 ? 16 : -11), duration(mean(rho)), { anchor: rho > 0.6 ? 'end' : 'start', edge: tint('#f7fafc', 0.9) }),
      LOOK.soft(here + (rho > 0.6 ? -9 : 9), Math.max(163, yb - 10), duration(p99(rho)), { anchor: rho > 0.6 ? 'end' : 'start', color: COL.model, edge: tint('#f7fafc', 0.9) }));
  }

  /** How many wait on average: Little's law on the time spent waiting. */
  const usual = () => (rate / 1000) * (mean((rate * SERVICE) / 1000) - SERVICE);

  function road(dt = 0): void {
    const srv = sys.part('srv');
    const wait = srv.waiting.length;
    const place = (i: number): P => [DOOR - 12 - Math.floor(i / 2) * 14, ROAD - 6 - (i % 2) * 14];
    const moving = sys.wires.map((w): Mover => {
      const gone = Math.min(1, (sys.now - w.sent) / (w.arrive - w.sent)) * (DOOR - 82);
      return w.what === 'request'
        ? { key: w, x: 70 + gone, y: ROAD, angle: 0, color: COL.request, trail: Math.min(TRAIL, gone) }
        : { key: w, x: DOOR - 12 - gone, y: BACK, angle: 180, color: COL[w.what], trail: Math.min(TRAIL, gone) };
    });
    cars.draw([...srv.waiting.slice(0, SHOWN).map((call, i): Mover => {
      const [x, y] = place(i);
      return { key: call, x, y, color: COL.busy, from: [DOOR - 12, ROAD] };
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
    f.readout.textContent = `${Math.round(rho * 100)}% busy: ${duration(mean(rho))} on average, ${Number(slowdown(rho).toFixed(1))}× the 20 ms of work. Half take under ${duration(mm1Quantile(rho, SERVICE, 0.5))}, one in a hundred over ${duration(p99(rho))}. `
      + `Dots: measured over 30 simulated minutes, ${duration(meas.mean)} and ${duration(meas.p99)}.`;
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
  const open = guessFirst(t, f, {
    ask: 'A server takes 20 ms to handle a request. How busy must it be before a request\'s average time there doubles to 40 ms?',
    options: ['50% busy', '75% busy', '90% busy', '99% busy'],
    answer: 0,
    sliders: [rs],
    after: () => { reveal(); say(); },
  });
  animate(f.svg, ctx, (dt) => { sys.run(dt * PACE); road(dt); });
  road();
  return f.node;
});

export const FIGS = { 'slashdot-queue': queueFigure };
