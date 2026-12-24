// Lesson 2, The same storm, twice the flood: discharge as width times depth
// times speed, the gauge and its rating curve (a still), the hydrograph of a
// storm on a basin the size of the Snoqualmie's (rain, soil, freezing level,
// snow, pavement), and a century of 1-in-100 dice.

import { svg } from 'didactics/dom';
import { arrow, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { button, COL, type FigureFactory, figure, guessFirst, pills, player, slider } from './kit';
import { hachures, INK, LOOK, tints, type Pt } from './look';
import { box, key, patch, rule, run, soil } from './pieces';

const W = 400;

/** Cubic feet a second in a cubic metre a second. */
export const CFS = 35.315;

/** Cubic feet, rounded to what a gauge would say. */
const big = (cfs: number) => { const to = cfs < 1000 ? 10 : 100; return (Math.max(1, Math.round(cfs / to)) * to).toLocaleString('en-US'); };
const both = (q: number) => `${Math.round(q).toLocaleString('en-US')} m³/s (${big(q * CFS)} cubic feet a second)`;

// ---- Discharge ------------------------------------------------------------------------------------

/** Discharge, m³ a second, of a channel `width` m wide and `depth` m deep flowing at an average `speed` m/s. */
export const discharge = (width: number, depth: number, speed: number) => width * depth * speed;

export const dischargeFigure = figure(['flood'], (_ctx, t) => {
  const f = LOOK.frame(W, 240, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let width = 40;
  let depth = 1;
  let speed = 1;
  // An oblique box: the front face is the cross-section, its length the distance the water goes in one second.
  const px = 2; // per metre across
  const pz = 12; // per metre deep (drawn 6 times deeper than wide)
  const [sx, sy] = [21, -13]; // per metre along the river, drawn at a slant
  const [x0, y0] = [50, 128];
  const outline = (w: number, d: number, v: number) => {
    const [ox, oy] = [v * sx, v * sy];
    return `M${x0},${y0}h${w * px}v${d * pz}h${-w * px}ZM${x0},${y0}l${ox},${oy}h${w * px}l${-ox},${-oy}M${x0 + w * px + ox},${y0 + oy}v${d * pz}l${-ox},${-oy}`;
  };
  const paint = () => {
    const q = discharge(width, depth, speed);
    const [w, d, ox, oy] = [width * px, depth * pz, speed * sx, speed * sy];
    const moved = width !== 40 || depth !== 1 || speed !== 1;
    // One darker step of wash for every metre down, and a line across for every metre along.
    const meters = (step: number, to: number) => Array.from({ length: Math.ceil(to / step) - 1 }, (_, i) => (i + 1) * step);
    redraw(g,
      patch([[x0 + w, y0], [x0 + w + ox, y0 + oy], [x0 + w + ox, y0 + oy + d], [x0 + w, y0 + d]], '#5b9ac5'),
      patch([[x0, y0], [x0 + ox, y0 + oy], [x0 + w + ox, y0 + oy], [x0 + w, y0]], '#b9d7e8'),
      box(x0, y0, w, d, '#4b8fbf'),
      ...meters(1, depth).map((m) => patch([[x0, y0 + m * pz], [x0 + w, y0 + m * pz], [x0 + w + ox, y0 + oy + m * pz], [x0 + w + ox, y0 + oy + d], [x0 + w, y0 + d], [x0, y0 + d]], COL.salt, 0.16)),
      ...meters(1, speed).map((m) => run([[x0 + m * sx, y0 + m * sy], [x0 + w + m * sx, y0 + m * sy], [x0 + w + m * sx, y0 + m * sy + d]], '#ffffff', 1, { opacity: 0.75 })),
      ...meters(10, width).map((m) => rule(x0 + m * px, y0, x0 + m * px, y0 + 4, '#ffffff', 1, { opacity: 0.8 })),
      svg('path', { d: outline(width, depth, speed), fill: 'none', stroke: deep(COL.water), 'stroke-width': 1.3, 'stroke-linejoin': 'round' }),
      ...(moved ? [svg('path', { d: outline(40, 1, 1), fill: 'none', stroke: '#ffffff', 'stroke-width': 3, opacity: 0.6 }), svg('path', { d: outline(40, 1, 1), fill: 'none', stroke: INK.ink, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' })] : []),
      soft(x0, y0 + Math.max(d, 12) + 18, `${width} m wide`),
      soft(x0 - 7, y0 + d / 2 + 4, `${depth} m`, { anchor: 'end' }),
      // Too short for a head below half a meter a second: a plain dash.
      speed < 0.5 ? rule(x0 - 5, y0 - 8, x0 - 5 + ox, y0 - 8 + oy, COL.flow, 2.4) : arrow(x0 - 5, y0 - 8, x0 - 5 + ox, y0 - 8 + oy, COL.flow, 2.4),
      ink(x0 + ox + 2, Math.min(y0 + oy, y0 - 14) - 10, `${speed.toFixed(1)} m in 1 second`, { color: deep(COL.flow) }),
      ink(12, 22, `${width} × ${depth} × ${speed.toFixed(1)} = ${Math.round(q).toLocaleString('en-US')} m³ every second`, { as: 'title' }),
      soft(12, 39, 'The block is all the water that passes in one second.'),
      ...(moved ? key(240, y0 + 90, 'the river at first', INK.ink, { dash: true }) : []),
      soft(12, 232, 'Depth is drawn six times larger than width.'),
    );
    if (!open()) return;
    const pools = 2500 / q;
    f.readout.textContent = `${both(q)}${q >= 290 && width === 40 && depth === 3 ? ', 3 × 2.5 = 7.5 times the first river' : ''}. That would fill an Olympic swimming pool in ${pools >= 10 ? Math.round(pools).toLocaleString('en-US') : pools.toFixed(1)} seconds.`;
    if (q >= 290) t.done();
  };
  const ws = slider('Width', 10, 120, 5, width, (v) => `${v} m`, (v) => { width = v; paint(); }, 'water');
  const ds = slider('Depth', 0.5, 6, 0.5, depth, (v) => `${v} m`, (v) => { depth = v; paint(); }, 'water');
  const ss = slider('Speed', 0.2, 4, 0.1, speed, (v) => `${v.toFixed(1)} m/s`, (v) => { speed = Math.round(v * 10) / 10; paint(); }, 'flow');
  f.controls.append(ws.node, ds.node, ss.node);
  const open = guessFirst(t, f, {
    ask: 'A river 40 m wide and 1 m deep, flowing at 1 m/s, carries 40 m³ a second. In a flood it is 3 m deep and flows at 2.5 m/s. How many times more water passes?',
    options: ['About 3 times', 'About 5 times', 'About 7 or 8 times'],
    answer: 2,
    sliders: [ws, ds, ss],
    reveal: 'done',
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- The gauge and its rating curve (still) ----------------------------------------------------------

/** A made-up rating curve: discharge in cubic feet a second at a stage in feet. */
export const rating = (stage: number) => (stage <= 2 ? 0 : 160 * (stage - 2) ** 1.8);

export const ratingStill = () => {
  const s = LOOK.still(W, 268);
  const { ink, soft, deep } = LOOK;
  const wo = deep(COL.works);
  // Left: the bank, the river and the gauge house with its well.
  const river = 156;
  const bankTop = (x: number) => (x < 76 ? 74 : Math.min(236, 74 + (x - 76) * 2.9));
  s.svg.append(
    ...tintedRiver(98, 172, river, 236),
    ...soil(bankTop, 0, 132, 262, { every: 8 }),
    box(131, 236, 41, 26, '#cfd8c6'),
    rule(131, 236, 172, 236),
    // The house, its well, and the pipe that lets the river in.
    box(20, 32, 40, 42, '#ffffff', { stroke: wo, 'stroke-width': 1.6 }),
    svg('path', { d: 'M14,34L40,15L66,34', fill: 'none', stroke: wo, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }),
    box(31, 74, 18, 146, '#ffffff', { stroke: wo, 'stroke-width': 1.6 }),
    box(32, river, 16, 63, '#8dbbd9'),
    rule(49, 209, 128, 209, wo, 5), rule(49, 209, 128, 209, '#8dbbd9', 2),
    rule(40, river - 6, 40, 48, INK.ink, 1.2),
    box(32.5, river - 6, 15, 7, COL.sun, { stroke: INK.ink, 'stroke-width': 0.8 }),
    run([[27, 50], [31, 44], [35, 52], [39, 42], [44, 53], [48, 45], [53, 49]], COL.data, 1.3),
    rule(24, river, 172, river, INK.ink, 1.3, { 'stroke-dasharray': '4 3' }),
    ink(72, 48, 'recorder'),
    soft(54, 104, 'well'),
    soft(54, 119, 'float'),
    ink(172, river - 7, 'stage', { anchor: 'end' }),
    soft(133, 254, 'pipe', { anchor: 'start' }),
    rule(130, 249, 112, 213, INK.ink, 1),
  );
  // Right: stage against discharge, measured points and the curve through them.
  const a = axes(LOOK, { x: 214, y: 32, w: 160, h: 182, across: { from: 0, to: 12000, marks: [[4000, '4,000'], [8000, '8,000'], [12000, '12,000']], name: 'flow, cubic feet a second' }, up: { from: 2, to: 16, marks: [4, 8, 12, 16], name: 'stage, feet' } });
  const curve: Pt[] = [];
  for (let ft = 2; ft <= 13; ft += 0.25) curve.push([rating(ft), ft]);
  const measured = [[3.2, 0.06], [4.1, -0.05], [5.5, 0.08], [6.8, -0.04], [8.3, 0.05], [9.9, -0.07], [12.6, 0.04]] as const;
  // One foot of rise, low down and near flood stage: the band's width is the flow it adds.
  const foot = (ft: number, words: string) => {
    const [l, r] = [a.X(rating(ft)), a.X(rating(ft + 1))];
    return [box(l, a.Y(ft), r - l, 214 - a.Y(ft), COL.water, { opacity: 0.3 }), svg('path', { d: `M${l},${a.Y(ft)}H${r}V${a.Y(ft + 1)}`, fill: 'none', stroke: deep(COL.water), 'stroke-width': 1.6 }), ink(r + 5, a.Y(ft) + 3, words, { color: deep(COL.water), edge: LOOK.paper[0] })];
  };
  s.svg.append(
    ...a.ground,
    ...foot(4, 'a foot adds 600'), ...foot(9, 'adds 1,400'), soft(392, 18, 'a made-up river', { anchor: 'end' }),
    rule(214, a.Y(12), 374, a.Y(12), COL.bad, 1.4, { 'stroke-dasharray': '7 3' }),
    ink(218, a.Y(12) - 5, 'flood stage', { color: COL.bad }),
    a.curve(curve, COL.model),
    ...measured.map(([ft, e]) => a.dot(rating(ft) * (1 + e), ft, COL.data, 4)),
  );
  return { node: s.node };
};

/** Still water from `x0` to `x1`, a darker step every 26 units down. */
const tintedRiver = (x0: number, x1: number, top: number, base: number): SVGElement[] => [
  box(x0, top, x1 - x0, base - top, COL.water, { opacity: 0.32 }), box(x0, top + 26, x1 - x0, base - top - 26, COL.water, { opacity: 0.2 }), box(x0, top + 52, x1 - x0, base - top - 52, COL.water, { opacity: 0.2 }), rule(x0, top, x1, top, COL.water, 2.4)];

// ---- The hydrograph -----------------------------------------------------------------------------------

/** The model basin: about the Snoqualmie's above Carnation, km², in bands by height (metres, share of the area). */
export const BASIN = { area: 1560, bands: [[150, 0.15], [450, 0.2], [750, 0.2], [1050, 0.2], [1350, 0.15], [1700, 0.1]] as const, base: 60 } as const;

/** Flood stage in the model, m³/s. */
export const FLOOD = 1200;

/** Hours the hydrograph runs. */
export const HOURS = 120;

export interface Storm {
  /** Rain over two days, mm. */
  rain: number;
  /** How wet the soil is before the storm, 0 (dry) to 1 (soaked). */
  soil: number;
  /** Freezing level, m: rain below it, snow above. */
  freezing: number;
  /** Fresh snow lying down to the valley floor. */
  snow: boolean;
  /** Share of the basin paved, 0 to 1. */
  paved: number;
}

/** Each hour's rain, mm: a two-day storm heaviest at hour 36. */
export const rainHours = (total: number) => {
  const w = Array.from({ length: HOURS }, (_, h) => Math.max(0, 1 - Math.abs(h - 36) / 24));
  const sum = w.reduce((s, v) => s + v, 0);
  return w.map((v) => (total * v) / sum);
};

const kernel = (lag: number) => {
  const k = Array.from({ length: HOURS }, (_, t) => (t / lag) ** 2 * Math.exp((-2 * t) / lag));
  const s = k.reduce((a, b) => a + b, 0);
  return k.map((v) => v / s);
};
const SLOW = kernel(14);
const FAST = kernel(4);

/**
 * A model hydrograph, m³/s each hour. In each height band, precipitation
 * falls as rain below the freezing level (with a 300 m band of mixed rain
 * and snow) and is held as snow above it. Warm rain on fresh snow melts some
 * of it, more the further the band lies below the freezing level, up to
 * 60 mm. The soil soaks up its first 15 mm (soaked) to 90 mm (dry) of water;
 * on unpaved ground 85% of the rest runs off and reaches the gauge over about
 * a day, while 95% of everything on pavement reaches it within hours.
 */
export function hydrograph(s: Storm): { q: number[]; peak: number; peakHour: number; rainShare: number; melt: number } {
  const rain = rainHours(s.rain);
  const holds = 90 - 75 * s.soil;
  const nat = new Array<number>(HOURS).fill(0);
  const urb = new Array<number>(HOURS).fill(0);
  let rainShare = 0;
  let melt = 0;
  for (const [z, a] of BASIN.bands) {
    const asRain = z < s.freezing - 150 ? 1 : z > s.freezing + 150 ? 0 : (s.freezing + 150 - z) / 300;
    rainShare += a * asRain;
    const melts = s.snow && asRain > 0 ? Math.min(60, Math.max(0, s.freezing - z) * 0.03) : 0;
    melt += a * melts;
    let cum = 0;
    for (let h = 0; h < HOURS; h++) {
      const w = rain[h] * asRain + (s.rain > 0 ? (melts * rain[h]) / s.rain : 0);
      const excess = Math.max(0, cum + w - holds) - Math.max(0, cum - holds);
      cum += w;
      nat[h] += a * (1 - s.paved) * 0.85 * excess;
      urb[h] += a * s.paved * 0.95 * w;
    }
  }
  const toFlow = (BASIN.area * 1000) / 3600; // mm an hour over the basin, as m³/s
  const q = Array.from({ length: HOURS }, (_, h) => {
    let v = 0;
    for (let j = 0; j <= h; j++) v += nat[j] * SLOW[h - j] + urb[j] * FAST[h - j];
    return BASIN.base + v * toFlow;
  });
  const peak = Math.max(...q);
  return { q, peak, peakHour: q.indexOf(peak), rainShare, melt };
}

const START: Storm = { rain: 150, soil: 0.85, freezing: 1000, snow: true, paved: 0.05 };

/** What the storm falls on: one change at a time from wet, unpaved ground. */
const GROUNDS = [
  { name: 'Dry soil', soil: 0.1, snow: false, paved: 0.05 },
  { name: 'Wet soil', soil: 0.85, snow: false, paved: 0.05 },
  { name: 'Fresh snow', soil: 0.85, snow: true, paved: 0.05 },
  { name: 'Half paved', soil: 0.85, snow: false, paved: 0.5 },
] as const;

/** The hillside: the basin's height, m, where `share` of its area lies lower, straight between the middles of its bands. */
const heightAt = (share: number): number => {
  const mids: [number, number][] = [[0, 20]];
  let sum = 0;
  for (const [z, a] of BASIN.bands) { mids.push([sum + a / 2, z]); sum += a; }
  mids.push([1, 2000]);
  const i = Math.max(1, mids.findIndex(([x]) => x >= share));
  const [p, q] = [mids[i - 1], mids[i]];
  return p[1] + ((q[1] - p[1]) * (share - p[0])) / (q[0] - p[0]);
};

// What it is for: work out how high the river will peak from how much of the
// basin gets rain and what the rain lands on. The hillside is the cause, drawn
// so its width is area; the hydrograph under it is the effect.
export const hydrographFigure = figure(['flood'], (_ctx, t) => {
  const f = LOOK.frame(W, 318, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  const s: Storm = { ...START };
  let ground = 2;
  const first = hydrograph(START);
  const [x0, x1] = [46, 388];
  const HILL = 124;
  const Yz = (z: number) => HILL - z * 0.0385;
  /** The hillside falls from the ridge on the left to the gauge on the right. */
  const slope = (x: number) => Yz(heightAt(1 - (x - x0) / (x1 - x0)));

  const hillside = (rainShare: number): SVGElement[] => {
    const line = Yz(s.freezing);
    // The freezing level cuts the hillside here: snow uphill of it, rain down.
    let cut = x0;
    while (cut < x1 && slope(cut) < line) cut += 1;
    const xs = Array.from({ length: 58 }, (_, i) => x0 + i * 6);
    const edge = (from: number, to: number, up = 0) => [from, ...xs.filter((x) => x > from && x < to), to].map((x) => `${x.toFixed(1)},${(slope(x) - up).toFixed(1)}`).join(' L');
    const rng = makeRng(8);
    const [rain, snow]: string[][] = [[], []];
    for (let i = 0; i < 30 + s.rain * 0.7; i++) {
      const x = x0 + 5 + rng() * (x1 - x0 - 8);
      const y = 26 + rng() * (slope(x) - 30);
      if (slope(x) - y < 5 || (x > x1 - 146 && y > line - 19 && y < line + 1)) continue;
      if (y < line) snow.push(`M${x.toFixed(1)},${y.toFixed(1)}h.01`);
      else rain.push(`M${x.toFixed(1)},${y.toFixed(1)}l-1.6,6`);
    }
    const wet = 3 + s.soil * 8;
    const paved: SVGElement[] = [];
    if (s.paved > 0.2) for (let x = x0 + (x1 - x0) * (1 - s.paved); x < x1 - 5; x += 11) paved.push(svg('rect', { x, y: slope(x + 4) - 7 - ((x * 7) % 5), width: 7, height: 12, fill: COL.works }));
    return [
      svg('path', { d: `M${edge(x0, x1)} L${x1},${HILL + 6} L${x0},${HILL + 6} Z`, fill: '#a9bda9' }),
      // The soil, and how much of its depth already holds water.
      svg('path', { d: `M${edge(x0, x1, -1)} L${edge(x0, x1, -12).split(' L').reverse().join(' L')} Z`, fill: '#d9d8b4' }),
      svg('path', { d: `M${edge(x0, x1, -(12 - wet))} L${edge(x0, x1, -12).split(' L').reverse().join(' L')} Z`, fill: COL.ground, opacity: 0.75 }),
      hachures((x) => slope(x) + 12, x0 + 3, x1 - 30, { every: 7, long: 9 }),
      ...(s.snow ? [svg('path', { d: `M${edge(x0, x1, 2)}`, fill: 'none', stroke: '#fff', 'stroke-width': 5 })] : []),
      // Where the storm itself lies as snow, and where its rain runs off.
      ...(cut > x0 + 1 ? [svg('path', { d: `M${edge(x0, cut, 3)}`, fill: 'none', stroke: '#fff', 'stroke-width': 8 }), svg('path', { d: `M${edge(x0, cut, 7.4)}`, fill: 'none', stroke: COL.cold, 'stroke-width': 0.9 })] : []),
      ...(cut < x1 - 1 ? [svg('path', { d: `M${edge(cut, x1)}`, fill: 'none', stroke: COL.water, 'stroke-width': 2.4 })] : []),
      ...paved,
      svg('path', { d: rain.join(''), fill: 'none', stroke: COL.water, 'stroke-width': 1.2, 'stroke-linecap': 'round', opacity: 0.7 }),
      svg('path', { d: snow.join(''), fill: 'none', stroke: COL.cold, 'stroke-width': 4, 'stroke-linecap': 'round' }),
      svg('path', { d: snow.join(''), fill: 'none', stroke: '#fff', 'stroke-width': 2.5, 'stroke-linecap': 'round' }),
      svg('path', { d: `M${x0},${line}H${x1}`, stroke: COL.cold, 'stroke-width': 1.4, 'stroke-dasharray': '5 3' }),
      ink(x1, line - 5, `freezing level, ${s.freezing.toLocaleString('en-US')} m`, { anchor: 'end', color: '#235f8c', edge: LOOK.paper[0] }),
      ...[0, 1000, 2000].map((z) => soft(x0 - 4, Yz(z) + 4, `${z ? z.toLocaleString('en-US') : '0 m'}`, { anchor: 'end' })),
      ink(12, 18, 'The basin, ridge to gauge', { as: 'title' }),
      // A ruler of area under the hill: how much of the basin gets rain.
      svg('path', { d: `M${x0},${HILL + 10}H${x1}`, stroke: '#fff', 'stroke-width': 6 }),
      svg('path', { d: `M${x1 - rainShare * (x1 - x0)},${HILL + 10}H${x1}`, stroke: COL.water, 'stroke-width': 6 }),
      ink(x1, HILL + 28, `rain on ${Math.round(rainShare * 100)}% of its area`, { anchor: 'end', color: '#205f8d' }),
      ...(rainShare < 0.7 ? [soft(x0, HILL + 28, 'snow on the rest', {})] : []),
    ];
  };

  const X = (h: number) => x0 + ((x1 - x0) * h) / HOURS;
  const [top, base] = [184, 298];
  const Yq = (q: number) => base - (q / 3500) * (base - top - 12);
  /** The peak's name: beside a tall peak, inside a broad one, uphill of a low one. */
  const peakName = (q: number, px: number, py: number) => {
    const text = `peak ${Math.round(q).toLocaleString('en-US')}`;
    if (q > 1400) return [ink(px + 14, Math.max(py + 3, top + 31), text, { edge: LOOK.paper[1] })];
    return q > 650 ? [ink(px, py + 19, text, { anchor: 'middle', edge: '#8fbad0' })] : [ink(px - 7, py - 7, text, { anchor: 'end', edge: LOOK.paper[1] })];
  };
  const paint = () => {
    const r = hydrograph(s);
    const over = r.peak > FLOOD;
    const rain = rainHours(s.rain);
    const same = Math.abs(r.peak - first.peak) < 1 && r.peakHour === first.peakHour;
    const [px, py] = [X(r.peakHour), Yq(r.peak)];
    redraw(g,
      ...hillside(r.rainShare),
      // The storm hangs from the top of the chart, hour by hour.
      svg('path', { d: `M${x0},${top}` + rain.map((mm, h) => `V${(top + mm * 1.6).toFixed(1)}H${X(h + 1).toFixed(1)}`).join('') + `V${top} Z`, fill: COL.rain }),
      svg('path', { d: `M${x0},${top}H${x1}`, stroke: INK.ink, 'stroke-width': 1.2 }),
      ink(x0, top - 6, 'River at the gauge, m³/s', {}),
      soft(X(62), top + 14, `rain, ${s.rain} mm in two days`, { color: '#35617f' }),
      ...[1000, 2000, 3000].flatMap((q) => [svg('path', { d: `M${x0},${Yq(q)}H${x1}`, stroke: INK.ink, 'stroke-width': 0.8, opacity: 0.16 }), soft(x0 - 4, Yq(q) + 4, q.toLocaleString('en-US'), { anchor: 'end' })]),
      tints(r.q.map((q, h) => [X(h), Yq(q)] as const), base, [0, 1, 2, 3, 4, 5, 6].map((k) => Yq(k * 500))),
      ...(same ? [] : [svg('path', { d: 'M' + first.q.map((q, h) => `${X(h).toFixed(1)},${Yq(q).toFixed(1)}`).join(' L'), fill: 'none', stroke: INK.ink, 'stroke-width': 1.3, 'stroke-dasharray': '4 3', opacity: 0.75 }), svg('path', { d: `M${x0 + 4},${top + 40}h16`, stroke: INK.ink, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }), soft(x0 + 24, top + 44, 'first storm', {})]),
      svg('path', { d: `M${x0},${Yq(FLOOD)}H${x1}`, stroke: COL.bad, 'stroke-width': 1.6, 'stroke-dasharray': '7 3' }),
      ink(x1, Yq(FLOOD) - 5, 'flood stage', { anchor: 'end', color: COL.bad, edge: LOOK.paper[1] }),
      svg('path', { d: `M${x0},${base}H${x1}`, stroke: INK.ink, 'stroke-width': 1.2 }),
      ...[0, 1, 2, 3, 4, 5].map((d) => soft(X(d * 24), base + 16, d === 0 ? 'day 0' : `${d}`, { anchor: 'middle' })),
      svg('circle', { cx: px, cy: py, r: 4.4, fill: over ? COL.bad : COL.water, stroke: '#fff', 'stroke-width': 1.4 }),
      ...peakName(r.peak, px, py),
    );
    if (!open()) return;
    const lag = r.peakHour - 36;
    f.readout.textContent = `Peak ${both(r.peak)}, ${lag} hours after the heaviest rain: ${over ? 'over' : 'below'} flood stage. Rain on ${Math.round(r.rainShare * 100)}% of the basin${r.melt >= 1 ? `, plus ${Math.round(r.melt)} mm of snowmelt` : ''}.`;
    if (over && s.rain <= START.rain) t.done();
  };
  const rs = slider('Rain in two days', 50, 300, 10, s.rain, (v) => `${v} mm`, (v) => { s.rain = v; paint(); }, 'rain');
  const fs = slider('Freezing level', 500, 2500, 100, s.freezing, (v) => `${v.toLocaleString('en-US')} m`, (v) => { s.freezing = v; paint(); }, 'cold');
  const gs = pills('Falls on', { options: GROUNDS.map((x) => x.name), value: ground, onInput: (i) => { ground = i; const { soil, snow, paved } = GROUNDS[i]; Object.assign(s, { soil, snow, paved }); paint(); }, color: 'ground' });
  f.controls.append(rs.node, fs.node, gs.node);
  const open = guessFirst(t, f, {
    ask: 'Snow lies down to the valleys, and 150 mm of rain is coming with the freezing level at 1,000 m: below flood stage. Now the storm turns warm, the freezing level rising to 2,000 m. Does the river flood?',
    options: ['Yes, well over flood stage', 'It just reaches flood stage', 'No: the snow soaks up the rain'],
    answer: 0,
    sliders: [rs, fs, gs],
    hidden: [rs.node, fs.node, gs.node],
    reveal: 'done',
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- A century of dice --------------------------------------------------------------------------------

/** The chance of at least one flood in `years` years when each year has a chance `p`. */
export const atLeastOne = (p: number, years: number) => 1 - (1 - p) ** years;

/** The chance of two or more floods in `years` years. */
export const twoOrMore = (p: number, years: number) => 1 - (1 - p) ** years - years * p * (1 - p) ** (years - 1);

/** A century of years, true where a 1-in-100 flood came. */
export const century = (seed: number) => {
  const rng = makeRng(seed);
  return Array.from({ length: 100 }, () => rng() < 0.01);
};

/** How often each of a century's three 30-year mortgages (years 1 to 30, 31 to 60, 61 to 90) sees a flood. */
export const mortgages = (years: readonly boolean[]) => [0, 30, 60].map((a) => years.slice(a, a + 30).some(Boolean));

export const diceFigure = figure(['roll'], (ctx, t) => {
  const f = LOOK.frame(W, 292, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let seed = 7;
  let years = century(seed);
  let year = 0;
  const tally = { centuries: 0, floods: 0, mortgages: 0, flooded: 0 };
  let counted = false;
  const count = (ys: readonly boolean[]) => {
    tally.centuries += 1;
    tally.floods += ys.filter(Boolean).length;
    const m = mortgages(ys);
    tally.mortgages += m.length;
    tally.flooded += m.filter(Boolean).length;
  };
  const paint = () => {
    if (year >= 100 && !counted) {
      count(years);
      counted = true;
    }
    // Thirty years to a row, so each of the first three rows is one mortgage.
    const cell = 12.4;
    const gx = 14;
    const parts: SVGElement[] = [];
    const hit = mortgages(years);
    for (let r = 0; r < 4; r++) {
      const y = 50 + r * 38;
      const seen = year >= (r + 1) * 30;
      const from = r * 30 + 1;
      parts.push((r < 3 && seen ? ink : soft)(gx, y - 5, r < 3 ? `Years ${from} to ${from + 29}, a mortgage${seen ? (hit[r] ? ': flooded' : ': dry') : ''}` : 'Years 91 to 100', { ...(r < 3 && seen && hit[r] ? { color: deep(COL.water) } : {}) }));
    }
    years.forEach((flood, i) => {
      const [x, y] = [gx + (i % 30) * cell, 50 + Math.floor(i / 30) * 38];
      const seen = i < year;
      parts.push(box(x, y, cell - 2, 17, seen ? (flood ? COL.water : '#c5d0c3') : '#ffffff', { rx: 2, stroke: seen && flood ? deep(COL.salt) : INK.ink, 'stroke-width': seen && flood ? 1.2 : 0.7, 'stroke-opacity': seen && flood ? 1 : 0.35 }));
      if (seen && flood) parts.push(svg('path', { d: `M${x - 1},${y + 6}q${cell / 4},-4 ${cell / 2},0t${cell / 2},0M${x - 1},${y + 12}q${cell / 4},-4 ${cell / 2},0t${cell / 2},0`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.3 }));
    });
    parts.push(ink(gx, 22, `Year ${Math.min(year, 100)} of a century`, { as: 'title' }), ...key(262, 22, 'a 100-year flood', COL.water, { stroke: deep(COL.salt) }));
    // Every mortgage rolled so far, on one bar.
    const pct = tally.mortgages ? (tally.flooded / tally.mortgages) * 100 : 0;
    const [bx, bw, by] = [gx, 372, 236];
    parts.push(
      ink(gx, 224, tally.mortgages ? `${tally.flooded.toLocaleString('en-US')} of ${tally.mortgages.toLocaleString('en-US')} mortgages flooded: ${Math.round(pct)}%` : 'No century finished yet'),
      box(bx, by, bw, 14, '#ffffff', { stroke: INK.ink, 'stroke-width': 0.8 }),
      box(bx, by, (bw * pct) / 100, 14, COL.water),
      ...(open() ? [rule(bx + bw * atLeastOne(0.01, 30), by - 4, bx + bw * atLeastOne(0.01, 30), by + 18, INK.ink, 1.6, { 'stroke-dasharray': '3 2' }), soft(bx + bw * atLeastOne(0.01, 30) + 6, by + 29, `the sums say ${Math.round(atLeastOne(0.01, 30) * 100)}%`)] : []),
      soft(gx, 284, `${tally.centuries.toLocaleString('en-US')} ${tally.centuries === 1 ? 'century' : 'centuries'} rolled, ${tally.floods.toLocaleString('en-US')} ${tally.floods === 1 ? 'flood' : 'floods'}${tally.centuries > 1 ? `: ${(tally.floods / tally.centuries).toFixed(2)} a century` : ''}`),
    );
    redraw(g, ...parts);
    if (!open()) return;
    const n = years.slice(0, year).filter(Boolean).length;
    f.readout.textContent = year < 100
      ? `${n === 0 ? 'No flood yet' : n === 1 ? 'One flood so far' : `${n} floods so far`} this century. Every year is a fresh roll: a flood last year makes one this year no more and no less likely.`
      : `This century had ${n === 0 ? 'no 100-year flood at all' : n === 1 ? 'one 100-year flood' : `${['two', 'three', 'four', 'five'][n - 2] ?? n} 100-year floods`}. Over many centuries they average one each, but any one century can have none, or several.`;
    if (tally.centuries >= 3) t.done();
  };
  const ys = slider('Year', 0, 100, 1, year, (v) => `${v}`, (v) => { year = v; paint(); }, 'water');
  const play = player(ys, ctx, { seconds: 8 });
  const again = button('New century', () => {
    seed += 1;
    years = century(seed);
    counted = false;
    ys.set(0);
    play.play();
  });
  const many = button('Roll 1,000 centuries', () => {
    for (let k = 0; k < 1000; k++) count(century(1000 + seed * 1000 + k));
    seed += 1;
    paint();
  });
  f.controls.append(play.node, ys.node, again, many);
  const open = guessFirst(t, f, {
    ask: 'A house sits on the edge of the 100-year floodplain. What is the chance of at least one 100-year flood during its owners’ 30-year mortgage?',
    options: ['About 3 in 100', 'About 1 in 4', 'About 1 in 2'],
    answer: 1,
    sliders: [ys],
    buttons: [again, many],
    reveal: 'done',
    after: () => paint(),
  });
  paint();
  return f.node;
});

export const figures: Record<string, FigureFactory> = {
  'floods-discharge': dischargeFigure,
  'floods-rating': ratingStill,
  'floods-hydrograph': hydrographFigure,
  'floods-dice': diceFigure,
};
