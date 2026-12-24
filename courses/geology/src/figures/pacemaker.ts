// Lesson 16, The pacemaker of the ice ages: how tilt, the orbit's stretch and
// the timing of the closest approach set the summer sunshine at 65° N; and the
// deep-sea record (LR04), tested against cycles of a chosen length.

import { svg } from 'didactics/dom';
import { line, redraw, type P } from 'didactics/draw';
import { segmented } from 'didactics/ui';
import { axes } from '../../../../models/diagram-art/src/axes';
import lr04 from '../data/lr04.json';
import orbit from '../data/orbit.json';
import { COL, dial, figure, player, slider } from './kit';
import { INK, LOOK } from './look';
import { arrow, tuck } from './pieces';

const W = 400;

// ---- Summer sunshine at 65° N ---------------------------------------------------------

const S0 = 1361;
const LAT = (65 * Math.PI) / 180;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * Average sunshine over the day of the June solstice at 65° N, W/m², for an
 * axial tilt `tilt` (degrees), eccentricity `e`, and the Earth closest to the
 * Sun in month `peri` (0 = January).
 */
export function juneSun(tilt: number, e: number, peri: number): number {
  const d = (tilt * Math.PI) / 180;
  const h0 = Math.acos(Math.max(-1, Math.min(1, -Math.tan(LAT) * Math.tan(d))));
  // Angle around the orbit from the closest approach to the June solstice.
  const v = ((5.6 - peri) / 12) * 2 * Math.PI;
  const near = ((1 + e * Math.cos(v)) / (1 - e * e)) ** 2;
  return (S0 / Math.PI) * near * (h0 * Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.sin(h0));
}
export const TODAY = juneSun(23.44, 0.0167, 0);

const GOLD = '#f6c65a';
const SEA = { day: '#6fb0dc', night: '#24344f' } as const;

/** The orbit from above, its stretch drawn five times larger than it is, with the Earth where it stands in June. The closest approach is at the left. */
function orbitView(cx: number, cy: number, a: number, e: number, peri: number, k = 1): SVGElement[] {
  const ee = Math.min(0.9, e * 5);
  const b = a * Math.sqrt(1 - ee * ee);
  const sunX = cx - a * ee; // the Sun at one focus
  const v = ((5.6 - peri) / 12) * 2 * Math.PI;
  const r = (a * (1 - ee * ee)) / (1 + ee * Math.cos(v));
  const [ex, ey] = [sunX - r * Math.cos(v), cy + r * Math.sin(v) * (b / a)];
  return [
    svg('ellipse', { cx, cy, rx: a, ry: b, fill: 'none', stroke: LOOK.color.pale, 'stroke-width': 1.2 }),
    line(sunX, cy, ex, ey, GOLD, 1.3, { opacity: 0.7 }),
    svg('circle', { cx: sunX, cy, r: 15 * k, fill: GOLD, opacity: 0.22 }), svg('circle', { cx: sunX, cy, r: 9 * k, fill: GOLD }),
    line(cx - a, cy - 6, cx - a, cy + 6, LOOK.color.cream, 1.6),
    svg('circle', { cx: ex, cy: ey, r: 7 * k, fill: SEA.day, stroke: LOOK.color.cream, 'stroke-width': 1.4 }),
    LOOK.cream(ex, ey + (ey > cy + 8 ? 20 : ey < cy - 30 ? 16 : -11) * (k < 1 ? 0.8 : 1), 'June', { anchor: ex > cx ? 'end' : 'start', edge: LOOK.dusk[0] }),
  ];
}

