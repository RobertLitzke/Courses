// Branch N1, The autumn flush: a Northwest autumn day by day, soil water and
// temperature, and the mushrooms that come up once the soil is soaked and
// stop with a hard frost.
//
// For: work out why the season's length is set at both ends, its start by ten
// days of wet soil and its end by cold, so a late rain and an early frost each
// shorten it. The three strips share one row of dates, causes above effect.

import { svg } from 'didactics/dom';
import { line, polyline, redraw } from 'didactics/draw';
import { COL, figure, guessFirst, slider, toggles } from './kit';
import { fade } from '../../../../models/diagram-art/src/paint';
import { INK, LOOK, mushroom, stipple, thread } from './look';

const W = 400;
/** Day 0 is 1 September; the run ends on 31 December. */
const DAYS = 122;
/** Wet enough for mushrooms to form, the days it must stay so, and the warmth they grow in. */
const WET = 0.45;
const WAIT = 10;
const COLD = 3;
const WARM = 16;
const MONTHS = [[0, 'Sep'], [30, 'Oct'], [61, 'Nov'], [91, 'Dec']] as const;

export interface Autumn { soil: number[]; temp: number[]; mushrooms: number[]; frost: number | null }

/**
 * A model autumn. Soil water (0 to 1) starts dry after the summer, jumps with
 * each rain from `firstRain` on (a rain every few days after that), and dries
 * slowly between. Mushrooms appear ten days after the soil has stayed wet,
 * while it is between 3 and 16 °C, and none after a hard frost.
 */
export function autumn(firstRain: number, earlyFrost: boolean): Autumn {
  const soil: number[] = [];
  const temp: number[] = [];
  const mushrooms: number[] = [];
  let w = 0.15;
  let wetDays = 0;
  const frost = earlyFrost ? 62 : 100;
  for (let d = 0; d < DAYS; d++) {
    const rain = d === firstRain ? 0.6 : d > firstRain && (d - firstRain) % 4 === 0 ? 0.25 : 0;
    w = Math.min(1, w * 0.97 + rain);
    soil.push(w);
    const tc = 17 - 0.14 * d - (d >= frost ? 4 : 0);
    temp.push(tc);
    wetDays = w > WET ? wetDays + 1 : 0;
    const ok = wetDays >= WAIT && tc > COLD && tc < WARM && d < frost;
    const prev = mushrooms[d - 1] ?? 0;
    mushrooms.push(ok ? Math.min(1, prev + 0.12) : Math.max(0, prev - 0.25));
  }
  return { soil, temp, mushrooms, frost };
}

const BROWN = '#8a4d29';
const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;
const X0 = 48;
const X1 = 388;
const H = 304;
/** The strips, top and bottom: soil water, air temperature, the forest floor. */
const WATER = [48, 104] as const;
const AIR = [138, 192] as const;
const FLOOR = 264;
const X = (d: number) => X0 + (d / (DAYS - 1)) * (X1 - X0);
const Yw = (w: number) => WATER[1] - w * (WATER[1] - WATER[0]);
const Yt = (c: number) => AIR[1] - (Math.max(-4, Math.min(20, c)) / 20) * (AIR[1] - AIR[0]);
const date = (d: number) => { const m = [...MONTHS].reverse().find((x) => d >= x[0])!; return `${d - m[0] + 1} ${m[1]}`; };

/** The ground everything stands on, which no slider changes. */
function ground(): SVGElement[] {
  const thirds = [WATER[1], AIR[1]].map((y) => line(X0, y, X1, y, INK.ink, 1));
  return [
    ...MONTHS.slice(1).map(([d]) => line(X(d), WATER[0], X(d), FLOOR, COL.grid, 1)),
    ...thirds,
    LOOK.ink(12, 37, 'Soil water', { color: '#2f678b' }),
    LOOK.soft(X0 - 5, WATER[0] + 5, '100%', { anchor: 'end' }), LOOK.soft(X0 - 5, WATER[1] + 4, '0%', { anchor: 'end' }),
    line(X0, Yw(WET), X1, Yw(WET), '#2f678b', 1, { 'stroke-dasharray': '3 3' }),
    LOOK.ink(12, 124, 'Air temperature'),
    LOOK.soft(X0 - 5, Yt(20) + 5, '20°', { anchor: 'end' }), LOOK.soft(X0 - 5, AIR[1] + 4, '0°C', { anchor: 'end' }),
    svg('rect', { x: X0, y: Yt(WARM), width: X1 - X0, height: Yt(COLD) - Yt(WARM), fill: fade(COL.cap, 0.13) }),
    // The forest floor, with the mycelium in it all year.
    svg('path', { d: `M0,${FLOOR} H400 V${H} H0 Z`, fill: fade(COL.soil, 0.3) }),
    stipple([0, FLOOR, 400, H - FLOOR], (_, y) => 0.5 - (y - FLOOR) / 70, COL.wood, { seed: 9, opacity: 0.55, size: 1.2 }),
    line(0, FLOOR, 400, FLOOR, COL.wood, 1.5),
    ...[0, 1, 2, 3, 4, 5].map((i) => thread(`M${i * 70 - 10},${FLOOR + 6 + (i % 2) * 2} q22,8 40,2 t44,3 M${i * 70 + 22},${FLOOR + 9} q8,6 18,7`, 1.2)),
    ...MONTHS.map(([d, m], i) => LOOK.ink(X(d + (i % 2 ? 15.5 : 15)), 296, m, { anchor: 'middle', edge: '#e3c9b6' })),
  ];
}

