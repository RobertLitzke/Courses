// Lesson 19, edge: how much of the viewing a cache of the most popular titles
// serves, and what crosses the backbone; and a video player's buffer when the
// bandwidth drops, with and without adaptive bitrate.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { block } from 'sysdiagram/block';
import { axes } from '../../../../models/diagram-art/src/axes';
import type { Pt } from '../../../../models/diagram-art/src/lines';
import { PACE, TRAIL, traffic, type Mover } from '../../../../models/diagram-art/src/traffic';
import { DIAGRAM } from './diagram';
import { animate, COL, figure, pick, player, slider, tint, type FigureContext, type Task } from './kit';
import { deep, LOOK, TONE } from './look';

// ---------------------------------------------------------------------------
// Popularity: title k (from 1) is watched in proportion to 1/k^s (Zipf). A
// cache holding the k most popular titles serves their share of the viewing.

/** Share of views that go to the `k` most popular of `n` titles, with Zipf skew `s`. */
export function hitRate(n: number, s: number, k: number): number {
  let top = 0;
  let all = 0;
  for (let i = 1; i <= n; i++) {
    const v = 1 / Math.pow(i, s);
    all += v;
    if (i <= k) top += v;
  }
  return top / all;
}

export const TITLES = 10_000;
/** Evening peak in one country's providers: a million streams at 5 Mb/s, in Tb/s. */
export const PEAK_TBPS = 5;
/** An illustrative price for transit, dollars per Mb/s a month. */
export const TRANSIT = 0.5;

export function edgeNumbers(s: number, k: number) {
  const h = hitRate(TITLES, s, k);
  const backbone = PEAK_TBPS * (1 - h);
  return { h, backbone, cost: backbone * 1e6 * TRANSIT };
}

const money = (d: number) => (d < 1 ? 'nothing' : d < 1000 ? 'under $1,000' : d >= 1e6 ? `about $${(d / 1e6).toFixed(1)} million` : `about $${Math.round(d / 1000).toLocaleString('en-US')},000`);

/** The delivery drawn under the grids: where each stands, and the roads between them. */
const NET = { y: 246, origin: 44, cache: 214, homes: 352 };