/** The Earth side-on in June, the Sun's light coming from the left: the circle at 65° N is gold where it is day. */
function tiltView(gx: number, gy: number, R: number, tilt: number): SVGElement[] {
  const tr = (tilt * Math.PI) / 180;
  // In June the north end of the axis leans toward the Sun.
  const axis: P = [-Math.sin(tr), -Math.cos(tr)];
  const equator: P = [-Math.cos(tr), Math.sin(tr)];
  const at = (k: number): P => [gx + R * (k * Math.cos(LAT) * equator[0] + Math.sin(LAT) * axis[0]), gy + R * (k * Math.cos(LAT) * equator[1] + Math.sin(LAT) * axis[1])];
  const [day, night] = [at(1), at(-1)];
  // Where that circle passes from day into night.
  const u = Math.max(0, Math.min(1, (gx - day[0]) / (night[0] - day[0])));
  const dusk: P = [gx + 0, day[1] + (night[1] - day[1]) * u];
  return [
    svg('circle', { cx: gx, cy: gy, r: R, fill: SEA.night }),
    svg('path', { d: `M${gx},${gy - R}A${R},${R} 0 0 0 ${gx},${gy + R}Z`, fill: SEA.day }),
    line(gx - axis[0] * (R + 13), gy - axis[1] * (R + 13), gx + axis[0] * (R + 13), gy + axis[1] * (R + 13), LOOK.color.cream, 1.6),
    line(...dusk, ...night, LOOK.color.pale, 1.6),
    line(...day, ...dusk, '#8a4a12', 5), line(...day, ...dusk, GOLD, 3),
  ];
}

// What it is for: working out which tilt, stretch and closest month together
// make a cold northern summer, the kind that lets last winter's snow stay.
export const orbitFigure = figure(['cold'], (_ctx, t) => {
  const f = LOOK.frame(W, 296, 4, LOOK.dusk);
  f.svg.setAttribute('aria-label', 'On the left the Earth’s orbit from above, with the Sun off center and the Earth in June. On the right the Earth from the side, its axis tilted toward the Sun. Below, a scale of the midsummer sunshine at 65° north, with today marked.');
  const g = svg('g');
  let tilt = 23.44;
  let e = 0.0167;
  let peri = 0;
  const BX = (w: number) => 14 + ((w - 400) / 200) * 372;
  const [BY, COLD, WARM] = [240, 445, 520];
  f.svg.append(
    LOOK.pale(14, 20, 'the orbit from above, its stretch × 5'), LOOK.pale(386, 20, 'the Earth in June', { anchor: 'end' }),
    svg('rect', { x: BX(400), y: BY, width: BX(COLD) - BX(400), height: 14, fill: '#7cc0e6' }),
    svg('rect', { x: BX(COLD), y: BY, width: BX(WARM) - BX(COLD), height: 14, fill: '#8d8090' }),
    svg('rect', { x: BX(WARM), y: BY, width: BX(600) - BX(WARM), height: 14, fill: '#ee9a62' }),
    LOOK.cream(BX(400), BY + 50, 'snow can last'), LOOK.cream(BX(600), BY + 50, 'ice sheets can melt back', { anchor: 'end' }),
    ...[400, 450, 500, 550, 600].flatMap((v) => [line(BX(v), BY + 14, BX(v), BY + 19, LOOK.color.cream, 1.2), LOOK.pale(BX(v), BY + 33, v === 600 ? '600 W/m²' : `${v}`, { anchor: v === 400 ? 'start' : v === 600 ? 'end' : 'middle' })]),
    line(BX(TODAY), BY - 3, BX(TODAY), BY + 14, LOOK.color.cream, 1.6), LOOK.pale(BX(TODAY), BY + 46, 'today', { anchor: 'middle' }), line(BX(TODAY), BY + 20, BX(TODAY), BY + 35, LOOK.color.pale, 0.8),
    g,
  );
  const paint = () => {
    const q = juneSun(tilt, e, peri);
    const x = BX(Math.max(400, Math.min(600, q)));
    redraw(g,
      ...orbitView(106, 112, 80, e, peri),
      LOOK.pale(106 - 80 + 6, 130, 'closest', { edge: LOOK.dusk[0] }), LOOK.pale(106 - 80 + 6, 144, MONTHS[peri], { edge: LOOK.dusk[0] }),
      ...[0, 1, 2, 3].map((k) => arrow(212, 76 + k * 24, 242, 76 + k * 24, GOLD, 1.8)),
      ...tiltView(316, 112, 50, tilt),
      LOOK.cream(272, 60, '65° N', { anchor: 'end' }), line(275, 58, 316 + 50 * (-Math.cos(LAT) * Math.cos((tilt * Math.PI) / 180) - Math.sin(LAT) * Math.sin((tilt * Math.PI) / 180)) - 3, 112 + 50 * (Math.cos(LAT) * Math.sin((tilt * Math.PI) / 180) - Math.sin(LAT) * Math.cos((tilt * Math.PI) / 180)) - 1, LOOK.color.cream, 1.3),
      LOOK.cream(316, 188, `tilt ${tilt.toFixed(1)}°`, { anchor: 'middle' }),
      // The reading, over its place on the scale.
      svg('path', { d: `M${x.toFixed(1)},${BY - 1}l-7,-10h14Z`, fill: GOLD, stroke: LOOK.dusk[0], 'stroke-width': 1 }),
      LOOK.cream(Math.max(56, Math.min(344, x)), BY - 15, `${Math.round(q)} W/m²`, { anchor: 'middle', as: 'title', color: GOLD }),
    );
    const dq = q - TODAY;
    f.readout.textContent = `Midsummer sunshine at 65° N, averaged over the day: ${Math.round(q)} W/m², ${Math.round(dq) === 0 ? 'the same as today' : `${Math.abs(Math.round(dq))} ${dq >= 0 ? 'more' : 'less'} than today`}. ${
      q <= 445 ? 'A summer this weak may not melt the last winter’s snow on the northern lands, and ice sheets can start to grow.' : q >= 520 ? 'A summer this strong can melt back the ice sheets.' : ''}`;
    if (q <= 445 && t.goal === 'cold') t.done();
  };
  const ts = slider('Tilt of the axis', 22.1, 24.5, 0.05, tilt, (v) => `${v.toFixed(2)}°`, (v) => { tilt = v; paint(); }, 'heat');
  const es = slider('Stretch of the orbit', 0, 0.06, 0.001, e, (v) => (v < 0.005 ? 'a circle' : `eccentricity ${v.toFixed(3)}`), (v) => { e = v; paint(); }, 'old');
  const ps = dial('Closest to the Sun in', { value: peri, max: 12, labels: ['Jan', 'Apr', 'Jul', 'Oct'], show: (v) => MONTHS[v], onInput: (v) => { peri = v; paint(); }, color: 'water' });
  f.controls.append(ts.node, es.node, ps.node);
  paint();
  return f.node;
});

