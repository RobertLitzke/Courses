// Lesson 3's showpiece: every thirty-year retirement since 1871 as one land
// in the sea, zero dollars at the shore, which the reader sinks by spending
// and lines up afresh. The model is engine/orders.ts, the ground and camera
// range-view.ts, the picture range-gl.ts.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stir, stage, type Ctx, type Stage } from '../../../../models/diagram-art/src/stage';
import { fade, glow, ramp } from '../../../../models/diagram-art/src/paint';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { balances, EARLY, emptyIn, inlets, lineUp, ORDERS, RETIREES, SPAN, twinOf } from '../engine/orders';
import { figure, frame, k, pct, pills, slider } from './kit';
import { GOLD, LOOK, NOTE, PALE, SPENT } from './look';
import { rangeLand, type RangeLand } from './range-gl';
import { camera, DEEP, hidden, lay, makeGround, SUN, TALL, touch, type P3 } from './range-view';
import { paintTerrain, type View } from './terrain';

const W = 400;
const LAND = 318;
const H = 440;
const N = RETIREES.length;
/** The chart under the land: its frame and the most dollars it shows, in starting balances. */
const BOX = { x: 40, y: 341, w: 196, h: 78 };
const FLAT: View = { w: W, h: H, left: 46, wide: 260, front: 290, depth: 170, skew: 70, sun: [300, 60, 34] };

const signed = (v: number) => pct(v).replace('-', '−');
const { cream, pale } = LOOK;
const dark = LOOK.dusk[0];