// What the reader should feel: a few titles carry most of an evening, and the
// rest of the library buys very little more. The library and a hundred homes
// stand side by side; the reader stocks shelves until nine homes in ten are
// served, and sees that each doubling of the shelves wins the same handful of
// homes. Goal 'ninety'.
function cacheFigure(ctx: FigureContext, t: Task) {
  const f = LOOK.frame(400, 300, 5);
  let s = 1;
  let k = 50;
  const [grids, net] = [svg('g'), svg('g')];
  const cars = traffic();
  const place = (kind: 'store' | 'cache' | 'client', x: number, w: number, h: number) => {
    const b = block(kind, w, h, 0, DIAGRAM, DIAGRAM.fill![kind]).node;
    b.setAttribute('transform', `translate(${x} ${NET.y})`);
    return b;
  };
  f.svg.append(grids,
    svg('rect', { x: 166, y: 198, width: 226, height: 96, fill: tint(TONE.ink, 0.05), stroke: TONE.soft, 'stroke-width': 1.2, 'stroke-dasharray': '6 4' }), LOOK.soft(174, 213, 'inside the internet provider'),
    net, cars.node, place('store', NET.origin, 48, 34), place('cache', NET.cache, 48, 30), place('client', NET.homes, 48, 30),
    LOOK.ink(NET.origin, 286, 'Origin', { anchor: 'middle' }), LOOK.ink(NET.homes, 286, 'Homes', { anchor: 'middle' }), LOOK.ink(NET.cache, 286, 'Edge cache', { anchor: 'middle' }));
  let n = edgeNumbers(s, k);
  let half = edgeNumbers(s, k / 2);
  const [STEP, TOP, LIB, HOMES] = [12, 52, 12, 268];
  const HOUSE = 'M1,10.6V5L5.5,1L10,5V10.6Z';
  /** What the edge holds, what its last doubling added, and the rest. */
  const PALE = '#8fd0d2';
  const paint = () => {
    n = edgeNumbers(s, k);
    half = edgeNumbers(s, k / 2);
    const parts: SVGElement[] = [LOOK.ink(LIB, 20, 'The library'), LOOK.soft(LIB, 36, '100 shelves of 100 titles'), LOOK.ink(HOMES, 20, '100 homes'), LOOK.soft(HOMES, 36, 'watching tonight')];
    const shelves = k / 100;
    const served = Math.round(n.h * 100);
    const before = Math.round(half.h * 100);
    for (let i = 0; i < 100; i++) {
      const [x, y] = [(i % 10) * STEP, TOP + Math.floor(i / 10) * STEP];
      parts.push(svg('rect', { x: LIB + x, y, width: 10.4, height: 10.4, fill: '#f7fafc', stroke: tint(TONE.ink, 0.35), 'stroke-width': 0.8 }));
      // A shelf fills from the left: first what was there before the last doubling, then what it added.
      const [a, b] = [Math.min(1, Math.max(0, shelves / 2 - i)), Math.min(1, Math.max(0, shelves - i))];
      if (b > 0) parts.push(svg('rect', { x: LIB + x, y, width: 10.4 * b, height: 10.4, fill: PALE }));
      if (a > 0) parts.push(svg('rect', { x: LIB + x, y, width: 10.4 * a, height: 10.4, fill: COL.cache }));
      parts.push(svg('path', { d: HOUSE, transform: `translate(${HOMES + x} ${y - 0.6})`, fill: i < before ? COL.cache : i < served ? PALE : COL.data, 'fill-opacity': i < served ? 1 : 0.42 }));
    }
    const share = shelves < 10 ? Number(shelves.toPrecision(2)) : Math.round(shelves);
    parts.push(
      LOOK.ink(200, 72, `${share}%`, { as: 'figure', anchor: 'middle', color: deep('cache') }), LOOK.soft(200, 88, 'of the titles', { anchor: 'middle' }),
      LOOK.ink(200, 118, `${served}%`, { as: 'figure', anchor: 'middle', color: deep('cache') }), LOOK.soft(200, 134, 'of the viewing', { anchor: 'middle' }),
      svg('rect', { x: 150, y: 150, width: 10, height: 10, fill: PALE }), LOOK.soft(165, 159, 'added by the'), LOOK.soft(165, 173, 'last doubling'));
    redraw(grids, ...parts);
    // How much each road carries: its width, on one scale.
    const wide = (tb: number) => 2 + (tb / PEAK_TBPS) * 22;
    redraw(net,
      line(NET.origin + 26, NET.y, NET.cache - 26, NET.y, tint(COL.data, 0.3), wide(n.backbone)),
      line(NET.cache + 32, NET.y, NET.homes - 24, NET.y, tint(COL.cache, 0.3), wide(PEAK_TBPS)),
      LOOK.soft((NET.origin + 26 + 160) / 2, NET.y - 34, 'backbone', { anchor: 'middle' }),
      LOOK.ink((NET.origin + 26 + 160) / 2, NET.y - 19, `${n.backbone.toFixed(2)} Tb/s`, { anchor: 'middle', color: deep('data') }),
      LOOK.ink(286, NET.y - 18, `${PEAK_TBPS} Tb/s`, { anchor: 'middle', color: deep('cache') }));
    f.readout.textContent = `The ${k.toLocaleString('en-US')} most popular titles serve ${served} homes in 100. The less popular half of them won only ${served - before} of those. The other ${100 - served} are served across the backbone: for a million viewers, ${money(n.cost)} a month at an illustrative $${TRANSIT.toFixed(2)} per Mb/s.`;
    if (t.goal === 'ninety' && s >= 0.9999 && s <= 1.0001 && served >= 90) t.done();
  };
  // Views on their way to the homes: teal from the edge, violet all the way from the origin.
  interface Trip { gone: number; far: boolean }
  let trips: Trip[] = [];
  let due = 0;
  let owed = 0;
  // A title from the origin sets off early enough to pass the cache in a gap of its own.
  const AHEAD = 4;
  const SLOT = (NET.cache - NET.origin) / PACE / AHEAD;
  const coming = Array.from({ length: AHEAD }, () => false);
  const drive = (dt: number) => {
    if ((due -= dt) <= 0) {
      due = Math.max(0, due + SLOT);
      owed += 1 - n.h;
      const far = owed >= 1;
      if (far) {
        owed -= 1;
        trips.push({ gone: 0, far });
      }
      coming.push(far);
      if (!coming.shift()) trips.push({ gone: NET.cache - NET.origin, far: false });
    }
    trips = trips.filter((x) => (x.gone += dt * PACE) < NET.homes - NET.origin - 32);
    cars.draw(trips.map((x): Mover => ({ key: x, x: NET.origin + x.gone, y: NET.y, angle: 0, color: x.far ? COL.data : COL.cache, trail: Math.min(TRAIL, x.gone) })));
  };
  const size = slider('Titles held at the edge', { min: 10, max: TITLES, scale: 'log', step: 10, value: k, color: 'cache', show: (v) => Math.round(v).toLocaleString('en-US'), onInput: (v) => {
    k = Math.round(v);
    paint();
  } });
  const skew = slider('How steeply popularity falls', 0.6, 1.4, 0.1, s, (v) => `s = ${v.toFixed(1)}`, (v) => {
    s = Math.round(v * 10) / 10;
    paint();
  }, 'busy');
  f.controls.append(size.node, skew.node);
  animate(f.svg, ctx, drive);
  paint();
  return f.node;
}