// ---- The deep-sea record, against cycles of a chosen length ------------------------------

const AGE = lr04.age_ka as number[];
const D18 = lr04.d18o as number[];

type Window = 'recent' | 'older';
const WINDOWS: Record<Window, [number, number]> = { recent: [0, 800], older: [1200, 2000] };

/** The record in a window, evened out to 1,000-year steps, with its mean and trend removed. */
function windowed(w: Window): { t: number[]; y: number[] } {
  const [a, b] = WINDOWS[w];
  const t: number[] = [];
  const y: number[] = [];
  let j = 0;
  for (let k = a; k <= b; k += 1) {
    while (j + 1 < AGE.length && AGE[j + 1] < k) j++;
    const f = AGE[j + 1] === AGE[j] ? 0 : (k - AGE[j]) / (AGE[j + 1] - AGE[j]);
    t.push(k);
    y.push(D18[j] + f * (D18[j + 1] - D18[j]));
  }
  const n = t.length;
  const mt = t.reduce((s, v) => s + v, 0) / n;
  const my = y.reduce((s, v) => s + v, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) { sxy += (t[i] - mt) * (y[i] - my); sxx += (t[i] - mt) ** 2; }
  const slope = sxy / sxx;
  return { t, y: y.map((v, i) => v - my - slope * (t[i] - mt)) };
}

