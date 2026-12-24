// Lesson 14, Walking back in time: Glacier Bay's ice pulling back up the bay,
// with plants filling in behind it, and a plot of bare till with or without alder.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage } from '../../../../models/diagram-art/src/stage';
import { blend } from '../../../../models/diagram-art/src/tone';
import { words } from '../../../../models/diagram-art/src/type';
import { block, chart, key, path, rule, spot } from './chart';
import { BAY, paintBay, place } from './glacier-art';
import { COL, figure, frame, guessFirst, player, slider, toggles } from './kit';
import { LOOK } from './look';
import { shape } from './shapes';

const W = 400;

/** Distance of the ice front from the mouth of the bay, km, by year: Vancouver 1794, Muir 1879, Cooper 1916, and the West Arm since. Rounded. */
export const FRONT: readonly (readonly [number, number])[] = [
  [1760, 0], [1794, 8], [1820, 30], [1860, 60], [1879, 77], [1892, 85], [1916, 100], [1950, 104], [2020, 106],
];

/** How far up the bay the ice front stood in a year. */
export function front(year: number): number {
  if (year <= FRONT[0][0]) return 0;
  for (let i = 1; i < FRONT.length; i++) {
    if (year <= FRONT[i][0]) {
      const [x0, y0] = FRONT[i - 1];
      const [x1, y1] = FRONT[i];
      return y0 + ((year - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return FRONT[FRONT.length - 1][1];
}

/** The year the ice left a place `km` up the bay. */
export function freed(km: number): number {
  for (let i = 1; i < FRONT.length; i++) {
    const [x0, y0] = FRONT[i - 1];
    const [x1, y1] = FRONT[i];
    if (km <= y1) return y1 === y0 ? x0 : x0 + ((km - y0) / (y1 - y0)) * (x1 - x0);
  }
  return Infinity;
}

/** The stages of plant life on new ground at Glacier Bay, by years free of ice. */
export const STAGES = [
  { from: 0, name: 'Bare till', plants: 'rock flour and gravel; a little moss', color: '#cfc8b6' },
  { from: 5, name: 'Pioneers', plants: 'fireweed, horsetail, mats of mountain avens (Dryas)', color: '#c7c98f' },
  { from: 25, name: 'Alder thicket', plants: 'Sitka alder and willow, head high and dense', color: '#8fb36a' },
  { from: 70, name: 'Young spruce', plants: 'Sitka spruce through the alder, cottonwood', color: '#5f9a4a' },
  { from: 140, name: 'Spruce-hemlock forest', plants: 'tall spruce, western hemlock coming in, deep moss', color: '#3f7a3b' },
] as const;

export const stageAt = (age: number) => [...STAGES].reverse().find((s) => age >= s.from) ?? STAGES[0];

/**
 * A marquee and a playground. What the reader should be able to work out:
 * places along the bay are as old as the years since the ice left them, so a
 * walk up the bay is a walk back in time. The scene shows the ice drawing back
 * and the shores greening behind it; the strip under it lays the bay out to
 * scale, with the dates of the ice front.
 */
export const glacierFigure = figure(['walk'], (ctx, t) => {
  let year = 1760;
  let at = 20;
  const KM = 106;
  const age = (km: number) => year - freed(km);
  const stageOf = (km: number) => (km > front(year) ? -1 : STAGES.indexOf(stageAt(age(km))));
  const scene = { key: '', ice: 0, stage: stageOf };
  const art = stage(W, BAY.h, (c) => paintBay(c, art, scene), 0.45);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale } = LOOK;
  const seen = new Set<string>();
  const X = (km: number) => 14 + (km / KM) * 372;
  const paint = () => {
    const ice = front(year);
    Object.assign(scene, { ice, key: `${year}` });
    art.paint();
    const here = at > ice ? null : stageAt(age(at));
    const p = place(at);
    const pin = p.x + p.half + 7 * p.near + 3;
    const dark = { edge: 'none', color: COL.ink };
    // The strip, one block for each kilometer.
    const runs: { from: number; to: number; k: number }[] = [];
    for (let km = 0; km < KM; km++) {
      const k = stageOf(km + 0.5);
      const last = runs[runs.length - 1];
      if (last?.k === k) last.to = km + 1;
      else runs.push({ from: km, to: km + 1, k });
    }
    const fronts = ([[1794, 'Vancouver 1794', 'start'], [1879, 'Muir 1879', 'end'], [1916, 'Cooper 1916', 'end']] as const).filter(([y]) => year >= y);
    redraw(g,
      words(12, 34, String(year), { as: 'figure', ...dark }),
      ...(here ? [words(W - 12, 33, `${Math.round(age(at))} years`, { as: 'title', anchor: 'end', ...dark }), words(W - 12, 49, 'free of ice here', { anchor: 'end', ...dark })] : [words(W - 12, 33, 'under ice here', { as: 'title', anchor: 'end', ...dark })]),
      svg('path', { d: `M${pin},${p.y + 3} V${p.y - 30}`, stroke: COL.ink, 'stroke-width': 2 }),
      svg('path', { d: `M${pin},${p.y - 31} l19,5.5 l-19,5.5 Z`, fill: '#e2553c', stroke: '#fff6e2', 'stroke-width': 1 }),
      words(pin < 250 ? pin + 23 : pin - 6, p.y - 21, here ? here.name : 'ice', { anchor: pin < 250 ? 'start' : 'end' }),
      ...runs.map((r) => block(X(r.from), 278, X(r.to) - X(r.from) + 0.3, 16, r.k < 0 ? '#e8f1f6' : STAGES[r.k].color)),
      ...fronts.flatMap(([y, who, anchor], i) => [rule(X(front(y)), 269, X(front(y)), 278, LOOK.color.cream, 1.3), pale(i === 1 ? X(front(y)) + 4 : i === 2 ? 392 : X(front(y)) - 4, 265, who, { anchor: i === 1 ? 'end' : anchor, color: LOOK.color.cream })]),
      svg('path', { d: `M${X(at)},276 l-6,-9 h12 Z M${X(at)},276 V297`, fill: '#ff7a5c', stroke: '#ff7a5c', 'stroke-width': 2 }),
      pale(14, 309, 'mouth'),
      pale(386, 309, `${KM} km up`, { anchor: 'end' }),
      cream(200, 309, `${Math.round(at)} km`, { anchor: 'middle', color: '#ff9a80' }),
      ...key(14, 330, [{ text: 'ice', color: '#e8f1f6', as: 'patch' }, { text: 'bare till', color: STAGES[0].color, as: 'patch' }, { text: 'pioneers 5 yr', color: STAGES[1].color, as: 'patch' }, { text: 'alder 25 yr', color: STAGES[2].color, as: 'patch' }], { dark: true, gap: 7 }),
      ...key(14, 349, [{ text: 'young spruce 70 yr', color: STAGES[3].color, as: 'patch' }, { text: 'spruce and hemlock 140 yr', color: STAGES[4].color, as: 'patch' }], { dark: true }),
    );
    if (here) seen.add(here.name);
    f.readout.textContent = here
      ? `${Math.round(at)} km up the bay, ${year}: free of ice since about ${Math.round(freed(at))}, ${Math.round(age(at))} years. ${here.name}: ${here.plants}.`
      : `${Math.round(at)} km up the bay, ${year}: still under ice.`;
    if (seen.size >= 4) t.done();
  };
  const ys = slider('Year', 1760, 2020, 1, 1760, (v) => String(v), (v) => { year = v; paint(); }, 'model');
  const play = player(ys, ctx, { seconds: 14 });
  const ps = slider('Walk up the bay', 0, 105, 1, at, (v) => `${v} km from the mouth`, (v) => { at = v; paint(); }, 'heat');
  f.controls.append(play.node, ys.node, ps.node);
  paint();
  return f.node;
});

// ---- Alder and spruce on bare till ---------------------------------------------------------------

export interface Till {
  alder: boolean;
  /** Spruce seed arrives early (a forest nearby) rather than late. */
  seedNear: boolean;
}

export interface Plot {
  year: number;
  /** Nitrogen in the soil, kg per hectare. */
  nitrogen: number;
  /** Alder cover, 0 to 1. */
  alderCover: number;
  /** Height of the tallest spruce, m. */
  spruce: number;
}

/**
 * A plot of fresh till, stepped a year at a time for 150 years. Alder comes in
 * after about 10 years and fixes nitrogen while it lives; spruce grows at a rate
 * set by the soil's nitrogen and, while it is shorter than the alder, by shade.
 * Once spruce tops the alder, the alder dies back in its shade. A model.
 */
export function till(o: Till): Plot[] {
  const out: Plot[] = [];
  let n = 20;
  let a = 0;
  let h = 0;
  const arrive = o.seedNear ? 10 : 45;
  for (let y = 0; y <= 150; y++) {
    out.push({ year: y, nitrogen: n, alderCover: a, spruce: h });
    const alderTall = 5;
    if (o.alder && y >= 8) a += h < alderTall ? 0.12 * a * (1 - a) + (a < 0.02 ? 0.02 : 0) : -0.06 * a;
    a = Math.max(0, Math.min(1, a));
    n += (o.alder ? 45 * a : 0) + 3 - 0.004 * n;
    if (y >= arrive) {
      const food = n / (n + 400);
      const shade = h < alderTall ? 1 - 0.45 * a : 1;
      h += 0.75 * food * shade * (1 - h / 40);
    }
  }
  return out;
}

/**
 * What the reader should be able to work out: alder holds young spruce back by
 * shading it and brings it on by feeding its soil, and over a century the soil
 * wins. The plot on the right is drawn to scale, with the soil darker as its
 * nitrogen builds up; the other plot is dashed once the guess is in.
 */
export const alderFigure = figure(['grown'], (ctx, t) => {
  const f = LOOK.frame(W, 280, 4);
  const g = svg('g');
  f.svg.append(g);
  const o: Till = { alder: true, seedNear: true };
  let year = 0;
  const paint = () => {
    const { ink, soft } = LOOK;
    const run = till(o);
    const other = till({ ...o, alder: !o.alder });
    const now = run[Math.round(year)];
    const a = chart({ x: 32, y: 32, w: 184, h: 176, across: { from: 0, to: 150, marks: [0, 50, 100, 150], name: 'years since the ice left' }, up: { from: 0, to: 30, marks: [0, 10, 20, 30], name: 'Tallest spruce, meters' } });
    const up = run.slice(0, Math.round(year) + 1).map((p) => [p.year, p.spruce] as const);
    const floor = a.Y(0);
    // The plot is to the chart's own scale, so its spruce stands level with the curve.
    const tall = (m: number) => (m / 30) * 176;
    const rich = Math.min(1, now.nitrogen / 2200);
    const lump = [[246, 0.92], [270, 1], [292, 0.86], [334, 0.94], [356, 1], [380, 0.9]];
    redraw(g,
      ...a.ground,
      ...(open() ? [a.curve(other.map((p) => [p.year, p.spruce] as const), LOOK.color.soft, 1.3, '4 3'), o.alder ? soft(a.X(150) - 2, a.Y(other[150].spruce) + 58, 'no alder', { anchor: 'end' }) : soft(a.X(88), a.Y(other[88].spruce) - 9, 'with alder', { anchor: 'end' })] : []),
      ...a.ridge(up, COL.plant),
      a.dot(Math.round(year), now.spruce, COL.plant),
      path(`M232,${floor} H392 V${floor + 26} H232 Z`, blend('#cdc6b2', '#4a3524', rich)),
      ...Array.from({ length: 9 }, (_, i) => spot(240 + i * 18, floor + 9 + (i % 3) * 6, 2.4, '#a9a08a', { opacity: 1 - rich * 0.6 })),
      ...(now.spruce > 0.15 ? [shape('spruce', 314, floor, tall(now.spruce), '#2f5f2c')] : []),
      ...(now.alderCover > 0.02 ? lump.map(([x, k]) => shape('bush', x, floor + 1, tall(5) * k * (0.35 + 0.65 * now.alderCover) * 1.15, '#8fa345', { tall: 1 })) : []),
      ink(312, 24, 'The plot now', { anchor: 'middle' }),
      ink(312, floor + 42, `${Math.round(now.nitrogen).toLocaleString('en-US')} kg of nitrogen`, { anchor: 'middle' }),
      soft(312, floor + 57, 'in a hectare of soil', { anchor: 'middle' }),
    );
    if (!open()) return;
    const at100 = run[100].spruce;
    const vs = other[100].spruce;
    f.readout.textContent = year < 10
      ? 'Fresh till: gravel and rock flour with almost no nitrogen. Play the years.'
      : `Year ${Math.round(year)}: spruce ${now.spruce.toFixed(1)} m tall, alder cover ${Math.round(now.alderCover * 100)}%, soil nitrogen ${Math.round(now.nitrogen)} kg/ha. ${year >= 100 ? `At 100 years the spruce is ${at100.toFixed(0)} m ${o.alder ? 'with' : 'without'} alder against ${vs.toFixed(0)} m ${o.alder ? 'without' : 'with'}.` : now.alderCover > 0.3 && now.spruce < 5 ? 'The alder shades the young spruce but feeds its soil.' : ''}`;
    if (year >= 100) t.done();
  };
  const ys = slider('Years since the ice left', 0, 150, 1, 0, (v) => String(v), (v) => { year = v; paint(); }, 'model');
  const play = player(ys, ctx, { seconds: 10 });
  const sw = toggles(['Alder', 'Spruce seed nearby'], [true, true], (on) => { o.alder = on[0]; o.seedNear = on[1]; paint(); });
  f.controls.append(play.node, ys.node, sw.node);
  const open = guessFirst(t, f, {
    ask: 'Alder shades young spruce but adds nitrogen to the soil. After a hundred years, is the spruce taller with alder or without it?',
    options: ['Taller with alder', 'Taller without alder', 'About the same'],
    answer: 0,
    sliders: [ys],
    buttons: [play.node, ...sw.buttons],
    after: () => paint(),
  });
  paint();
  return f.node;
});