// ---------------------------------------------------------------------------
// A player fetching four-second segments. Its buffer grows when segments come
// faster than they play and drains when slower; empty, the video stalls.
// Without adaptive bitrate it always asks for the top rung of the ladder;
// with it, it picks the rung from how full its buffer is, capped by the
// bandwidth it has measured.

export const LADDER = [0.235, 0.375, 0.56, 0.75, 1.05, 1.75, 2.35, 3.0, 4.3, 5.8];
export const SEG = 4;
export const T_END = 120;
const MAX_BUFFER = 30;

export interface Playback {
  /** Samples every 0.5 s: time, bandwidth, the bitrate being fetched, seconds in the buffer, stalled or not. */
  t: number[];
  bw: number[];
  rate: number[];
  buffer: number[];
  stalled: boolean[];
  stallSeconds: number;
  stalls: number;
  meanRate: number;
  /** When playback started, s. */
  startup: number;
}

export const bandwidthAt = (t: number, dropTo: number) => (t >= 30 && t < 80 ? dropTo : 8);

/** The rung a buffer-based player picks: lowest under 8 s, highest over 24 s, in between by the buffer; never above 80% of measured bandwidth. */
export function pickRate(buffer: number, measured: number): number {
  const frac = Math.max(0, Math.min(1, (buffer - 8) / 16));
  let i = Math.round(frac * (LADDER.length - 1));
  while (i > 0 && LADDER[i] > 0.8 * measured) i--;
  return LADDER[i];
}

export function playback(abr: boolean, dropTo: number): Playback {
  const dt = 0.05;
  const out: Playback = { t: [], bw: [], rate: [], buffer: [], stalled: [], stallSeconds: 0, stalls: 0, meanRate: 0, startup: 0 };
  let buffer = 0;
  let playing = false;
  let measured = 8;
  let fetching: { rate: number; left: number; took: number } | null = null;
  let wasStalled = false;
  let rateSum = 0;
  let segs = 0;
  for (let i = 0; i * dt <= T_END + 1e-9; i++) {
    const t = i * dt;
    const bw = bandwidthAt(t, dropTo);
    // Start the next segment if there is room in the buffer.
    if (!fetching && buffer < MAX_BUFFER) {
      const rate = abr ? pickRate(buffer, measured) : LADDER[LADDER.length - 1];
      fetching = { rate, left: rate * SEG, took: 0 };
    }
    if (fetching) {
      fetching.left -= bw * dt;
      fetching.took += dt;
      if (fetching.left <= 0) {
        buffer += SEG;
        measured = (fetching.rate * SEG) / fetching.took;
        rateSum += fetching.rate;
        segs++;
        fetching = null;
      }
    }
    if (!playing && buffer >= SEG) {
      playing = true;
      out.startup = t;
    }
    // Waiting for the first segment is start-up, not a stall.
    let stalled = false;
    if (playing) {
      if (buffer > 0) buffer = Math.max(0, buffer - dt);
      else stalled = true;
    }
    if (stalled) {
      out.stallSeconds += dt;
      if (!wasStalled) out.stalls++;
    }
    wasStalled = stalled;
    if (i % 10 === 0) {
      out.t.push(t);
      out.bw.push(bw);
      out.rate.push(fetching?.rate ?? out.rate[out.rate.length - 1] ?? LADDER[0]);
      out.buffer.push(buffer);
      out.stalled.push(stalled);
    }
  }
  out.meanRate = segs ? rateSum / segs : 0;
  return out;
}

