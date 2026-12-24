// Lesson 18, One slow neighbor: an API server at night with a window for each
// of its 200 threads, and the two services it calls. What the reader should
// work out: a thread is held for as long as the call it makes, so when B slows
// down the windows fill with home pages waiting for B, and playback, which
// never calls B, is turned away; each guard frees threads in its own way.
// A marquee and a playground. Goal 'survive'.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { PACE, TRAIL, traffic, type Mover } from '../../../../models/diagram-art/src/traffic';
import { A_MS, Breaker, BULKHEAD, chaosText, POOL, steady, type Guards, type Steady } from './chaos';
import { animate, figure, frame, slider, toggles, type FigureContext, type Task } from './kit';
import { LIT, LOOK, tower } from './look';

const [W, H] = [400, 366];
/** The API server's front, and the wing kept for calls to B. */
const API = { x: 112, y: 62, w: 128, h: 144 };
const WING = { x: 112, y: 232, w: 128, h: 30 };
const COLS = 20;
/** Roads run from x to x at a height, 24 wide with a lane each way. */
const ROAD = { users: { from: 62, to: 110, y: 160 }, a: { from: 242, to: 330, y: 92 }, b: { from: 242, to: 330, y: 188 } };
type Place = keyof typeof ROAD;
const LANE = 5.6;

function ground(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  glow(c, API.x + 64, 140, 210, '#5277ad', 0.28);
  for (const r of Object.values(ROAD)) {
    c.fillStyle = 'rgba(168, 192, 226, 0.16)';
    c.fillRect(r.from - 6, r.y - 13, r.to - r.from + 12, 26);
    c.fillStyle = '#131d33';
    c.fillRect(r.from - 6, r.y - 11.5, r.to - r.from + 12, 23);
  }
  tower(c, { x: 14, y: 146, w: 18, h: 26, deep: 7 });
  tower(c, { x: 36, y: 154, w: 22, h: 18, deep: 7 });
}

/** Windows in rows, the first `mine` lit teal and the rest up to `on` amber, from the bottom up. */
function windows(c: Ctx, b: { x: number; y: number; w: number; h: number }, n: number, mine: number, on: number): void {
  const rows = n / COLS;
  const [pw, ph] = [(b.w - 6) / COLS, (b.h - 6) / rows];
  for (let i = 0; i < n; i++) {
    const [x, y] = [b.x + 3 + (i % COLS) * pw, b.y + b.h - 3 - (Math.floor(i / COLS) + 1) * ph];
    const lit = Math.max(0, Math.min(1, on - i));
    c.fillStyle = mix('#18233a', i < mine ? LIT.cache : LIT.busy, lit);
    c.fillRect(x + 0.9, y + 1.6, pw - 1.8, ph - 3.2);
    if (lit > 0.05) {
      c.fillStyle = fade('#fff3cf', 0.45 * lit);
      c.fillRect(x + 0.9, y + 1.6 + (ph - 3.2) * 0.6, pw - 1.8, (ph - 3.2) * 0.4);
    }
  }
}

interface Trip { on: Place; way: 1 | -1; gone: number; color: string; cross?: boolean; done?: () => void }

