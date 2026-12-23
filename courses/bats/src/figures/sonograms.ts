// Lesson L2, Reading a sonogram: one call through three kinds of detector
// (a still), the parts of a sonogram (a still), building a call and hearing
// it (live), and naming Washington bats from their calls (live, a drill).
// The calls are synthesised from rounded published values and played slowed
// ten times, as a time-expansion detector plays them.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { shuffle } from 'didactics/rng';
import { span } from '../../../../models/diagram-art/src/type';
import { COL, figure, slider, verdict, type FigureFactory } from './kit';
import { freqAt, type Sweep } from './heterodyne';
import { chirp, DEEP, LOOK } from './look';
import { para } from './parts';
import { playButton, type Call } from './sound';

const W = 400;

/** A Washington bat's search call, rounded: sweep, how loud (0 to 1), how often, and a second harmonic. */
export interface Caller {
  name: string;
  sweep: Sweep;
  /** Seconds between calls. */
  every: number;
  gain: number;
  harmonic?: boolean;
  why: string;
}

/** The callers the drill asks about, by the group a listener can actually name from a sonogram. */
export const CALLERS: readonly Caller[] = [
  { name: 'Hoary bat', sweep: { start: 27, end: 19, dur: 12, bend: 1.6 }, every: 0.3, gain: 1, why: 'Low, long and shallow, near 20 kHz, with long gaps: a big bat hunting in open sky.' },
  { name: 'Big brown or silver-haired', sweep: { start: 52, end: 27, dur: 9, bend: 3 }, every: 0.16, gain: 1, why: 'A steep start bending into a long tail near 25 to 28 kHz. Telling these two apart from one call is often impossible.' },
  { name: 'Little brown myotis', sweep: { start: 85, end: 40, dur: 5, bend: 2.5 }, every: 0.09, gain: 0.9, why: 'A steep sweep ending near 40 kHz, about 5 ms long.' },
  { name: '50 kHz myotis (Yuma or California)', sweep: { start: 95, end: 50, dur: 4, bend: 2.5 }, every: 0.08, gain: 0.9, why: 'Short and steep, ending near 50 kHz. Yuma and California myotis overlap so much that many surveys leave them as one group.' },
  { name: "Townsend's big-eared bat", sweep: { start: 40, end: 22, dur: 3, bend: 1.3 }, every: 0.1, gain: 0.3, harmonic: true, why: 'Faint, short, with a second harmonic as strong as the first: the whispering bat, heard only within a few metres.' },
];

/** The sweep's average slope, in kHz per millisecond. */
export const slope = (s: Sweep): number => (s.start - s.end) / s.dur;

/**
 * The caller whose search call is nearest a sweep by its end frequency
 * (kHz) and its length (ms), weighed so that 5 kHz counts like 3 ms.
 */
export function nearest(s: Sweep): Caller {
  const score = (c: Caller) => Math.hypot((s.end - c.sweep.end) / 5, (s.dur - c.sweep.dur) / 3);
  return CALLERS.reduce((best, c) => (score(c) < score(best) ? c : best));
}

/** One call and its harmonic as sound.ts calls, at `at` seconds real time. */
export const callSound = (c: Pick<Caller, 'sweep' | 'gain' | 'harmonic'>, at = 0): Call[] => {
  const one: Call = { at, dur: c.sweep.dur / 1000, from: c.sweep.start * 1000, to: c.sweep.end * 1000, gain: c.gain };
  return c.harmonic ? [one, { ...one, from: one.from * 2, to: one.to * 2, gain: c.gain * 0.8 }] : [one];
};

/** A train of `n` calls of one caller, real time. */
export const callTrain = (c: Caller, n = 6): Call[] => Array.from({ length: n }, (_, k) => callSound(c, k * c.every)).flat();

// ---- Drawing a sonogram ---------------------------------------------------------------------------

interface Panel { x: number; y: number; w: number; h: number; ms: number; khz: number }