// What the reader should be able to work out: that the average return of a
// retirement does not say who runs out, and that the average of its first ten
// years nearly does. Lined up by the thirty-year average, the sea breaks in
// all along the land; lined up by the first ten years, it gathers at one end.
export const rangeFigure = figure(['coast'], (ctx, t) => {
  let rate = 0.035;
  let order = 0;
  let own = 1929 - RETIREES[0].start;
  let turn = -9;
  let clock = 0;
  /** Nothing touched yet: the readout says how to read the land. */
  let fresh = true;
  let paths = RETIREES.map((r) => balances(r.returns, rate));
  let row = lineUp(ORDERS[order]);
  let twin = 0;
  /** Heights as drawn, slot by slot, and where the gold line stands (0 to N − 1). */
  let now = row.map((i) => paths[i].slice());
  let place = row.indexOf(own);
  let other = 0;
  const ground = makeGround(N, SPAN);
  lay(ground, now);
  let land: RangeLand | null = null;

  const cam = () => camera(turn, W, LAND, W / 2 + 7, 196);
  const on = (slot: number, year: number, h?: number): P3 => {
    const s = Math.max(0, Math.min(N - 1, slot));
    const [i, j] = [Math.min(N - 2, Math.floor(s)), Math.min(SPAN - 1, Math.floor(year))];
    const [a, b] = [s - i, year - j];
    const at = (r: number) => now[r][j] * (1 - b) + now[r][j + 1] * b;
    return [(s / (N - 1)) * 2 - 1, TALL * (h ?? Math.max(0, at(i) * (1 - a) + at(i + 1) * a)), (year / SPAN - 0.5) * DEEP];
  };

  // ---- The picture ----
  const sky = (c: Ctx) => {
    const view = cam();
    const [, horizon] = view.at([view.eye[0] * -40, 0, view.eye[2] * -40]);
    c.fillStyle = ramp(c, 0, 0, 0, horizon + 4, [[0, '#240a1c'], [0.55, '#5b2439'], [1, '#c4594f']]);
    c.fillRect(0, 0, W, LAND);
    const far = 30;
    const [x, y] = view.at([view.eye[0] + SUN[0] * far, view.eye[1] + 0.07 * far, view.eye[2] + SUN[2] * far]);
    glow(c, x, y, 120, '#ff9a6e', 0.55, 0.5);
  };
  /** A row's line over the land: whole where it is in sight, faint where a hill hides it. */
  const ridge = (c: Ctx, slot: number, color: string, wide: number, strong: boolean) => {
    const view = cam();
    let end = SPAN;
    const pts: { x: number; y: number; hid: boolean; year: number }[] = [];
    for (let i = 0; i <= SPAN * 4; i++) {
      const year = i / 4;
      const p = on(slot, year);
      if (p[1] <= 0 && year > 0) { end = year; pts.push({ ...point(view.at(p)), hid: false, year }); break; }
      pts.push({ ...point(view.at(p)), hid: hidden(ground, view.eye, [p[0], p[1] + 0.012, p[2]]), year });
    }
    const run = (from: number, to: number, hid: boolean, tint: string, width: number) => {
      c.beginPath();
      for (let i = 1; i < pts.length; i++) if (pts[i].year > from && pts[i].year <= to && pts[i].hid === hid) { c.moveTo(pts[i - 1].x, pts[i - 1].y); c.lineTo(pts[i].x, pts[i].y); }
      c.strokeStyle = tint;
      c.lineWidth = width;
      c.stroke();
    };
    c.lineCap = c.lineJoin = 'round';
    run(0, SPAN, false, fade(dark, 0.75), wide + 2.6);
    run(0, SPAN, true, fade(color, 0.6), wide * 0.5);
    run(EARLY, SPAN, false, fade(color, strong ? 0.85 : 0.8), wide * 0.6);
    if (strong) run(0, EARLY, false, fade(color, 0.28), wide * 2.4);
    run(0, EARLY, false, color, wide);
    const last = pts[pts.length - 1];
    if (end < SPAN) dot(c, last.x, last.y, 3.6, SPENT);
  };
  const point = ([x, y]: readonly [number, number]) => ({ x, y });
  const dot = (c: Ctx, x: number, y: number, r: number, color: string) => {
    c.fillStyle = color;
    c.strokeStyle = dark;
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.stroke();
  };
  const [cx, cy] = [(y: number) => BOX.x + (y / SPAN) * BOX.w, (b: number, top: number) => BOX.y + BOX.h - (Math.max(0, b) / top) * BOX.h];
  const top = () => {
    const most = Math.max(...paths[own], ...paths[twin]);
    return [2, 4, 6, 8].find((v) => v >= most) ?? 8;
  };
  const chart = (c: Ctx) => {
    c.fillStyle = ramp(c, 0, LAND, 0, H, [[0, '#2c0e1c'], [1, dark]]);
    c.fillRect(0, LAND, W, H - LAND);
    const high = top();
    c.fillStyle = fade(GOLD, 0.13);
    c.fillRect(cx(0), BOX.y, cx(EARLY) - cx(0), BOX.h);
    for (let v = 0; v <= high; v += high / 2) {
      c.fillStyle = fade(PALE, v ? 0.22 : 0.8);
      c.fillRect(BOX.x, cy(v, high) - 0.4, BOX.w, 0.8);
    }
    for (const [i, color, wide] of [[twin, NOTE, 1.6], [own, GOLD, 2.4]] as const) {
      const b = paths[i];
      const out = emptyIn(b);
      c.beginPath();
      for (let y = 0; y <= (out || SPAN); y++) c.lineTo(cx(y), cy(b[y], high));
      c.strokeStyle = color;
      c.lineWidth = wide;
      c.lineJoin = 'round';
      c.stroke();
      if (out) dot(c, cx(out), cy(0, high), 3.6, SPENT);
    }
  };
  const art: Stage = stage(W, H, (c) => {
    if (land) {
      c.save();
      c.beginPath();
      c.rect(0, 0, W, LAND);
      c.clip();
      sky(c);
      const z = c.getTransform().a;
      c.drawImage(land.draw(Math.round(W * z), Math.round(LAND * z), cam(), clock), 0, 0, W, LAND);
      ridge(c, other, NOTE, 2.2, false);
      ridge(c, place, GOLD, 3, true);
      c.restore();
    } else {
      const row2 = row.map((i, s) => ({ h: now[s].map((b) => Math.max(0, b) * 24), end: emptyIn(paths[i]) || undefined }));
      paintTerrain(c, art, FLAT, row2, { ...row2[Math.round(place)], at: place / (N - 1) });
    }
    chart(c);
  }, 0.35);

  // ---- Words ----
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  art.svg.setAttribute('aria-label', 'A land made of 123 retirements side by side, standing in a sea. Height is the balance, the shore is an empty account, and each retirement runs from its first year at the back to its thirtieth at the front.');
  const out = (i: number) => emptyIn(paths[i]) > 0;
  const marks = (): [number, string][] => {
    if (order === 0) return [1880, 1900, 1920, 1940, 1960, 1980].map((y) => [y - RETIREES[0].start, String(y)]);
    const key = ORDERS[order] as 'all' | 'early';
    return (order === 1 ? [0.03, 0.04, 0.05, 0.06, 0.07] : [-0.02, 0.02, 0.05, 0.08, 0.11]).map((v) => [row.findIndex((i) => RETIREES[i][key] >= v), pct(v, 0).replace('-', '−')]);
  };
  const write = () => {
    for (const [name, v] of [['valuemin', RETIREES[0].start], ['valuemax', RETIREES[N - 1].start], ['valuenow', RETIREES[own].start]] as const) art.node.setAttribute(`aria-${name}`, String(v));
    const parts: (SVGElement | null)[] = [];
    const gone = RETIREES.filter((_r, i) => out(i)).length;
    parts.push(cream(14, 34, `${gone} of ${N}`, { as: 'figure', color: gone ? SPENT : undefined }), cream(14, 51, 'retirements ran out of money'));
    if (land) {
      const view = cam();
      const pin = view.at(on(place, SPAN));
      let free = [-99, -99];
      for (const [slot, text] of marks()) {
        const p = on(slot, SPAN, 0);
        const [x, y] = view.at([p[0], 0, p[2] + 0.1]);
        if (Math.abs(x - pin[0]) > 30 && x > 12 && x < W - 12 && y < LAND - 24 && Math.hypot((x - free[0]) / 36, (y - free[1]) / 16) > 1) {
          parts.push(cream(x, y + 4, text, { anchor: 'middle' }));
          free = [x, y];
        }
      }
      // Years retired, along the side turned to the reader, and the ruler at its front corner.
      const side = turn <= 0 ? -1 : 1;
      const slot = side > 0 ? N - 1 : 0;
      for (const y of [0, 10, 20, 30]) {
        const p = on(slot, y, 0);
        const [x, yy] = view.at([p[0] + side * 0.035, 0, p[2]]);
        const anchor = side > 0 ? 'start' : 'end';
        if (x > 8 && x < W - 8) parts.push(pale(x, yy + 4, y ? `${y} yr` : 'start', { anchor, edge: dark }));
      }
      // Dollars, on the cut face by the other front corner, where its rules are.
      const far = side > 0 ? 0 : N - 1;
      for (let v = 1; v <= Math.min(3, now[far][SPAN] - 0.2); v++) {
        const [x, y] = view.at([(side > 0 ? -1 : 1) * 0.985, TALL * v, DEEP / 2]);
        parts.push(pale(x, y - 3, `$${v}M`, { anchor: side > 0 ? 'start' : 'end', edge: dark }));
      }
      const axis = ['year retired', 'average return, all thirty years', 'average return, first ten years'][order];
      parts.push(pale(W / 2, LAND - 7, axis, { anchor: 'middle', edge: dark }));
      const [px, py] = pin;
      const tag = Math.max(24, Math.min(W - 24, px));
      parts.push(svg('path', { d: `M${px.toFixed(1)} ${py.toFixed(1)}V${(py + 15).toFixed(1)}`, stroke: GOLD, 'stroke-width': 1.6 }),
        svg('rect', { x: (tag - 20).toFixed(1), y: (py + 14).toFixed(1), width: 40, height: 19, rx: 9.5, fill: GOLD, stroke: dark, 'stroke-width': 1.2 }),
        cream(tag, py + 28, String(RETIREES[own].start), { anchor: 'middle', color: dark, edge: 'none' }));
    }
    // The chart, with the two retirees named beside it.
    const high = top();
    for (const v of [0, high / 2, high]) parts.push(pale(BOX.x - 5, cy(v, high) + 4, v ? k(v * 1e6) : '$0', { anchor: 'end' }));
    for (const y of [0, 10, 20, 30]) parts.push(pale(cx(y), BOX.y + BOX.h + 15, y === 30 ? '30 years in' : String(y), { anchor: 'middle' }));
    parts.push(pale(BOX.x + 4, BOX.y - 7, 'balance after inflation'));
    const x = 256;
    parts.push(pale(W - 12, BOX.y - 11, 'average real return', { anchor: 'end' }), pale(x + 90, BOX.y + 5, 'first ten', { anchor: 'end' }), pale(W - 12, BOX.y + 5, 'all 30', { anchor: 'end' }));
    ([[own, GOLD], [twin, NOTE]] as const).forEach(([i, color], j) => {
      const y = BOX.y + 24 + j * 36;
      const r = RETIREES[i];
      const e = emptyIn(paths[i]);
      parts.push(cream(x, y, String(r.start), { color }), cream(x + 90, y, signed(r.early), { anchor: 'end', color }), cream(W - 12, y, signed(r.all), { anchor: 'end', color }),
        pale(x, y + 15, e ? `ran out in year ${e}` : `${k(paths[i][SPAN] * 1e6)} left`, { color: e ? SPENT : undefined }));
    });
    redraw(g, ...parts.filter((p): p is SVGElement => !!p));
  };
  const say = () => {
    const gone = RETIREES.filter((_r, i) => out(i)).length;
    const spend = `Spending ${pct(rate)}, ${k(rate * 1e6)} of each $1M`;
    if (!gone && fresh) return `Each line from back to front is one retirement, and its height is the money left. The gold one, ${RETIREES[own].start}, is also in the chart. All ${N} lasted. Raise the spending.`;
    if (!gone) return `${spend}, every one of ${N} retirements lasted. Raise the spending and the land sinks toward the sea, which stands at zero dollars.`;
    if (order === 0) {
      const span = row.filter(out).map((i) => RETIREES[i].start);
      return `${spend}, ${gone} of ${N} ran out${gone > 1 ? `, between ${span[0]} and ${span[gone - 1]}` : `: ${span[0]}`}. Where each did, the sea has come in. Now line them up by the return they earned.`;
    }
    const third = Math.round(N / 3);
    const low = row.slice(0, third).filter(out).length;
    const rest = gone - low;
    if (order === 1) return `Lowest thirty-year average at the left. Of the ${third} lowest, ${low} ran out, and so did ${rest} of the rest: the sea comes in at ${inlets(row, out)} separate places. ${RETIREES[own].start} and ${RETIREES[twin].start} earned nearly the same average.`;
    return `Lowest first ten years at the left. Of the ${third} lowest, ${low} ran out, and ${rest ? `only ${rest}` : 'none'} of the other ${N - third} did. The returns of the last twenty years played no part in this order.`;
  };

  // ---- Change ----
  const paint = () => { art.paint(); write(); };
  const water = stir(art.node, ctx, (dt) => { clock += dt; art.flow(); }, 2);
  let from = now;
  let [p0, q0] = [place, other];
  const ease = (a: number, b: number, q: number) => a + (b - a) * q;
  const move = glide((q) => {
    now = row.map((i, s) => paths[i].map((b, y) => ease(from[s][y], b, q)));
    place = ease(p0, row.indexOf(own), q);
    other = ease(q0, row.indexOf(twin), q);
    lay(ground, now);
    land?.lay(ground);
    paint();
  }, 0.7);
  const change = () => {
    fresh = false;
    paths = RETIREES.map((r) => balances(r.returns, rate));
    row = lineUp(ORDERS[order]);
    twin = twinOf(own, paths.map((p) => p[SPAN]));
    [from, p0, q0] = [now, place, other];
    f.readout.textContent = say();
    water.wake();
    move();
    if (order === 2 && RETIREES.filter((_r, i) => out(i)).length >= 10) t.done();
  };
  const choose = (slot: number) => {
    const s = Math.max(0, Math.min(N - 1, Math.round(slot)));
    own = row[s];
    twin = twinOf(own, paths.map((p) => p[SPAN]));
    place = s;
    other = row.indexOf(twin);
    f.readout.textContent = say();
    paint();
  };

  // ---- By hand: drag the land to turn it, the gold tag to walk along it, tap a ridge to follow it ----
  art.node.style.touchAction = 'pan-y';
  art.node.style.cursor = 'grab';
  art.node.tabIndex = 0;
  art.node.setAttribute('role', 'slider');
  art.node.setAttribute('aria-label', 'Retirement followed');
  let grip: { x: number; y: number; walk: boolean; moved: boolean } | null = null;
  const spotOf = (e: PointerEvent) => {
    const b = art.node.getBoundingClientRect();
    const z = W / (b.width || W);
    return [(e.clientX - b.left) * z, (e.clientY - b.top) * z] as const;
  };
  /** The place along the front of the land nearest to `x`. */
  const along = (x: number) => {
    const view = cam();
    let [best, near] = [0, Infinity];
    for (let s = 0; s < N; s++) { const d = Math.abs(view.at(on(s, SPAN, 0))[0] - x); if (d < near) [best, near] = [s, d]; }
    return best;
  };
  art.node.addEventListener('pointerdown', (e) => {
    const [x, y] = spotOf(e);
    if (y > LAND) return;
    const [px, py] = cam().at(on(place, SPAN));
    grip = { x, y, walk: !!land && Math.hypot(x - px, y - py - 20) < 30, moved: false };
    art.node.setPointerCapture?.(e.pointerId);
  });
  art.node.addEventListener('pointermove', (e) => {
    if (!grip) return;
    const [x, y] = spotOf(e);
    if (Math.hypot(x - grip.x, y - grip.y) > 4) grip.moved = true;
    if (!grip.moved) return;
    if (grip.walk) choose(along(x));
    else { turn = Math.max(-42, Math.min(36, turn + (x - grip.x) * 0.3)); paint(); }
    grip.x = x;
    water.wake();
  });
  art.node.addEventListener('pointerup', (e) => {
    if (grip && !grip.moved) {
      const [x, y] = spotOf(e);
      const u = land ? touch(ground, cam(), x, y) : (FLAT.front - y) / FLAT.depth;
      if (u !== null) choose(u * (N - 1));
    }
    grip = null;
  });
  art.node.addEventListener('pointercancel', () => { grip = null; });
  art.node.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    choose(row.indexOf(own) + step);
  });

  const spending = slider('Spending', 0.03, 0.06, 0.001, rate, (v) => `${pct(v)} a year`, (v) => { rate = v; change(); }, 'spending');
  const lines = pills('Order', { options: ['year', 'all 30', 'first ten'], value: 0, color: GOLD, onInput: (v: number) => { order = v; change(); } });
  lines.node.style.gridTemplateColumns = '3.1em 1fr'; // three pills in one row on a phone
  f.controls.append(spending.node, lines.node);
  twin = twinOf(own, paths.map((p) => p[SPAN]));
  other = row.indexOf(twin);
  land = rangeLand(ground, N, TALL);
  ctx.closed.addEventListener('abort', () => land?.close(), { once: true });
  f.readout.textContent = say();
  write();
  return f.node;
});