function abrFigure(ctx: FigureContext, t: Task) {
  const f = LOOK.frame(400, 344, 4);
  const g = svg('g');
  let abr = false;
  let drop = 2;
  let now = T_END;
  const across = { from: 0, to: T_END, marks: [0, 30, 60, 90, 120].map((v) => [v, `${v} s`] as const) };
  const top = axes(LOOK, { x: 36, y: 34, w: 340, h: 112, across: { ...across, marks: [] }, up: { from: 0, to: 9, marks: [0, 3, 6, 9], name: 'Mb/s: bandwidth and bitrate' } });
  const bot = axes(LOOK, { x: 36, y: 184, w: 340, h: 118, across, up: { from: 0, to: 32, marks: [0, 10, 20, 30], name: 'Seconds of video in the buffer' } });
  const under = svg('g');
  f.svg.append(under, ...top.ground, ...bot.ground, g,
    line(218, 21, 236, 21, TONE.soft, 1.8, { 'stroke-dasharray': '5 3' }), LOOK.soft(241, 25, 'bandwidth'), line(318, 21, 336, 21, COL.request, 2.6), LOOK.soft(341, 25, 'bitrate', { color: deep('request') }),
    svg('rect', { x: 330, y: 166, width: 11, height: 11, fill: tint(COL.error, 0.35) }), LOOK.soft(346, 176, 'stalled'));
  const paint = () => {
    const r = playback(abr, drop);
    const upTo = r.t.findIndex((x) => x > now);
    const n = upTo < 0 ? r.t.length : upTo;
    const pts = (ys: number[]) => r.t.slice(0, n).map((x, i): Pt => [x, ys[i]]);
    // Stalls, shaded through both charts, one block to a stall.
    const stalls: SVGElement[] = [];
    for (let i = 0; i < n; i++) {
      if (!r.stalled[i]) continue;
      const from = i;
      while (i < n && r.stalled[i]) i++;
      stalls.push(svg('rect', { x: bot.X(r.t[from]), y: 34, width: Math.max(1, bot.X(r.t[i - 1] + 0.5) - bot.X(r.t[from])), height: 268, fill: tint(COL.error, 0.24) }));
    }
    redraw(under, ...stalls);
    redraw(g,
      top.curve(pts(r.bw), TONE.soft, 1.8, '5 3'), top.curve(pts(r.rate), COL.request, 2.6),
      bot.between(pts(r.buffer), pts(r.buffer).map(([x]): Pt => [x, 0]), COL.cache, 0.16), bot.curve(pts(r.buffer), COL.cache, 2.4),
      ...(now < T_END ? [line(bot.X(now), 34, bot.X(now), 302, TONE.ink, 1.3, { 'stroke-dasharray': '4 3' })] : []));
    const shown = r.stalled.slice(0, n).filter(Boolean).length * 0.5;
    f.readout.textContent = `${abr ? 'Adaptive bitrate' : 'Always 5.8 Mb/s'}, bandwidth falling to ${drop} Mb/s from 30 s to 80 s: ${shown ? `stalled for ${shown.toFixed(1)} s` : 'no stalls'}${now >= T_END ? `${r.stalls ? `, in ${r.stalls} stall${r.stalls === 1 ? '' : 's'}` : ''}; average bitrate ${r.meanRate.toFixed(1)} Mb/s.` : ' so far.'}`;
    if (t.goal === 'smooth' && abr && drop <= 2 && now >= T_END && r.stalls === 0) t.done();
  };
  const time = slider('Time', 0, T_END, 0.1, now, (v) => `${Math.round(v)} s`, (v) => {
    now = v;
    paint();
  }, 'clock');
  const play = player(time, ctx, { seconds: 9 });
  const dropS = slider('Bandwidth during the dip', 0.5, 6, 0.5, drop, (v) => `${v} Mb/s`, (v) => {
    drop = v;
    paint();
  }, 'busy');
  const mode = pick(['Fixed 5.8 Mb/s', 'Adaptive bitrate'], 0, (i) => {
    abr = i === 1;
    paint();
  });
  f.controls.append(mode.node, play.node, time.node, dropS.node);
  paint();
  return f.node;
}

export const FIGS = {
  'edge-cache': figure(['ninety'], (ctx, t) => cacheFigure(ctx, t)),
  'edge-abr': figure(['smooth'], (ctx, t) => abrFigure(ctx, t)),
};