/** A sonogram's axes: frequency up the side, time along the bottom. */
function sonoAxes(p: Panel, tickMs: readonly number[], tickKhz: readonly number[], unit = 'ms'): SVGElement[] {
  const X = (ms: number) => p.x + (ms / p.ms) * p.w;
  const Y = (k: number) => p.y + p.h - (k / p.khz) * p.h;
  const rule = (d: string, a: number, w = 0.8) => svg('path', { d, stroke: LOOK.color.ink, 'stroke-width': w, opacity: a });
  return [
    svg('rect', { x: p.x, y: p.y, width: p.w, height: p.h, fill: '#ffffff', opacity: 0.4 }),
    ...tickKhz.flatMap((k) => [rule(`M${p.x},${Y(k)} H${p.x + p.w}`, 0.17), LOOK.soft(p.x - 6, Y(k) + 4, `${k}`, { anchor: 'end' })]),
    ...tickMs.flatMap((ms) => [rule(`M${X(ms)},${p.y + p.h} v5`, 0.8, 1.2), LOOK.soft(X(ms), p.y + p.h + 19, `${ms}`, { anchor: 'middle' })]),
    rule(`M${p.x},${p.y + p.h} H${p.x + p.w}`, 0.8, 1.3),
    ...(unit ? [LOOK.soft(p.x + p.w, p.y + p.h + 34, unit, { anchor: 'end' })] : []),
  ];
}

/** Points along a call on a panel, starting at `t0` ms, from `from` to `to` of the way through. */
const along = (p: Panel, s: Sweep, t0: number, mult = 1, from = 0, to = 1): P[] => {
  const pts: P[] = [];
  for (let i = 0; i <= 30; i++) {
    const u = from + ((to - from) * i) / 30;
    pts.push([p.x + ((t0 + u * s.dur) / p.ms) * p.w, p.y + p.h - ((freqAt(s, u) * mult) / p.khz) * p.h]);
  }
  return pts.filter(([, y]) => y >= p.y - 1);
};

/** A call's trace on a panel; fainter for a quieter call, as a sonogram shows loudness. */
const trace = (p: Panel, s: Sweep, t0: number, gain = 1, mult = 1, width = 3.6): SVGElement =>
  svg('g', { opacity: (0.3 + 0.7 * gain).toFixed(2) }, chirp(along(p, s, t0, mult), COL.call, width));

// ---- One call, three detectors (still) ------------------------------------------------------------

/**
 * What the reader should be able to work out: what each kind of detector keeps
 * of a call and what it throws away. The same call three times, with what is
 * lost left as a faint line.
 */
export const methodsStill = () => {
  const s = LOOK.still(W, 292);
  const call: Sweep = { start: 90, end: 45, dur: 5, bend: 3 };
  const DIAL = 48;
  const panel = (i: number): Panel => ({ x: 38 + i * 121, y: 44, w: 108, h: 126, ms: 7, khz: 100 });
  const [pH, pF, pT] = [0, 1, 2].map(panel);
  const Y = (p: Panel, k: number) => p.y + p.h - (k / p.khz) * p.h;
  // Heterodyne: only the slice within 5 kHz of a 48 kHz dial.
  const kept = Array.from({ length: 101 }, (_, i) => i / 100).filter((u) => Math.abs(freqAt(call, u) - DIAL) <= 5);
  const ghost = (p: Panel) => svg('path', { d: `M${along(p, call, 0).map((q) => q.join(',')).join('L')}`, fill: 'none', stroke: COL.call, 'stroke-width': 1.6, 'stroke-dasharray': '3 4', opacity: 0.6 });
  const col = (p: Panel, title: string, body: string, kHz: readonly number[]) => [
    ...sonoAxes(p, [0, 5], kHz, ''),
    ...title.split('|').map((l, k, all) => LOOK.ink(p.x + p.w / 2, 34 - (all.length - 1 - k) * 14, l, { anchor: 'middle' })),
    ...para(p.x + 2, 210, body, 17, { step: 14 }),
  ];
  s.svg.append(
    ...col(pH, 'Heterodyne', 'Live. Hears only the slice within 5 kHz of the dial.', [0, 50, 100]),
    svg('rect', { x: pH.x, y: Y(pH, DIAL + 5), width: pH.w, height: Y(pH, DIAL - 5) - Y(pH, DIAL + 5), fill: COL.good, opacity: 0.26 }),
    ghost(pH), chirp(along(pH, call, 0, 1, kept[0], kept[kept.length - 1]), COL.call, 4),
    ...col(pF, 'Frequency|division', 'Live. The whole shape, no loudness: a dot is ten waves counted.', []),
    // Frequency division: the whole shape, as dots, one per counted burst.
    ...Array.from({ length: 14 }, (_, i) => along(pF, call, 0, 1, i / 13, i / 13)[0]).map(([cx, cy]) => svg('circle', { cx, cy, r: 3.2, fill: COL.call })),
    ...col(pT, 'Time|expansion', 'The whole call, loudness and all, ten times slower.', []),
    trace(pT, call, 0, 1, 1, 4.4),
    LOOK.soft(12, 34, 'kHz'), LOOK.soft(32, 189, 'ms', { anchor: 'end' }),
  );
  return { node: s.node };
};