/** How well a cycle of `period` thousand years fits the record, 0 to 1, and its phase. */
export function cycleFit(w: Window, period: number): { fit: number; phase: number; amp: number } {
  const { t, y } = windowed(w);
  let c = 0;
  let s = 0;
  let yy = 0;
  for (let i = 0; i < t.length; i++) {
    const a = (2 * Math.PI * t[i]) / period;
    c += y[i] * Math.cos(a);
    s += y[i] * Math.sin(a);
    yy += y[i] * y[i];
  }
  const amp = (2 * Math.hypot(c, s)) / t.length;
  return { fit: Math.min(1, Math.hypot(c, s) / Math.sqrt((yy * t.length) / 2)), phase: Math.atan2(s, c), amp };
}

// What it is for: finding the beat of the ice by trying lengths against the
// record, and seeing that the beat changed. Every length tried leaves its
// score on the lower chart, so the best one shows up as a peak.
export const recordFigure = figure(['beat'], (_ctx, t) => {
  const f = LOOK.frame(W, 306, 3);
  f.svg.setAttribute('aria-label', 'Above, the deep-sea record of ice on land over 800,000 years, with a regular cycle of the length you choose laid over it. Below, how well each length you have tried fits.');
  const g = svg('g');
  let w: Window = 'recent';
  let period = 60;
  const [RED, BLUE] = [LOOK.deep(COL.heat), LOOK.deep(COL.water)];
  const tried: Record<Window, Map<number, number>> = { recent: new Map(), older: new Map() };
  const b2 = axes(LOOK, { x: 44, y: 226, w: 344, h: 48, across: { from: 15, to: 150, marks: [20, 41, 60, 80, 100, 120, [150, '150']] }, up: { from: 0, to: 0.8, marks: [[0, '0%'], [0.8, '80%']], name: 'how well each length you try fits' } });
  tuck(b2.ground, 388, '150');
  f.svg.append(...b2.ground, LOOK.soft(388, 218, 'length, thousand years', { anchor: 'end' }), g);
  const paint = () => {
    const [a, b] = WINDOWS[w];
    const top = axes(LOOK, {
      x: 44, y: 34, w: 344, h: 132,
      across: { from: a, to: b, marks: [0, 0.25, 0.5, 0.75, 1].map((k) => a + k * (b - a)) },
      up: { from: 5.2, to: 2.8, marks: [[5, 'more'], [3, 'less']], name: 'ice on land' },
    });
    tuck(top.ground, 388, b.toLocaleString('en-US'));
    const pts: P[] = [];
    for (let i = 0; i < AGE.length; i++) if (AGE[i] >= a && AGE[i] <= b) pts.push([AGE[i], D18[i]]);
    const { fit, phase, amp } = cycleFit(w, period);
    tried[w].set(period, fit);
    const mean = pts.reduce((s, p) => s + p[1] / pts.length, 0);
    const wave: P[] = [];
    for (let k = a; k <= b; k += 2) wave.push([k, mean + amp * Math.cos((2 * Math.PI * k) / period - phase)]);
    const peaks: SVGElement[] = [];
    // A band at each peak of ice in the fitted cycle.
    for (let n = Math.ceil(((a * 2 * Math.PI) / period - phase) / (2 * Math.PI)); ; n++) {
      const k = ((2 * Math.PI * n + phase) * period) / (2 * Math.PI);
      if (k > b) break;
      if (k >= a) peaks.push(line(top.X(k), 34, top.X(k), 166, RED, 1, { opacity: 0.35 }));
    }
    const scores = [...tried[w]].sort((p, q) => p[0] - q[0]);
    redraw(g,
      ...top.ground, ...peaks,
      top.curve(pts, BLUE, 1.7), top.curve(wave, RED, 2.2),
      LOOK.soft(388, 26, 'thousand years ago', { anchor: 'end' }),
      ...scores.map(([p, v]) => line(b2.X(p), 274, b2.X(p), b2.Y(Math.min(0.8, v)), COL.heat, 2.4, { opacity: p === period ? 1 : 0.4 })),
      b2.dot(period, Math.min(0.8, fit), RED, 5),
      LOOK.ink(b2.X(period) + (b2.X(period) > 340 ? -9 : 9), Math.max(238, b2.Y(Math.min(0.8, fit)) + 2), `${Math.round(fit * 100)}%`, { anchor: b2.X(period) > 340 ? 'end' : 'start', color: RED, edge: LOOK.paper[0] }),
    );
    f.readout.textContent = `A cycle ${period} thousand years long (red) against the oxygen-isotope record from the shells of foraminifera in deep-sea mud (blue). ${fit > 0.45 ? 'A strong fit: the record swings to this beat.' : fit > 0.25 ? 'A partial fit.' : 'A poor fit.'}`;
    if (w === 'older' && Math.abs(period - 41) <= 3 && t.goal === 'beat') t.done();
  };
  const ws = segmented([{ value: 'recent', label: 'Last 800,000 years' }, { value: 'older', label: '1.2 to 2 million years ago' }] as const, 'recent', (v) => { w = v; paint(); });
  const ps = slider('Length of the cycle', 15, 150, 1, period, (v) => `${v} thousand years`, (v) => { period = v; paint(); }, 'heat');
  f.controls.append(ws, ps.node);
  paint();
  return f.node;
});