export const flushFigure = figure(['season'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 3);
  const g = svg('g');
  f.svg.append(...ground(), g);
  let first = 40;
  let frostEarly = false;
  let sawLate = false;
  let sawEarly = false;
  const paint = () => {
    const a = autumn(first, frostEarly);
    const up = a.mushrooms.map((m) => m > 0.05);
    const season = up.filter(Boolean).length;
    const start = up.indexOf(true);
    const frost = a.frost!;
    const wet = a.soil.map((w, d): [number, number] => [X(d), Yw(w)]);
    const wetTop = (x: number) => { const d = Math.min(DAYS - 1, Math.max(0, Math.round(((x - X0) / (X1 - X0)) * (DAYS - 1)))); return Yw(a.soil[d]); };
    const rainLeft = first > 78;
    const parts: SVGElement[] = [
      svg('path', { d: `M${X0},${WATER[1]} L${wet.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' L')} L${X1},${WATER[1]} Z`, fill: fade(COL.water, 0.2) }),
      stipple([X0, WATER[0], X1 - X0, WATER[1] - WATER[0]], (x, y) => (y > wetTop(x) + 2 ? 0.1 + 0.55 * ((y - WATER[0]) / 56) : 0), COL.water, { seed: 6, gap: 3.2, opacity: 0.55 }),
      polyline(wet, COL.water, 2.5, { 'stroke-linejoin': 'round' }),
      polyline(a.temp.map((c, d): [number, number] => [X(d), Yt(c)]), INK.ink, 2.5, { 'stroke-linecap': 'round' }),
      // The rain and the frost run down through all three strips.
      line(X(first), 42, X(first), FLOOR, COL.water, 1.4, { 'stroke-dasharray': '2 3' }),
      line(X(frost), 42, X(frost), FLOOR, INK.ink, 1.4, { 'stroke-dasharray': '2 3' }),
      ...(X(first) < 112
        ? [LOOK.ink(12, 18, 'first soaking rain,', { color: '#2f678b' }), LOOK.soft(130, 18, date(first), { color: '#2f678b' })]
        : [LOOK.ink(X(first) + (rainLeft ? -4 : 0), 18, 'first soaking rain', { anchor: 'middle', color: '#2f678b' }), LOOK.soft(X(first) + (rainLeft ? -4 : 0), 32, date(first), { anchor: 'middle', color: '#2f678b' })]),
    ];
    // The frost's name goes wherever the rain's is not.
    const near = X(frost) - X(first) < 96 && X(frost) - X(first) > -96;
    parts.push(LOOK.ink(X(frost) + 4, near ? 214 : 18, 'hard frost', { anchor: near || frost < 90 ? 'start' : 'middle' }));
    if (!near) parts.push(LOOK.soft(X(frost) + 4, 32, date(frost), { anchor: frost < 90 ? 'start' : 'middle' }));
    if (open()) {
      const wait = Math.min(X(first + WAIT), X1);
      parts.push(
        line(X(first), 252, wait, 252, COL.water, 2),
        line(X(first), 247, X(first), 257, COL.water, 2), line(wait, 247, wait, 257, COL.water, 2),
      );
      if (first > 26) parts.push(LOOK.soft(X(first) - 6, 256, '10 days wet', { anchor: 'end', color: '#2f678b' }));
      for (let d = start < 0 ? DAYS : start; d < DAYS; d += 7) {
        const m = a.mushrooms[d];
        if (m > 0.05) parts.push(mushroom(X(d) + 3, FLOOR + 1, 8 + 24 * m + ((d * 5) % 7), { lean: ((d * 13) % 9) - 4, seed: d }));
      }
      parts.push(LOOK.ink(12, 214, `Mushrooms up: ${days(season)}`, { color: BROWN, edge: LOOK.paper[1] }));
    } else parts.push(LOOK.ink(12, 214, 'Mushrooms up', { color: BROWN }), LOOK.soft(X(first) + 8, 246, 'when do they come up?'));
    // Under the falling line, where the frost never comes; its edge parts the rain's line behind it.
    parts.push(LOOK.soft(X0 + 5, Yt(COLD) - 4, `warm enough: ${COLD} to ${WARM} °C`, { edge: '#ecd5c8' }));
    parts.push(LOOK.soft(X0 + 5, Yw(WET) - 5, 'wet enough', { color: '#2f678b', edge: LOOK.paper[0] }));
    redraw(g, ...parts);
    if (!open()) return;
    if (first >= 60) sawLate = true;
    if (frostEarly) sawEarly = true;
    f.readout.textContent = season === 0
      ? 'No mushrooms at all: by the time the soil had been wet for ten days, it was too cold.'
      : first >= 55
        ? `A late first rain: the mycelium waits, and by the time the soil has been wet for ten days, the cold is near. Only ${days(season)} with mushrooms.`
        : frostEarly
          ? `An early hard frost ends the season within days, however wet the soil is: ${days(season)} with mushrooms.`
          : `Ten days after the soil is soaked, the first mushrooms come up, and they keep coming until it turns cold: ${days(season)}.`;
    if (sawLate && sawEarly) t.done();
  };
  const fr = slider('First soaking rain', 5, 90, 1, first, date, (v) => { first = v; paint(); }, 'water');
  const fz = toggles(['Early hard frost'], [false], (v) => { frostEarly = v[0]; paint(); });
  f.controls.append(fz.node, fr.node);
  const open = guessFirst(t, f, {
    ask: 'After a dry Northwest summer, the first big autumn rain soaks the forest. When do the mushrooms come up?',
    options: ['About a week or two later', 'The next morning', 'Not until spring'],
    answer: 0,
    sliders: [fr],
    buttons: fz.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});