// ---- The parts of a sonogram (still) --------------------------------------------------------------

/**
 * What the reader should learn: the measurements that name a bat, and where
 * each is read off the picture: start, length, and the flattest part, whose
 * pitch is the best clue.
 */
export const anatomyStill = () => {
  const s = LOOK.still(W, 296);
  const p: Panel = { x: 34, y: 54, w: 242, h: 190, ms: 14, khz: 60 };
  const call: Sweep = { start: 52, end: 27, dur: 9, bend: 3 };
  const X = (ms: number) => p.x + (ms / p.ms) * p.w;
  const Y = (k: number) => p.y + p.h - (k / p.khz) * p.h;
  const t0 = 2;
  const leader = (d: string) => svg('path', { d, fill: 'none', stroke: LOOK.color.ink, 'stroke-width': 1.3 });
  s.svg.append(
    ...sonoAxes(p, [0, 2, 4, 6, 8, 10, 12, 14], [0, 20, 40, 60]),
    LOOK.soft(p.x - 6, p.y - 12, 'kHz', { anchor: 'end' }),
    // The flattest part, marked on the scale where its pitch is read.
    svg('rect', { x: p.x, y: Y(29), width: p.w, height: Y(26.6) - Y(29), fill: COL.call, opacity: 0.14 }),
    trace(p, call, t0, 1, 1, 5),
    LOOK.ink(X(t0) + 14, Y(call.start) + 4, `starts at ${call.start} kHz`),
    LOOK.soft(X(t0 + 1.7) + 8, Y(41), 'steep: fast sweep'),
    leader(`M${X(8.6)},${Y(27) + 5} V${Y(27) + 24}`),
    LOOK.ink(X(7), Y(27) + 38, 'the flattest part: its', { anchor: 'middle', color: DEEP.call }),
    LOOK.ink(X(7), Y(27) + 53, 'characteristic frequency, 28 kHz', { anchor: 'middle', color: DEEP.call }),
    // Duration bracket.
    span(X(t0), p.y - 12, X(t0 + call.dur), p.y - 12, LOOK.color.ink),
    svg('path', { d: `M${X(t0)},${p.y - 6} V${Y(call.start) - 6} M${X(t0 + call.dur)},${p.y - 6} V${Y(call.end) - 8}`, stroke: LOOK.color.ink, 'stroke-width': 0.8, 'stroke-dasharray': '2 4' }),
    LOOK.ink(X(t0 + call.dur / 2), p.y - 22, `duration ${call.dur} ms`, { anchor: 'middle' }),
    // The interval, off to the right with the axis broken.
    svg('path', { d: `M284,${p.y + p.h} l5,-8 m1,8 l5,-8`, stroke: LOOK.color.ink, 'stroke-width': 1.5 }),
    ...para(288, 60, 'The next call comes about 150 ms later, far off this scale. The gap between call starts is the interval; it shrinks as the bat closes on prey (lesson 4).', 16, { step: 14 }),
    LOOK.soft(388, 24, 'darker is louder', { anchor: 'end' }),
  );
  return { node: s.node };
};

// ---- Build a call (live) --------------------------------------------------------------------------

/** The target the reader builds: a Yuma myotis's search call. */
export const YUMA = { endNear: 50, endBy: 3, startAtLeast: 80, durAtMost: 6 } as const;

/** Whether a sweep would pass for a Yuma myotis's search call. */
export const passesForYuma = (s: Sweep): boolean =>
  Math.abs(s.end - YUMA.endNear) <= YUMA.endBy && s.start >= YUMA.startAtLeast && s.dur <= YUMA.durAtMost;