// ---- The last 800,000 years, played: the orbit, the summer sunshine and the ice ----------

const SPAN = 800;
const ORB_E = orbit.e as number[];
const ORB_TILT = orbit.tilt as number[];
const ORB_PERI = orbit.peri as number[];

/** The orbit `ka` thousand years ago (Laskar 2004), and the midsummer sunshine at 65° N it gives. */
export function orbitAt(ka: number): { e: number; tilt: number; peri: number; sun: number } {
  const k = Math.max(0, Math.min(ORB_E.length - 1, Math.round(ka)));
  const e = ORB_E[k];
  const tilt = ORB_TILT[k];
  const peri = ORB_PERI[k];
  return { e, tilt, peri, sun: juneSun(tilt, e, peri) };
}

/** The LR04 value `ka` thousand years ago, read between its samples. */
export function iceAt(ka: number): number {
  let j = 0;
  while (j + 1 < AGE.length && AGE[j + 1] < ka) j++;
  const f = AGE[j + 1] === AGE[j] ? 0 : Math.max(0, Math.min(1, (ka - AGE[j]) / (AGE[j + 1] - AGE[j])));
  return D18[j] + f * (D18[j + 1] - D18[j]);
}

// What it is for: comparing three rhythms on one clock, and seeing that the ice
// does not simply follow the sunshine: it grows slowly and melts fast.
export const cyclesFigure = figure(['played'], (ctx, t) => {
  const f = LOOK.frame(W, 330, 5);
  f.svg.setAttribute('aria-label', 'Above, the Earth’s orbit and tilt at a moment in the last 800,000 years. Below, two charts on one clock: the midsummer sunshine at 65° north, and the ice on land from the deep-sea record.');
  let pos = 0;
  const today = iceAt(0);
  const across = { from: SPAN, to: 0, marks: [] };
  const sunAxes = axes(LOOK, { x: 44, y: 156, w: 344, h: 56, across, up: { from: 420, to: 570, marks: [450, 500, 550] } });
  const iceAxes = axes(LOOK, { x: 44, y: 240, w: 344, h: 56, across: { ...across, marks: [800, 600, 400, 200, [0, 'today']] }, up: { from: 5.1, to: 3.0, marks: [[4.9, 'more'], [3.2, 'less']] } });
  tuck(iceAxes.ground, 388, 'today');
  const [GOLDEN, BLUE, RED] = ['#a8760a', LOOK.deep(COL.water), LOOK.deep(COL.heat)];
  const ages = Array.from({ length: SPAN + 1 }, (_, i) => SPAN - i);
  // Both curves are drawn once; time only uncovers them.
  const seen = svg('rect', { x: 44, y: 130, width: 0, height: 180 });
  const clip = `cycles-${Math.random().toString(36).slice(2, 8)}`;
  const mark = line(44, 150, 44, 296, RED, 1.6);
  const [sunDot, iceDot] = [sunAxes.dot(0, 500, GOLDEN, 5), iceAxes.dot(0, 4, BLUE, 5)];
  const g = svg('g');
  f.svg.append(
    svg('linearGradient', { id: `${clip}-sky`, x1: 0, y1: 0, x2: 0, y2: 1 }, svg('stop', { offset: 0, 'stop-color': LOOK.dusk[0] }), svg('stop', { offset: 1, 'stop-color': '#4a3b52' })),
    svg('rect', { width: W, height: 130, fill: `url(#${clip}-sky)` }), g,
    ...sunAxes.ground, ...iceAxes.ground,
    LOOK.ink(48, 149, 'midsummer sunshine at 65° N, W/m²', { color: GOLDEN }),
    LOOK.ink(48, 233, 'ice on land, from deep-sea shells', { color: BLUE }),
    LOOK.soft(388, 326, 'thousand years ago', { anchor: 'end' }),
    iceAxes.curve([[SPAN, today], [0, today]], INK, 1, '4 4'),
    svg('clipPath', { id: clip }, seen),
    svg('g', { 'clip-path': `url(#${clip})` }, sunAxes.curve(ages.map((k) => [k, orbitAt(k).sun] as const), '#c98f12', 1.6), iceAxes.curve(ages.map((k) => [k, iceAt(k)] as const), BLUE, 1.8)),
    mark, sunDot, iceDot,
  );
  const paint = () => {
    const ka = SPAN - pos;
    const o = orbitAt(ka);
    const more = iceAt(ka) - today;
    const x = sunAxes.X(ka);
    seen.setAttribute('width', (x - 44).toFixed(2));
    mark.setAttribute('transform', `translate(${(x - 44).toFixed(2)} 0)`);
    for (const [dot, y] of [[sunDot, sunAxes.Y(o.sun)], [iceDot, iceAxes.Y(iceAt(ka))]] as const) { dot.setAttribute('cx', x.toFixed(2)); dot.setAttribute('cy', y.toFixed(2)); }
    redraw(g,
      ...orbitView(60, 56, 42, o.e, o.peri, 0.7), LOOK.pale(60, 122, 'orbit, stretch × 5', { anchor: 'middle' }),
      ...tiltView(168, 56, 32, o.tilt), LOOK.pale(172, 122, `tilt ${o.tilt.toFixed(1)}°`, { anchor: 'middle' }),
      LOOK.cream(390, 26, ka < 0.5 ? 'Today' : `${Math.round(ka)},000 years ago`, { anchor: 'end', as: 'title' }),
      LOOK.pale(390, 50, 'closest to the Sun', { anchor: 'end' }), LOOK.pale(390, 65, `in ${MONTHS[Math.floor(o.peri) % 12]}`, { anchor: 'end' }),
      LOOK.pale(390, 83, `stretch ${o.e.toFixed(3)}`, { anchor: 'end' }),
      LOOK.cream(390, 106, `${Math.round(o.sun)} W/m²`, { anchor: 'end', as: 'title', color: GOLD }), LOOK.pale(390, 121, 'at 65° N in June', { anchor: 'end' }),
    );
    f.readout.textContent = ka < 0.5
      ? 'Today. The sunshine has swung up and down about every 20,000 years, fastest of all, while the ice grew slowly over about 90,000 years at a time and then melted in a few thousand: the sawtooth. The orbit sets when a melt can start; the ice and the carbon dioxide decide how big each swing is.'
      : `${Math.round(ka)},000 years ago: tilt ${o.tilt.toFixed(1)}°, closest to the Sun in ${MONTHS[Math.floor(o.peri) % 12]}, so ${Math.round(o.sun)} W/m² of midsummer sunshine at 65° N (${Math.round(TODAY)} today). The ice sheets then held ${more > 0.15 ? 'more ice than today' : more < -0.1 ? 'a little less ice than today' : 'about as much ice as today'}.`;
    if (pos >= SPAN && t.goal === 'played') t.done();
  };
  const ts = slider('Time', 0, SPAN, 1, 0, (v) => (v >= SPAN ? 'today' : `${SPAN - v},000 years ago`), (v) => { pos = v; paint(); }, 'water');
  f.controls.append(player(ts, ctx, { seconds: 24 }).node, ts.node);
  paint();
  return f.node;
});