function faultFigure(ctx: FigureContext, t: Task) {
  const o: Guards = { rps: 1000, slowMs: 30, timeout: false, retries: false, breaker: false, bulkhead: false };
  const br = new Breaker();
  let shown: Steady = steady(o);
  let target = shown;
  let wing = 0;
  /** Threads doing the short work for A; the rest in use are waiting for B. */
  const busyA = () => (o.rps * shown.play * A_MS) / 1000;
  const art = stage(W, H, (c) => {
    art.still(c, 'ground', ground);
    tower(c, { ...API, deep: 14, color: '#566b8c' });
    windows(c, API, POOL, busyA(), shown.threads);
    if (wing > 0.02) {
      c.globalAlpha = wing;
      tower(c, { ...WING, deep: 14, color: '#566b8c' });
      windows(c, WING, BULKHEAD, 0, shown.bulk);
      c.globalAlpha = 1;
    }
    tower(c, { x: 332, y: ROAD.a.y - 17, w: 44, h: 34, deep: 9, windows: [0.8 * shown.play, 0.8 * shown.play] });
    const working = shown.callsB > 1 ? 1 : 0;
    tower(c, { x: 332, y: ROAD.b.y - 17, w: 44, h: 34, deep: 9, windows: [working, working], color: target.latB > 100 ? '#8a5560' : '#5d7294' });
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const waits = traffic({ edge: 'none' });
  const cars = traffic({ edge: '#0f1830', glow: true });
  const words = svg('g');
  const { cream, pale } = LOOK;
  art.svg.append(waits.node, cars.node, words,
    cream(36, 192, 'Users', { anchor: 'middle' }), pale(36, 207, o.rps.toLocaleString('en-US'), { anchor: 'middle' }), pale(36, 221, 'a second', { anchor: 'middle' }),
    cream(API.x, 24, 'API server', { as: 'title' }),
    cream(388, 126, 'A: catalogue', { anchor: 'end' }), pale(388, 141, `${A_MS} ms a call`, { anchor: 'end' }), cream(388, 222, 'B: recommend', { anchor: 'end' }));

  let said = '';
  const label = () => {
    const open = o.breaker && br.state === 'open';
    const [threads, bulk, lat] = [Math.round(shown.threads), Math.round(shown.bulk), Math.round(target.latB)];
    const pct = (v: number) => Math.round(v * 100);
    const key = [threads, bulk, lat, br.state, o.breaker, o.bulkhead, pct(shown.play), pct(shown.full), pct(shown.degraded)].join();
    if (key === said) return;
    said = key;
    const hot = shown.threads > POOL * 0.95;
    const parts: SVGElement[] = [
      pale(API.x, 40, `${threads} of ${POOL} threads busy`, hot ? { color: LIT.error, as: 'name' } : {}),
      pale(388, 237, `${lat.toLocaleString('en-US')} ms a call`, { anchor: 'end', color: lat > 100 ? LIT.error : LOOK.color.pale }),
    ];
    if (o.bulkhead) parts.push(pale(API.x + 14, WING.y + WING.h + 16, `B's own threads: ${bulk} of ${BULKHEAD}`, { color: bulk > BULKHEAD * 0.95 ? LIT.error : LOOK.color.pale }));
    // The breaker: a gate across the road to B.
    if (o.breaker) {
      const [x, y] = [262, ROAD.b.y];
      const color = open ? LIT.error : LIT.answer;
      parts.push(svg('path', { d: open ? `M${x},${y - 15}V${y + 15}` : `M${x},${y - 15}L${x + 22},${y - 28}`, stroke: color, 'stroke-width': 4, 'stroke-linecap': 'round' }), svg('circle', { cx: x, cy: y - 15, r: 4, fill: color }),
        cream(x - 8, y - 34, br.state === 'open' ? 'breaker open' : br.state === 'trying' ? 'testing B' : 'breaker closed', { color }));
    }
    // What becomes of the two kinds of request.
    const [x0, w, y0] = [112, 276, 296];
    const bar = (y: number, name: string, runs: [number, string][]) => {
      parts.push(cream(12, y + 13, name), svg('rect', { x: x0, y, width: w, height: 17, fill: '#18233a' }));
      let x = x0;
      for (const [v, color] of runs) {
        if (v * w < 0.5) continue;
        parts.push(svg('rect', { x, y, width: v * w, height: 17, fill: color }));
        if (v > 0.12) parts.push(pale(x + 6, y + 13, `${pct(v)}%`, { color: '#0f1830', as: 'name' }));
        x += v * w;
      }
    };
    bar(y0, 'Playback', [[shown.play, LIT.answer], [1 - shown.play, LIT.error]]);
    bar(y0 + 24, 'Home pages', [[shown.full, LIT.answer], [shown.degraded, '#c3b9ee'], [shown.failed, LIT.error]]);
    ([['answered', LIT.answer, 112], ['no suggestions', '#c3b9ee', 196], ['failed', LIT.error, 316]] as const).forEach(([s, color, x]) => parts.push(svg('rect', { x, y: 350, width: 9, height: 9, fill: color }), pale(x + 14, 359, s)));
    if (open) parts.push(line(ROAD.b.from + 26, ROAD.b.y, ROAD.b.to - 4, ROAD.b.y, LIT.error, 1.6, { 'stroke-dasharray': '5 5' }));
    redraw(words, ...parts);
  };

  let trips: Trip[] = [];
  /** Calls B has not answered, and how long each is still held, s. */
  let held: { left: number; ok: boolean }[] = [];
  const due = { ask: 0, a: 0.1, b: 0.2, back: 0.15 };
  let owed = 0;
  /** A mark stands for a 1/4 second's worth at 1,000 a second. */
  const every = (rate: number) => 250 / Math.max(20, rate);
  const drive = (dt: number) => {
    const failed = 1 - shown.play / 2 - (shown.full + shown.degraded) / 2;
    const open = o.breaker && br.state === 'open';
    const tick = (k: keyof typeof due, rate: number, go: () => void) => {
      due[k] -= dt;
      if (due[k] > 0) { due[k] = Math.min(due[k], every(rate)); return; }
      due[k] = every(rate);
      if (rate > 5) go();
    };
    tick('ask', o.rps, () => trips.push({ on: 'users', way: 1, gone: 0, color: LIT.request }));
    tick('back', o.rps, () => {
      owed += failed;
      const bad = owed >= 1 - 1e-6;
      if (bad) owed -= 1;
      trips.push({ on: 'users', way: -1, gone: 0, color: bad ? LIT.error : LIT.answer, cross: bad });
    });
    tick('a', o.rps * shown.play, () => trips.push({ on: 'a', way: 1, gone: 0, color: LIT.request, done: () => trips.push({ on: 'a', way: -1, gone: 0, color: LIT.answer }) }));
    if (!open) tick('b', shown.callsB, () => trips.push({ on: 'b', way: 1, gone: 0, color: LIT.request, done: () => {
      const late = o.timeout && target.latB > 300;
      held.push({ left: (late ? 300 : target.latB) / 1000, ok: !late });
    } }));
    held = held.filter((h) => {
      if ((h.left -= dt) > 0) return true;
      trips.push({ on: 'b', way: -1, gone: 0, color: h.ok ? LIT.answer : LIT.error, cross: !h.ok });
      return false;
    });
    trips = trips.filter((x) => {
      x.gone += dt * PACE;
      if (x.gone < ROAD[x.on].to - ROAD[x.on].from) return true;
      x.done?.();
      return false;
    });
    cars.draw(trips.map((x): Mover => {
      const r = ROAD[x.on];
      return { key: x, x: x.way > 0 ? r.from + x.gone : r.to - x.gone, y: r.y + LANE * x.way, angle: x.way > 0 ? 0 : 180, color: x.color, trail: Math.min(TRAIL, x.gone), cross: x.cross };
    }));
    // The calls B is holding stand at its door.
    waits.draw(held.slice(0, 4).map((h, i): Mover => ({ key: h, x: 324 - i * 10, y: ROAD.b.y - 19, color: LIT.busy, k: 0.76, from: [326, ROAD.b.y + LANE] })));
  };

  const paint = (dt = 0) => {
    target = steady(o, o.breaker && br.state === 'open');
    // Ease toward the steady state, so the pool visibly fills and drains.
    const a = dt ? 1 - Math.exp(-dt / 0.1) : 0.15;
    const to = (k: 'threads' | 'bulk' | 'play' | 'full' | 'degraded' | 'failed' | 'callsB') => shown[k] + (target[k] - shown[k]) * a;
    shown = { ...target, threads: to('threads'), bulk: to('bulk'), play: to('play'), full: to('full'), degraded: to('degraded'), failed: to('failed'), callsB: to('callsB') };
    wing += ((o.bulkhead ? 1 : 0) - wing) * (dt ? 1 - Math.exp(-dt / 0.075) : 1);
    label();
    if (dt) drive(dt);
    art.paint();
    const text = chaosText(shown, o.breaker ? br.state : null);
    if (f.readout.textContent !== text) f.readout.textContent = text;
    if (t.goal === 'survive' && o.slowMs >= 1000 && target.play >= 0.99 && shown.play >= 0.98) t.done();
  };
  const slowS = slider('B takes', { min: 30, max: 3000, scale: 'log', step: 10, value: o.slowMs, color: 'error', show: (v) => `${Math.round(v).toLocaleString('en-US')} ms`, onInput: (v) => {
    o.slowMs = v;
    paint();
  } });
  const guards = toggles(['Timeout 300 ms', 'Retry ×3', 'Circuit breaker', 'Bulkhead'], [false, false, false, false], (on) => {
    [o.timeout, o.retries, o.breaker, o.bulkhead] = on;
    paint();
  });
  f.controls.append(slowS.node, guards.node);
  animate(art.svg, ctx, (dt) => {
    if (o.breaker) br.step(dt * 1000, steady(o, br.state === 'open').failB);
    paint(dt);
  });
  paint();
  return f.node;
}

export const FIGS = { 'chaos-fault': figure(['survive'], (ctx, t) => faultFigure(ctx, t)) };