// What the reader should be able to work out: start, end and length set a
// call's slope, and the three together say which bat it could be.
export const buildFigure = figure(['yuma'], (_ctx, t) => {
  const f = LOOK.frame(W, 250, 4);
  const g = svg('g');
  f.svg.append(g);
  const s: Sweep = { start: 50, end: 25, dur: 12, bend: 2.5 };
  const p: Panel = { x: 38, y: 34, w: 208, h: 170, ms: 20, khz: 110 };
  const good = LOOK.deep(COL.good);
  const Y = (k: number) => p.y + p.h - (k / p.khz) * p.h;
  const paint = () => {
    if (s.end >= s.start) s.end = s.start - 1;
    const like = nearest(s);
    const sl = slope(s);
    redraw(g,
      ...sonoAxes(p, [0, 5, 10, 15, 20], [0, 20, 40, 60, 80, 100]),
      LOOK.soft(p.x - 6, p.y - 10, 'kHz', { anchor: 'end' }),
      svg('rect', { x: p.x, y: Y(53), width: p.w, height: Y(47) - Y(53), fill: COL.good, opacity: 0.28 }),
      LOOK.ink(p.x + p.w - 5, Y(53) - 6, 'Yuma ends here', { anchor: 'end', color: good }),
      trace(p, s, 2, 1, 1, 4.4),
      LOOK.soft(260, 40, 'slope'), LOOK.ink(260, 58, `${sl.toFixed(1)} kHz per ms`, { as: 'title' }), LOOK.ink(260, 74, sl > 8 ? 'steep' : sl > 3 ? 'moderate' : 'shallow'),
      LOOK.soft(260, 104, 'slowed ten times'), LOOK.ink(260, 121, `${(s.start / 10).toFixed(1)} to ${(s.end / 10).toFixed(1)} kHz`), LOOK.ink(260, 137, `over ${s.dur * 10} ms`),
      LOOK.soft(260, 167, 'nearest call'), ...para(260, 184, like.name, 20, { strong: true, color: DEEP.call, step: 16 }),
    );
    f.readout.textContent = passesForYuma(s)
      ? `That would pass for a Yuma myotis: a ${s.dur} ms sweep from ${s.start} kHz to ${s.end}, ${sl.toFixed(0)} kHz each millisecond. A short, steep call that ends high suits a small bat working close to water and trees.`
      : `${s.dur > 8
        ? `A ${s.dur} ms call is long: it puts more sound on a distant target, for hunting in open air, but echoes from anything close overlap it.`
        : `A ${s.dur} ms sweep from ${s.start} to ${s.end} kHz.`} For a Yuma: ${s.start >= YUMA.startAtLeast ? '✓' : '○'} start above 80 kHz, ${Math.abs(s.end - YUMA.endNear) <= YUMA.endBy ? '✓' : '○'} end near 50, ${s.dur <= YUMA.durAtMost ? '✓' : '○'} last 6 ms or less.`;
    if (passesForYuma(s)) t.done();
  };
  const a = slider('Starts at', 20, 110, 1, s.start, (v) => `${v} kHz`, (v) => { s.start = v; paint(); }, 'call');
  const b = slider('Ends at', 10, 60, 1, s.end, (v) => `${v} kHz`, (v) => { s.end = v; paint(); }, 'call');
  const c = slider('Lasts', 1, 20, 1, s.dur, (v) => `${v} ms`, (v) => { s.dur = v; paint(); }, 'ink');
  const listen = playButton('Play, slowed ten times', () => Array.from({ length: 4 }, (_, k): Call => ({ at: k * 0.1, dur: s.dur / 1000, from: s.start * 1000, to: s.end * 1000 })));
  f.controls.append(a.node, b.node, c.node, listen);
  paint();
  return f.node;
});

// ---- Name the bat (live) --------------------------------------------------------------------------

