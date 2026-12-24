// Lesson 11, The planet breathes: Keeling's record at three stations, and the
// yearly wave read as a stock driven by two flows (release and uptake).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { chart, deep, key, rule, spot } from './chart';
import { COL, figure, guessFirst, pick, player, slider } from './kit';
import { LOOK } from './look';

const W = 400;

/** Mauna Loa's yearly mean CO₂ in ppm (NOAA Global Monitoring Laboratory), a point every five years or so. */
export const MAUNA_LOA: readonly (readonly [number, number])[] = [
  [1959, 315.98], [1960, 316.91], [1965, 320.04], [1970, 325.68], [1975, 331.11], [1980, 338.76], [1985, 346.35],
  [1990, 354.45], [1995, 360.97], [2000, 369.71], [2005, 379.98], [2010, 390.1], [2015, 401.01], [2020, 414.21], [2024, 424.61],
];

/** The yearly mean between the points above, by straight lines. */
export function trend(year: number): number {
  const d = MAUNA_LOA;
  if (year <= d[0][0]) return d[0][1] - (d[0][0] - year) * 0.8;
  for (let i = 1; i < d.length; i++) {
    if (year <= d[i][0]) {
      const [x0, y0] = d[i - 1];
      const [x1, y1] = d[i];
      return y0 + ((year - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  const [xa, ya] = d[d.length - 2];
  const [xb, yb] = d[d.length - 1];
  return yb + ((year - xb) * (yb - ya)) / (xb - xa);
}

export interface Season {
  /** How strong the northern summer's uptake is, 1 = today's. */
  growth: number;
  /** Months the growing season comes earlier (negative) or later. */
  shift: number;
}

const releaseAt = (m: number) => 1 + 0.35 * Math.cos((2 * Math.PI * (m - 7)) / 12);
const uptakeShape = (m: number, s: Season) => {
  // The uptake is a hump centred in midsummer; wrap so a shifted hump stays in the year.
  const c = 6.8 + s.shift;
  let d = m - c;
  if (d > 6) d -= 12;
  if (d < -6) d += 12;
  return Math.exp(-((d / 2) ** 2));
};

const STEPS = 480;

/**
 * The northern land's two flows by month (m from 0, the start of January, to
 * 12), in units where release averages 1, and the CO₂ they leave in the air.
 * Uptake is scaled so a year's uptake equals a year's release at growth 1; a
 * stronger summer takes more out and puts more back (more growth, more rot).
 * `co2` is in ppm at Mauna Loa, centred on the year's mean.
 */
export function season(s: Season): { m: number[]; release: number[]; uptake: number[]; co2: number[] } {
  const r = rawSeason(s);
  // Today's swing at Mauna Loa is about 6.5 ppm from May to late September.
  const base = 6.5 / RAW_SWING;
  return { ...r, co2: r.co2.map((v) => v * base) };
}

function rawSeason(s: Season): { m: number[]; release: number[]; uptake: number[]; co2: number[] } {
  const m = Array.from({ length: STEPS + 1 }, (_, i) => (12 * i) / STEPS);
  let rel = 0;
  let up = 0;
  for (const x of m.slice(0, STEPS)) {
    rel += releaseAt(x);
    up += uptakeShape(x, s);
  }
  const k = rel / up;
  const release = m.map((x) => releaseAt(x) * (0.4 + 0.6 * s.growth));
  const uptake = m.map((x) => k * uptakeShape(x, s) * (0.4 + 0.6 * s.growth));
  let y = 0;
  const raw = m.map((_, i) => {
    const v = y;
    y += (release[i] - uptake[i]) * (12 / STEPS);
    return v;
  });
  const mean = raw.slice(0, STEPS).reduce((a, b) => a + b, 0) / STEPS;
  return { m, release, uptake, co2: raw.map((v) => v - mean) };
}

const RAW_SWING = (() => {
  const c = rawSeason({ growth: 1, shift: 0 }).co2;
  return Math.max(...c) - Math.min(...c);
})();

/** The month (0 to 12) the CO₂ is highest and lowest, and the swing between them. */
export function extremes(s: Season): { high: number; low: number; swing: number } {
  const r = season(s);
  const c = r.co2.slice(0, STEPS);
  const hi = c.indexOf(Math.max(...c));
  const lo = c.indexOf(Math.min(...c));
  return { high: r.m[hi], low: r.m[lo], swing: c[hi] - c[lo] };
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
export const monthName = (m: number) => MONTHS[Math.floor(((m % 12) + 12) % 12)];
const early = (m: number) => {
  const d = m - Math.floor(m);
  return d < 0.34 ? 'early' : d < 0.67 ? 'mid' : 'late';
};

export interface Station {
  name: string;
  /** First year of the record. */
  from: number;
  /** Yearly mean against Mauna Loa's, ppm. */
  offset: number;
  /** Size of the yearly wave against Mauna Loa's. */
  swing: number;
  /** Months the wave runs ahead of Mauna Loa's (negative: earlier). */
  lag: number;
  where: string;
}

/** Three of the stations, simplified: the swing and timing of each wave, after NOAA's records. */
export const STATIONS: readonly Station[] = [
  { name: 'Mauna Loa', from: 1958, offset: 0, swing: 1, lag: 0, where: 'Hawaii, 3,400 m up, 19° north' },
  { name: 'Barrow', from: 1973, offset: 1.5, swing: 2.5, lag: -1, where: 'Utqiaġvik, Alaska, 71° north' },
  { name: 'South Pole', from: 1957, offset: -2.5, swing: 0.16, lag: 6, where: 'Antarctica, 90° south' },
];

const TODAY = season({ growth: 1, shift: 0 });
/** Today's Mauna Loa wave, ppm, at month m. */
const waveAt = (m: number) => {
  const x = (((m % 12) + 12) % 12) * (STEPS / 12);
  return TODAY.co2[Math.round(x)];
};

/** A station's CO₂ in a given year and month, ppm (a smooth trend plus its wave). */
export const reading = (st: Station, t: number) => trend(t) + st.offset + st.swing * waveAt((t - Math.floor(t)) * 12 - st.lag);

const VIEWS = ['The record', 'Trend only', 'One year’s wave'];

/** North on the globe, degrees: Mauna Loa, Barrow, the South Pole. */
const NORTH = [19.5, 71.3, -90];

/**
 * What the reader should be able to work out: every station rises together,
 * but the yearly wave is large over the northern forests and almost gone at
 * the South Pole, so the forests make it. The small globe says how far north
 * the chosen station stands.
 */
export const keelingFigure = figure(['barrow'], (_ctx, t) => {
  const f = LOOK.frame(W, 256, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let at = 0;
  let view = 0;
  const globe = () => {
    const [cx, cy, r] = [354, 76, 33];
    const place = (north: number): [number, number] => [cx + Math.cos((north * Math.PI) / 180) * r * (north < -80 ? 0 : 0.55), cy - Math.sin((north * Math.PI) / 180) * r];
    return [
      spot(cx, cy, r, COL.water, { opacity: 0.3 }), svg('circle', { cx, cy, r, fill: 'none', stroke: LOOK.color.ink, 'stroke-width': 1.3 }),
      rule(cx - r, cy, cx + r, cy, LOOK.color.ink, 0.8, '3 3'),
      ...NORTH.map((n, i) => spot(...place(n), i === at ? 5.4 : 3, i === at ? COL.heat : LOOK.color.soft, { stroke: '#ffffff', 'stroke-width': 1.3 })),
      soft(cx, cy + r + 18, ['19° north', '71° north', '90° south'][at], { anchor: 'middle' }),
    ];
  };
  const paint = () => {
    const st = STATIONS[at];
    if (view < 2) {
      const a = chart({ x: 38, y: 34, w: 262, h: 162, across: { from: 1955, to: 2025, marks: [1960, 1980, 2000, 2020].map((y) => [y, String(y)] as const) }, up: { from: 300, to: 440, marks: [300, 340, 380, 420], name: 'CO₂, parts per million' } });
      const pts: [number, number][] = [];
      for (let y = st.from; y <= 2024.95; y += 1 / 12) pts.push([y, view === 1 ? trend(y) + st.offset : reading(st, y)]);
      redraw(g,
        ...a.ground, ...globe(),
        ...a.ridge(pts, view === 1 ? COL.model : COL.heat, { fill: 0.3, width: view === 1 ? 2.4 : 1.3 }),
        ...(at === 0 ? MAUNA_LOA.map(([x, y]) => a.dot(x, y, COL.data, 3.2)) : []),
        ink(38, 232, `${st.name}, ${view === 1 ? 'the yearly mean' : 'month by month'}`, { color: deep(view === 1 ? COL.model : COL.heat) }),
        ...(at === 0 ? key(38, 249, [{ text: 'NOAA’s yearly means', color: COL.data, as: 'dot' }]) : []),
      );
      f.readout.textContent = view === 1
        ? `${st.name} with each year’s wave taken out: a rise from about ${Math.round(trend(st.from) + st.offset)} ppm to ${Math.round(trend(2024) + st.offset)} ppm, and getting steeper.`
        : `${st.name} (${st.where}), a smooth version of the record. The line climbs year on year and wobbles every year. Pick “One year’s wave” to see the wobble.`;
    } else {
      const a = chart({ x: 38, y: 34, w: 262, h: 180, across: { from: 0, to: 12, marks: [] }, up: { from: -10, to: 10, marks: [-10, -5, 0, 5, 10], name: 'CO₂ against the year’s mean, ppm' } });
      const wave = (s: Station) => TODAY.m.filter((_, i) => i % 4 === 0).map((m) => [m, s.swing * waveAt(m - s.lag)] as [number, number]);
      redraw(g,
        ...a.ground, ...globe(),
        ...SHORT.map((s, i) => soft(a.X(i + 0.5), 229, s, { anchor: 'middle' })),
        ...STATIONS.filter((s) => s !== st).map((s) => a.curve(wave(s), LOOK.color.soft, 1.3, s.name === 'South Pole' ? '2 3' : '6 3')),
        a.between(wave(st), [[0, 0], [12, 0]], COL.heat, 0.18),
        a.curve(wave(st), COL.heat),
        ink(38, 249, st.name, { color: deep(COL.heat) }),
        soft(392, 249, `dashes: ${STATIONS.filter((s) => s !== st).map((s) => s.name).join(', ')}`, { anchor: 'end' }),
      );
      const ws = wave(st).map((p) => p[1]);
      const hi = TODAY.m.filter((_, i) => i % 4 === 0)[ws.indexOf(Math.max(...ws))];
      const lo = TODAY.m.filter((_, i) => i % 4 === 0)[ws.indexOf(Math.min(...ws))];
      const swing = Math.max(...ws) - Math.min(...ws);
      f.readout.textContent = `${st.name}: highest in ${early(hi)} ${monthName(hi)}, lowest in ${early(lo)} ${monthName(lo)}, a swing of about ${swing < 2 ? swing.toFixed(1) : Math.round(swing)} ppm.${st.name === 'Barrow' ? ' Far bigger than Hawaii’s: its air blows in off the northern forests.' : st.name === 'South Pole' ? ' Almost flat, and out of step with the north.' : ''}`;
      if (st.name === 'Barrow') t.done();
    }
  };
  const where = pick(STATIONS.map((s) => s.name), 0, (i) => { at = i; paint(); });
  const how = pick(VIEWS, 0, (i) => { view = i; paint(); });
  f.controls.append(where.node, how.node);
  paint();
  return f.node;
});

// ---- The wave as a stock and two flows -------------------------------------------------------

/**
 * What the reader should be able to work out: the carbon dioxide falls for as
 * long as more is taken in than given off, so it is lowest when the two flows
 * cross again in autumn and not when growth is fastest. Green between the
 * lines is carbon leaving the air. Before the guess only the flows show.
 */
export const flowFigure = figure(['lowest'], (ctx, t) => {
  const f = LOOK.frame(W, 296, 5);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  const s: Season = { growth: 1, shift: 0 };
  let month = 0;
  const across = { from: 0, to: 12, marks: [] };
  const top = chart({ x: 34, y: 30, w: 352, h: 100, across, up: { from: 0, to: 6.4, marks: [0, 2, 4, 6], name: 'Carbon a month, north of the tropics' } });
  const bot = chart({ x: 34, y: 174, w: 352, h: 78, across, up: { from: -6, to: 6, marks: [-5, 0, 5], name: 'CO₂ against the year’s mean, ppm' } });
  const paint = () => {
    const r = season(s);
    const e = extremes(s);
    const thin = r.m.map((_, i) => i).filter((i) => i % 4 === 0);
    const run = (v: readonly number[]) => thin.map((i) => [r.m[i], v[i]] as const);
    const i = Math.min(STEPS, Math.round((month / 12) * STEPS));
    const into = r.release[i] > r.uptake[i];
    const [off, taken] = [run(r.release), run(r.uptake)];
    redraw(g,
      ...top.ground,
      top.between(off.map(([m, v], k) => [m, Math.max(v, taken[k][1])] as const), off, COL.plant, 0.34),
      top.between(off, off.map(([m, v], k) => [m, Math.min(v, taken[k][1])] as const), COL.deaths, 0.16),
      top.curve(off, COL.deaths), top.curve(taken, COL.plant),
      soft(38, top.Y(2.2), 'given off: rot, breathing', { color: deep(COL.deaths), edge: LOOK.paper[0] }),
      ink(top.X(8.9), top.Y(4.1), 'taken in: growth', { color: deep(COL.plant) }),
      ...bot.ground,
      ...(open() ? [
        rule(34, bot.Y(0), 386, bot.Y(0), LOOK.color.ink, 0.8),
        bot.curve(run(r.co2), COL.heat),
        rule(bot.X(e.low), top.Y(r.release[Math.round((e.low / 12) * STEPS)]), bot.X(e.low), bot.Y(-e.swing / 2), LOOK.color.ink, 1.2, '3 3'),
        rule(top.X(month), 30, top.X(month), 130, LOOK.color.ink, 1.3), rule(top.X(month), 174, top.X(month), 252, LOOK.color.ink, 1.3),
        top.dot(month, r.release[i], COL.deaths, 3.6), top.dot(month, r.uptake[i], COL.plant, 3.6), bot.dot(month, r.co2[i], COL.heat, 5),
      ] : [soft(210, 217, 'after your guess', { anchor: 'middle' })]),
      ...SHORT.map((x, k) => soft(bot.X(k + 0.5), 267, x, { anchor: 'middle' })),
      ...key(34, 288, [{ text: 'more given off', color: '#d9a796', as: 'patch' }, { text: 'more taken in', color: '#a9c79c', as: 'patch' }]),
    );
    if (!open()) return;
    const near = Math.abs(month - e.low) < 0.5;
    f.readout.textContent = near
      ? `${early(month)[0].toUpperCase()}${early(month).slice(1)} ${monthName(month)}: growth has just dropped back below what is given off. The air stops losing CO₂ here, so this is the lowest point of the year, long after the leaves were greenest.`
      : `${monthName(month)}: the land is ${into ? 'giving off more than it takes in, so the CO₂ is rising' : 'taking in more than it gives off, so the CO₂ is falling'}. Lowest in ${early(e.low)} ${monthName(e.low)}, highest in ${early(e.high)} ${monthName(e.high)}, a swing of ${e.swing.toFixed(1)} ppm.`;
    if (near && month > 7) t.done();
  };
  const ms = slider('Month', 0, 12, 0.05, 0, (v) => monthName(Math.min(11.99, v)), (v) => { month = v; paint(); }, 'heat');
  const play = player(ms, ctx, { seconds: 9 });
  const grow = slider('Strength of the northern summer', 0.6, 1.6, 0.05, 1, (v) => `${Math.round(v * 100)}% of today’s`, (v) => { s.growth = v; paint(); }, 'plant');
  const shift = slider('Spring comes', -1.5, 1.5, 0.1, 0, (v) => (Math.abs(v) < 0.05 ? 'as now' : `${Math.abs(Math.round(v * 30))} days ${v < 0 ? 'earlier' : 'later'}`), (v) => { s.shift = v; paint(); }, 'sun');
  f.controls.append(play.node, ms.node, grow.node, shift.node);
  const open = guessFirst(t, f, {
    ask: 'Northern forests and fields are greenest in June and July. In which month is the CO₂ over Mauna Loa lowest?',
    options: ['June or July', 'September or October', 'December or January'],
    answer: 1,
    sliders: [ms, grow, shift],
    buttons: [play.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});
