// Lesson 1, Which sea does a raindrop reach?: where rain goes once it lands
// on a forested hillside (a still), and a year of water in Seattle's Cedar
// River watershed, with a warm winter like 2015's that turns the snow to rain.

import { svg } from 'didactics/dom';
import { arrow, redraw } from 'didactics/draw';
import { Replay, Table, noise } from 'sandtable/table';
import { sandLapse, type SandLapse } from './sand';
import { big, COL, type FigureFactory, figure, guessFirst, player, slider, toggles } from './kit';
import { INK, LOOK, tints, type Pt } from './look';
import { box, conifer, contours, DASH, panel, patch, rule, run, soil } from './pieces';

const W = 400;

// ---- Where rain goes (still) ----------------------------------------------------------------------

export const pathsStill = () => {
  const H = 296;
  const s = LOOK.still(W, H);
  const { ink, soft, deep } = LOOK;
  const ground = (x: number) => (x < 342 ? 84 + x * 0.28 : x < 356 ? 179.8 + (x - 342) * 1.5 : x < 382 ? 200.5 : Math.max(180, 200.5 - (x - 382) * 1.5));
  const table = (x: number) => (x < 345 ? 176 + x * 0.05 : 193);
  const under = (x0: number, x1: number, top: (x: number) => number, base: number): Pt[] => {
    const pts: Pt[] = [];
    for (let x = x0; x <= x1; x += 4) pts.push([x, top(x)]);
    return [...pts, [x1, base], [x0, base]];
  };
  const gr = deep(COL.ground);
  const wa = deep(COL.water);
  const rain = Array.from({ length: 22 }, (_, k) => { const [x, y] = [18 + k * 18, 8 + ((k * 7) % 5) * 5]; return `M${x},${y}l-4,14`; }).join('');
  // Back to the air: three dashed threads going up.
  const up = (x: number, y: number) => svg('g', {},
    svg('path', { d: `M${x},${y}q-6,-8 0,-16q6,-8 0,-16`, fill: 'none', stroke: INK.soft, 'stroke-width': 1.6, 'stroke-dasharray': '3 3' }),
    svg('path', { d: `M${x - 4},${y - 31}l4,-6l4,6`, fill: 'none', stroke: INK.soft, 'stroke-width': 1.6 }));
  s.svg.append(
    svg('path', { d: rain, stroke: COL.rain, 'stroke-width': 1.5, 'stroke-linecap': 'round' }),
    ...soil(ground, 0, W, H),
    // Damp ground above the water table, full ground below it, a step darker again further down.
    patch(under(0, W, (x) => Math.max(ground(x), table(x)), H), COL.ground, 0.32),
    patch(under(0, W, () => 226, H), COL.ground, 0.16),
    rule(0, table(0), 345, table(345), gr, 1.4, DASH),
    patch([[349, 190], [356, 200], [382, 200], [389, 190]], COL.water, 0.9),
    rule(349, 190, 389, 190, deep(COL.salt), 1.4),
    ...[[26, 46], [92, 58], [122, 44]].map(([x, h]) => conifer(x, ground(x) + 1, h, COL.leaf)),
    svg('path', { d: `M92,${ground(92)}l-13,20M92,${ground(92)}l11,22M92,${ground(92)}v24`, fill: 'none', stroke: INK.ink, 'stroke-width': 1.2, opacity: 0.6 }),
    up(58, 84), up(150, 100), up(184, 116),
    ink(200, 50, 'back to the air'),
    soft(200, 65, 'from wet leaves, soil and trees'),
    arrow(262, ground(262) - 6, 324, ground(324) - 6, wa, 1.4),
    ink(262, 118, 'over the top', { color: wa }),
    soft(262, 133, 'only when the soil', {}),
    soft(262, 148, 'is full', {}),
    // Three ways underground, the soil's the widest.
    arrow(162, ground(162) + 3, 162, ground(162) + 23, gr, 2.4),
    ink(154, ground(162) + 17, 'soaks in', { color: gr, anchor: 'end' }),
    arrow(170, ground(170) + 23, 343, ground(343) + 8, gr, 4),
    ink(84, 174, 'through the soil', { color: gr }),
    arrow(30, 238, 346, 214, gr, 2.4),
    ink(30, 262, 'groundwater', { color: gr }),
    soft(30, 277, 'weeks to years on the way (lesson 3)', {}),
    ink(6, table(0) - 7, 'water table', { color: gr }),
    ink(369, 222, 'stream', { anchor: 'middle', color: wa }),
  );
  return { node: s.node };
};