// What the reader practices: naming a bat from the pitch, length, slope,
// loudness and rhythm of its calls.
export const drillFigure = figure(['named'], (_ctx, t) => {
  const f = LOOK.frame(W, 232, 3);
  const g = svg('g');
  f.svg.append(g);
  const named = new Set<string>();
  let order = shuffle(CALLERS.map((_, i) => i), Math.random);
  let at = 0;
  let answered = false;
  const p: Panel = { x: 38, y: 34, w: 212, h: 150, ms: 16, khz: 110 };
  const train: Panel = { x: 276, y: 34, w: 110, h: 150, ms: 1000, khz: 110 };
  const current = () => CALLERS[order[at]];
  const paint = () => {
    const c = current();
    f.svg.setAttribute('data-caller', c.name);
    const Y = (k: number) => train.y + train.h - (k / train.khz) * train.h;
    let ticks = '';
    for (let k = 0; k * c.every < 0.995; k++) {
      const x = train.x + 1.5 + ((k * c.every * 1000) / train.ms) * train.w;
      for (const m of c.harmonic ? [1, 2] : [1]) ticks += `M${x.toFixed(1)},${Y(c.sweep.start * m).toFixed(1)} V${Y(c.sweep.end * m).toFixed(1)}`;
    }
    const all = named.size === CALLERS.length;
    redraw(g,
      ...sonoAxes(p, [0, 5, 10], [0, 20, 40, 60, 80, 100], ''),
      LOOK.soft(p.x - 6, p.y - 11, 'kHz', { anchor: 'end' }), LOOK.ink(p.x, p.y - 11, 'one call'),
      trace(p, c.sweep, 2, c.gain, 1, 4.4),
      ...(c.harmonic ? [trace(p, c.sweep, 2, c.gain * 0.8, 2, 3.8)] : []),
      ...sonoAxes(train, [0, 500], [], ''),
      svg('path', { d: ticks, stroke: COL.call, 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0.3 + 0.7 * c.gain }),
      LOOK.ink(train.x, train.y - 11, 'one second'),
      LOOK.soft(388, 203, 'ms', { anchor: 'end' }), LOOK.soft(254, 203, 'ms', { anchor: 'end' }),
      ...CALLERS.map((c2, i) => svg('circle', { cx: 44 + i * 18, cy: 219, r: 6, fill: named.has(c2.name) ? COL.good : 'none', stroke: named.has(c2.name) ? COL.good : LOOK.color.soft, 'stroke-width': 1.6 })),
      LOOK.ink(136, 223.5, `${named.size} of ${CALLERS.length} named`, { color: all ? LOOK.deep(COL.good) : LOOK.color.ink }),
    );
  };
  const answers = el('div', 'chips');
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'btn btn-small';
  next.textContent = 'Next call';
  next.disabled = true;
  const ask = () => {
    answered = false;
    next.disabled = true;
    for (const b of answers.querySelectorAll('button')) { b.disabled = false; b.classList.remove('on'); }
    f.readout.textContent = 'Which bat made this call? Play it if you like: it is slowed ten times.';
    paint();
  };
  CALLERS.forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = c.name;
    b.addEventListener('click', () => {
      if (answered) return;
      answered = true;
      const right = c.name === current().name;
      if (right) named.add(c.name);
      b.classList.add('on');
      for (const x of answers.querySelectorAll('button')) (x as HTMLButtonElement).disabled = true;
      f.readout.replaceChildren(verdict(right, right ? `${c.name}.` : `No: ${current().name}.`), ` ${current().why}`);
      next.disabled = false;
      paint();
      if (named.size === CALLERS.length) t.done();
    });
    answers.append(b);
  });
  next.addEventListener('click', () => {
    at += 1;
    if (at >= order.length) {
      // Go round again, the ones not yet named first.
      order = shuffle(CALLERS.map((_, i) => i), Math.random).sort((x, y) => Number(named.has(CALLERS[x].name)) - Number(named.has(CALLERS[y].name)));
      at = 0;
    }
    ask();
  });
  const listen = playButton('Play, slowed ten times', () => callTrain(current(), 5));
  f.controls.append(listen, answers, next);
  ask();
  return f.node;
});

function el(tag: string, cls: string): HTMLElement {
  const n = document.createElement(tag);
  n.className = cls;
  return n;
}

export const FIGS: Record<string, FigureFactory> = {
  'sono-methods': methodsStill,
  'sono-anatomy': anatomyStill,
  'sono-build': buildFigure,
  'sono-drill': drillFigure,
};