// ---- A year of water on the Cedar --------------------------------------------------------------------

/** The Cedar River municipal watershed: its area in km², and roughly how much rain and snow falls on it in a year, in mm. */
export const CEDAR = { area: 370, precip: 2400 } as const;

/** Seattle's supply in km³ a year (about 120 million US gallons a day), and the Cedar's share of it. */
export const SEATTLE = { use: 0.17, cedarShare: 2 / 3 } as const;

/** Rain and snow on the watershed in a year, in km³. */
export const fallsOnCedar = () => (CEDAR.area * 1e6 * (CEDAR.precip / 1000)) / 1e9;

/** The share of what falls on the Cedar watershed that Seattle drinks. */
export const seattleShare = () => (SEATTLE.use * SEATTLE.cedarShare) / fallsOnCedar();

const MONTHS = ['October', 'November', 'December', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September'];
/** Each month's share of the year's rain and snow (sums to 1). */
const PRECIP = [0.075, 0.15, 0.15, 0.14, 0.11, 0.105, 0.075, 0.055, 0.045, 0.02, 0.025, 0.05];
/** Mean air temperature at 600 m, °C, October to September. */
const TEMP = [8, 4, 2, 1.5, 2.5, 3.5, 5.5, 9, 12, 15.5, 15.5, 12.5];
/** How much warmer a winter like 2015's was, °C. */
const WARMER = [1, 2.5, 3, 3, 3, 2.5, 1.5, 0, 0, 0, 0, 0];
/** What leaves and soil could send back to the air each month if never short of water, mm. */
const PET = [30, 12, 6, 6, 12, 25, 45, 70, 85, 100, 85, 50];
/** The watershed in bands by height: metres, share of the area. */
const BANDS = [[300, 0.15], [600, 0.25], [900, 0.27], [1200, 0.21], [1500, 0.12]] as const;

const monthOf = (w: number) => Math.min(11, Math.floor((w * 12) / 52));
const weeksIn = (m: number) => Array.from({ length: 52 }, (_, w) => monthOf(w)).filter((x) => x === m).length;

export interface Week {
  /** 0 is October. */
  month: number;
  /** Fell this week as rain and as snow, mm over the watershed. */
  rain: number;
  snowfall: number;
  /** Lying as snow at the week's end, mm of water. */
  snow: number;
  /** Back to the air, and out down the river, this week, mm. */
  air: number;
  river: number;
  /** Held in the soil and ground, mm. */
  ground: number;
}

/**
 * A model of a water year on the Cedar, week by week from 1 October: rain or
 * snow by the temperature in each height band (6 °C colder a kilometre up),
 * snow melting at 3.5 mm a day for each degree above freezing, rain and melt
 * going partly straight to the river and partly into the ground, which
 * drains a tenth of what it holds each week and gives water back to the air
 * as leaves and soil demand it. Calibrated to about 2.4 m of rain and snow a
 * year, about a fifth of it back to the air.
 */
export function waterYear(warm: boolean): Week[] {
  const snow = BANDS.map(() => 0);
  let ground = 70;
  const out: Week[] = [];
  for (let w = 0; w < 52; w++) {
    const m = monthOf(w);
    const p = (CEDAR.precip * PRECIP[m]) / weeksIn(m);
    let rain = 0;
    let snowfall = 0;
    let melt = 0;
    BANDS.forEach(([z, a], i) => {
      const T = TEMP[m] - (z - 600) * 0.006 + (warm ? WARMER[m] : 0);
      const asSnow = T <= -0.5 ? 1 : T >= 2.5 ? 0 : (2.5 - T) / 3;
      snow[i] += p * asSnow;
      snowfall += p * asSnow * a;
      rain += p * (1 - asSnow) * a;
      const mm = T > 0 ? Math.min(snow[i], T * 3.5 * 7) : 0;
      snow[i] -= mm;
      melt += mm * a;
    });
    const wet = rain + melt;
    const quick = 0.45 * wet;
    ground += wet - quick;
    const air = Math.min(ground, (PET[m] / weeksIn(m)) * Math.min(1, ground / 150));
    ground -= air;
    const slow = 0.1 * ground;
    ground -= slow;
    out.push({ month: m, rain, snowfall, snow: snow.reduce((s, v, i) => s + v * BANDS[i][1], 0), air, river: quick + slow, ground });
  }
  return out;
}

/** Millimetres a week over the watershed, as cubic metres a second. */
export const flowOf = (mmPerWeek: number) => (mmPerWeek * CEDAR.area * 1000) / (7 * 86400);

/** The river's mean flow through a month (0 is October), m³/s. */
export function monthFlow(year: readonly Week[], month: number): number {
  const ws = year.filter((w) => w.month === month);
  return flowOf(ws.reduce((s, w) => s + w.river, 0) / ws.length);
}

const season = (m: number, warm: boolean) => {
  if (m <= 1) return 'The autumn rains return, soaking the dry ground first. Snow starts to build on the high ridges.';
  if (m <= 5) return warm
    ? 'Warm storms bring rain even to the ridges, and it runs to the river: high winter flow, thin snow.'
    : 'On the upper slopes most of what falls stays as snow. The river carries the rain from the lower slopes.';
  if (m <= 8) return warm
    ? 'There is little snow left to melt, and the river is already dropping as the rains ease.'
    : 'The snow melts, and the river runs high long after the rains have eased.';
  return warm
    ? 'A low river: the water that would have melted out in June went down the river in January.'
    : 'Rain has nearly stopped. The river runs on the last of the melt and on water seeping from the ground.';
};

export const yearFigure = figure(['warm'], (ctx, t) => {
  const f = LOOK.frame(W, 304, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  const years = { normal: waterYear(false), warm: waterYear(true) };
  let week = 0;
  let warm = false;
  const x0 = 38;
  const x1 = 280;
  const X = (w: number) => x0 + ((x1 - x0) * w) / 52;
  const P1 = { top: 28, h: 46, max: 90, grid: 80, title: 'Falling, mm a week' };
  const P2 = { top: 102, h: 58, max: 700, grid: 600, title: 'Lying as snow, mm of water' };
  const P3 = { top: 188, h: 62, max: 55, grid: 40, title: 'The river, m³ a second' };
  const in_ = (p: typeof P1) => (v: number) => p.top + p.h - (Math.min(v, p.max) / p.max) * p.h;
  const [y1, y2, y3] = [in_(P1), in_(P2), in_(P3)];
  const paint = () => {
    const yr = warm ? years.warm : years.normal;
    const other = warm ? years.normal : years.warm;
    const shown = yr.slice(0, Math.max(1, week));
    const floor = P3.top + P3.h;
    const last = shown[shown.length - 1];
    const parts: SVGElement[] = [];
    for (const p of [P1, P2, P3]) {
      const y = in_(p)(p.grid);
      parts.push(panel(x0, p.top, x1 - x0, p.h), rule(x0, y, x1, y, INK.ink, 0.8, { opacity: 0.2 }), soft(x0 - 5, y + 4, `${p.grid}`, { anchor: 'end' }), ink(x0, p.top - 6, p.title));
    }
    // Rain and snow falling, as bars: snow stands on top of the rain, white with a blue edge.
    const bw = (x1 - x0) / 52 - 0.8;
    shown.forEach((w, i) => parts.push(
      box(X(i) + 0.4, y1(w.rain), bw, P1.top + P1.h - y1(w.rain), COL.rain),
      box(X(i) + 0.4, y1(w.rain + w.snowfall), bw, y1(w.rain) - y1(w.rain + w.snowfall), '#ffffff', { stroke: COL.cold, 'stroke-width': 0.7 }),
    ));
    // The other year, dashed, once the reader has made a guess.
    if (open()) parts.push(
      run(other.map((w, i) => [X(i + 0.5), y2(w.snow)] as const), INK.soft, 1.3, { 'stroke-dasharray': '4 3' }),
      run(other.map((w, i) => [X(i + 0.5), y3(flowOf(w.river))] as const), INK.soft, 1.3, { 'stroke-dasharray': '4 3' }),
    );
    const at = (y: (v: number) => number, v: (w: Week) => number) => shown.map((w, i) => [X(i + 0.5), y(v(w))] as const);
    parts.push(
      patch([[X(0.5), y2(0)], ...at(y2, (w) => w.snow), [X(shown.length - 0.5), y2(0)]], '#ffffff'),
      patch([[X(0.5), y2(0)], ...at(y2, (w) => w.snow), [X(shown.length - 0.5), y2(0)]], COL.snow, 0.45),
      run(at(y2, (w) => w.snow), COL.cold, 2.2),
      tints(at(y3, (w) => flowOf(w.river)), floor, [y3(10), y3(20), y3(30), y3(40)]),
    );
    for (const p of [P1, P2, P3]) parts.push(rule(x0, p.top + p.h, x1, p.top + p.h));
    // June, the month the question asks about, is marked along the bottom.
    parts.push(box(X((8 * 52) / 12), floor + 2, (x1 - x0) / 12, 17, COL.sun, { opacity: 0.4, rx: 3 }));
    MONTHS.forEach((m, i) => parts.push(soft(X((i * 52) / 12 + 2.2), floor + 15, m[0], { anchor: 'middle', ...(i === 8 ? { color: INK.ink } : {}) })));
    parts.push(rule(X(week), P1.top, X(week), floor, INK.ink, 1, { opacity: 0.55 }));
    parts.push(run([[x0, 286], [x0 + 18, 286]], COL.water), soft(x0 + 23, 290, warm ? 'warm winter, like 2015' : 'an ordinary year'));
    if (open()) parts.push(rule(218, 286, 236, 286, INK.soft, 1.3, { 'stroke-dasharray': '4 3' }), soft(241, 290, warm ? 'an ordinary year' : 'warm winter, like 2015'));
    // Where the water that has fallen since 1 October is now.
    const fell = shown.reduce((s, w) => s + w.rain + w.snowfall, 0);
    const gone = { air: shown.reduce((s, w) => s + w.air, 0), river: shown.reduce((s, w) => s + w.river, 0) };
    const held = { snow: last.snow, ground: Math.max(0, last.ground - 70) };
    const bx = 300;
    const scale = 190 / 2500;
    let y = floor;
    parts.push(ink(bx, 22, 'Since October'), soft(bx, 37, `${big(fell)} mm fell,`), soft(bx, 51, 'now in the'), rule(bx - 4, floor, bx + 24, floor));
    for (const [v, col, name] of [[gone.river, COL.water, 'river'], [gone.air, COL.soft, 'air'], [held.ground, COL.ground, 'ground'], [held.snow, '#ffffff', 'snow']] as const) {
      const h = v * scale;
      y -= h;
      if (h < 0.5) continue;
      parts.push(box(bx, y, 18, h, col, name === 'snow' ? { stroke: COL.cold, 'stroke-width': 1 } : {}));
      if (h > 10) parts.push(ink(bx + 24, y + h / 2 + 4, `${Math.round(v)} ${name}`, { color: name === 'snow' ? INK.ink : deep(col) }));
    }
    redraw(g, ...parts);
    if (!open()) return;
    const m = last.month;
    f.readout.textContent = week >= 52
      ? `The year: ${Math.round((gone.river / fell) * 100)}% went down the river and ${Math.round((gone.air / fell) * 100)}% back to the air. June's river: ${Math.round(monthFlow(yr, 8))} m³/s, against ${Math.round(monthFlow(other, 8))} in ${warm ? 'an ordinary year' : 'a warm one'}.`
      : `${MONTHS[m]}. ${season(m, warm)}`;
    if (warm && week >= 40) t.done();
  };
  const ws = slider('Week', 0, 52, 1, week, (v) => (v >= 52 ? 'end' : MONTHS[Math.min(11, Math.floor((Math.max(0, v - 0.5) * 12) / 52))].slice(0, 3)), (v) => { week = v; paint(); }, 'water');
  const play = player(ws, ctx, { seconds: 14 });
  const sw = toggles(['Warm winter, like 2015'], [false], (on) => { warm = on[0]; paint(); });
  f.controls.append(play.node, ws.node, sw.node);
  const open = guessFirst(t, f, {
    ask: 'A winter as wet as usual but a few degrees warmer, like 2015. What happens to the river in June?',
    options: ['More water than usual', 'About the same', 'Less water than usual'],
    answer: 2,
    sliders: [ws],
    buttons: sw.buttons,
    reveal: 'done',
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- A shower on the divide (the sand table) -------------------------------------------------------

/** A range of mountains on the sand table: Puget Sound off the left edge, the dry side running off the right toward the Columbia, and a pass in the middle. */
export const RANGE = { nx: 96, ny: 60, end: 70, rain: 8 } as const;
const rangeNoise = noise(11, 9, 3);
/** Where the crest runs, row by row. */
export const crestAt = (j: number) => 52 + 5 * Math.sin(j / 7) + 2 * Math.sin(j / 3.1);
/** The pass: the crest dips here. */
export const PASS_ROW = 31;
export function rangeBed(i: number, j: number): number {
  const c = crestAt(j);
  const top = 3.4 - 1.4 * Math.exp(-(((j - PASS_ROW) / 6) ** 2));
  // West of the crest the land falls to the sea (the first few columns are under it); east of it, to the high dry country.
  const west = i < c;
  const w = west ? (c - i) / (c - 7) : (i - c) / (RANGE.nx - 1 - c);
  if (west && i < 7) return -0.4 - (7 - i) * 0.1;
  const low = west ? 0.1 : 0.6;
  // Spurs and valleys running down from the crest, wandering a little.
  const valleys = 0.35 * Math.sin(j / 2.4 + 2.5 * rangeNoise(i * 0.5, j)) * Math.min(1, w * 3) * Math.min(1, (1 - w) * 4);
  return low + (top - low) * Math.max(0, 1 - w) ** 1.15 + valleys;
}

export function rangeTable(drop: [number, number] | null): Table {
  const t = new Table({
    nx: RANGE.nx, ny: RANGE.ny, bed: rangeBed,
    sea: (i) => i < 7,
    rises: () => 0,
    edges: { right: 'open' },
    params: { pickUp: 0, slump: 0, drag: 0.15, sea: 0 },
  });
  if (drop) t.sources.push({ k: t.k(drop[0], drop[1]), flow: 1, dye: 1 });
  return t;
}

/** The shower lasts `RANGE.rain` time units. */
export const rangeSchedule = (tb: Table, time: number) => {
  if (time >= RANGE.rain && tb.sources.length) tb.sources = [];
};

/** How much of a shower at (i, j) reaches Puget Sound and how much runs off east, after `to`. */
export function showerGoes(i: number, j: number, to: number = RANGE.end): { west: number; east: number } {
  const r = new Replay(() => rangeTable([i, j]), { every: 1000, schedule: rangeSchedule });
  const t = r.to(to);
  return { west: t.totals.dye / RANGE.rain, east: t.totals.outDye / RANGE.rain };
}

/** The range's contour lines, traced once. */
let LINES = '';

export const rangeFigure = figure(['both'], (ctx, t) => {
  let drop: [number, number] = [30, 18];
  let west = false;
  let east = false;
  const marks = svg('g');
  let lapse: SandLapse;
  const paint = (tb: Table) => {
    const w = tb.totals.dye / RANGE.rain;
    const e = tb.totals.outDye / RANGE.rain;
    if (w > 0.3) west = true;
    if (e > 0.3) east = true;
    const v = lapse.view;
    const [dx, dy] = v.xy(drop[0], drop[1]);
    const [px, py] = v.xy(Math.round(crestAt(PASS_ROW)), PASS_ROW);
    const crest = Array.from({ length: RANGE.ny }, (_, j) => v.xy(crestAt(j), j) as Pt);
    const { ink } = LOOK;
    const edge = { edge: 'rgba(246, 250, 245, 0.85)' };
    redraw(marks,
      // Contour lines, so high ground can be told from low: the shore, then every step up.
      svg('path', { d: LINES ||= contours(RANGE.nx, RANGE.ny, rangeBed, [0.8, 1.4, 2, 2.6, 3.2], v.xy), fill: 'none', stroke: INK.ink, 'stroke-width': 0.8, opacity: 0.32 }),
      ...(west && east ? [run(crest, LOOK.paper[0], 4.5, { opacity: 0.8 }), run(crest, INK.ink, 2, { 'stroke-dasharray': '7 4' }), ink(crest[7][0] + 9, crest[7][1], 'the divide', edge)] : []),
      ink(6, v.h / 2 - 8, 'Puget', { color: '#ffffff', edge: COL.salt }),
      ink(6, v.h / 2 + 7, 'Sound', { color: '#ffffff', edge: COL.salt }),
      ink(v.w - 6, v.h / 2 - 8, 'to the', { anchor: 'end', ...edge }),
      ink(v.w - 6, v.h / 2 + 7, 'Columbia', { anchor: 'end', ...edge }),
      ink(px + 4, py + 24, 'the pass', { anchor: 'middle', ...edge }),
      svg('circle', { cx: dx, cy: dy, r: 8, fill: 'none', stroke: '#ffffff', 'stroke-width': 4.5 }),
      svg('circle', { cx: dx, cy: dy, r: 8, fill: 'none', stroke: COL.flow, 'stroke-width': 2.4 }),
    );
    const now = lapse.now();
    lapse.readout.textContent = now < 1
      ? 'Tap anywhere on the mountains to let a shower fall there (the ring), then press Play. The shower\'s water is dyed so you can follow it.'
      : w + e < 0.15
        ? 'The shower\'s water runs off downhill, gathering in the valleys.'
        : w > 4 * e
          ? `${Math.round(w * 100)}% of the shower has reached Puget Sound so far: it fell west of the divide.`
          : e > 4 * w
            ? `${Math.round(e * 100)}% of the shower has run off east so far, toward the Columbia: it fell east of the divide.`
            : `This shower fell almost on the divide: ${Math.round(w * 100)}% has gone west and ${Math.round(e * 100)}% east.`;
    if (west && east && t.goal === 'both') t.done();
  };
  lapse = sandLapse(ctx, {
    make: () => rangeTable(drop),
    schedule: rangeSchedule,
    end: RANGE.end,
    lines: 3,
    label: 'Hours',
    show: (v) => `${Math.round(v * 0.6)}`,
    paint: (tb) => paint(tb),
    heights: [0, 3.6],
    seconds: 10,
  });
  lapse.view.overlay.append(marks);
  lapse.view.canvas.addEventListener('pointerdown', (ev) => {
    const at = lapse.view.cellAt(ev.clientX, ev.clientY);
    if (!at) return;
    drop = at;
    lapse.time.set(0);
    lapse.restart();
    lapse.play.play();
  });
  lapse.draw();
  return lapse.node;
});

export const figures: Record<string, FigureFactory> = {
  'watershed-paths': pathsStill,
  'watershed-year': yearFigure,
  'watershed-table': rangeFigure,
};
