// The Whidbey branch (W1-W5): the bluff at Ebey's Landing built layer by layer
// as the ice comes and goes and the sea floods the pressed-down land; outwash
// and till drying out over a rainless month; pieces riding a plate into a trench,
// some scraped off and some welded on; and a trench wall broken by earthquakes.
// W3, the drift cell, is in driftcell.ts.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { BASE, H as BLUFF_H, paintBluff } from './bluff-art';
import { COL, figure, frame, guessFirst, player, slider } from './kit';
import { bed, INK, LOOK } from './look';
import { arrow as pointer, FILL, tuck } from './pieces';

const W = 400;

// ---- W1: the bluff builder -------------------------------------------------------------------

/** Heights of the layers in the painting: the bluff-figure px, a little larger. */
const TALL = 1.12;

interface Layer { name: string; from: number; to: number; px: number; fill: string; ink: string }
/** The bluff at Ebey's Landing from the beach up, with when each layer was laid down (thousand years ago). Simplified. */
export const BLUFF_LAYERS: readonly Layer[] = [
  { name: 'Whidbey Formation: river sand and peat', from: 125, to: 100, px: 46, fill: '#c9a46b', ink: '#5b4325' },
  { name: 'Possession drift: an older ice age', from: 80, to: 62, px: 18, fill: '#9c968c', ink: '#3b3a36' },
  { name: 'Esperance Sand: outwash ahead of the ice', from: 18.6, to: 17.6, px: 62, fill: '#e3c98f', ink: '#6b5631' },
  { name: 'Vashon till', from: 17.6, to: 16.6, px: 20, fill: '#8f8a80', ink: '#f7f2e8' },
  { name: 'Everson clay with shells and dropstones', from: 16.4, to: 15.2, px: 18, fill: '#b9ad9a', ink: '#3b3a36' },
];
/** World sea level, metres relative to today, `ka` thousand years ago (rough). */
export function worldSea(ka: number): number {
  const pts: [number, number][] = [[125, 5], [115, -30], [80, -60], [62, -85], [30, -80], [20, -125], [16, -110], [14, -85], [11, -60], [8, -20], [6, -2], [0, 0]];
  return interp(pts, ka);
}
/** How far the land at Whidbey was pressed down by the ice, metres (rough). */
export function pressedDown(ka: number): number {
  const pts: [number, number][] = [[125, 0], [82, 0], [72, -110], [62, -110], [55, 0], [19, 0], [17.8, -40], [17.5, -250], [16.2, -250], [15.2, -230], [13.5, -60], [11, 0], [0, 0]];
  return interp(pts, ka);
}
function interp(pts: readonly [number, number][], ka: number): number {
  for (let i = 1; i < pts.length; i++) {
    const [a, va] = pts[i - 1];
    const [b, vb] = pts[i];
    if (ka <= a && ka >= b) return va + ((a - ka) / (a - b)) * (vb - va);
  }
  return ka > pts[0][0] ? pts[0][1] : pts[pts.length - 1][1];
}
/** Ice over Whidbey, `ka` thousand years ago. */
const iced = (ka: number) => (ka <= 72 && ka >= 62) || (ka <= 17.6 && ka >= 16.6);
/** Where the top of today's bluff stands above today's sea, metres, and the floodplain it all began on. */
const BLUFF_TOP = 70;
const FLOODPLAIN = 8;
const PILE = BLUFF_LAYERS.reduce((s, l) => s + l.px, 0) * TALL;
/** The slider: 0-40 is 125 to 20 thousand years ago, 40-90 is 20 to 13, 90-100 is 13 to now. */
export const kaAt = (p: number) => (p <= 40 ? 125 - (p / 40) * 105 : p <= 90 ? 20 - ((p - 40) / 50) * 7 : 13 - ((p - 90) / 10) * 13);

// What it is for: seeing that each layer goes on top of the last, and that ice,
// river or sea stood here when it was laid. The gauge explains the shells on
// top: the ground was pressed so low that even a low sea covered it.
export const bluffBuilderFigure = figure(['built'], (ctx, t) => {
  let p = 0;
  let run = 0;
  const now = () => {
    const ka = kaAt(p);
    let foot = BASE;
    const laid = BLUFF_LAYERS.flatMap((l) => {
      const h = l.px * TALL * Math.max(0, Math.min(1, (l.from - ka) / (l.from - l.to)));
      if (h < 0.5) return [];
      foot -= h;
      return [{ name: l.name, fill: l.fill, foot: foot + h, h }];
    });
    // The ground rises with the pile and sinks under the ice.
    const ground = FLOODPLAIN + (BLUFF_TOP - FLOODPLAIN) * ((BASE - foot) / PILE) + pressedDown(ka);
    const sea = worldSea(ka);
    return { ka, laid, top: foot, iced: iced(ka), ground, sea, deep: Math.max(0, sea - ground), cut: Math.max(0, Math.min(1, (6 - ka) / 5)), bergs: ka < 16.6 && ka > 15, run };
  };
  const art: Stage = stage(W, BLUFF_H, (c) => paintBluff(c, art, now()), 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  art.svg.setAttribute('aria-label', 'The bluff at Ebey’s Landing built up layer by layer from the bottom, with the ice sheet or the sea over it when it was there. At the end waves cut the pile back to a bluff. A gauge on the right shows how high the ground and the sea stood, measured from today’s sea level.');
  const paint = () => {
    const { ka, laid, top, ground, sea, cut, bergs } = now();
    const down = pressedDown(ka);
    const under = sea > ground;
    const GX = 332;
    const yOf = (m: number) => 88 + ((100 - m) / 330) * 172;
    const [yg, ys] = [yOf(ground), yOf(sea)];
    // The two names keep 15 apart, the higher one on top.
    const gap = Math.max(0, 15 - Math.abs(yg - ys)) / 2;
    const [ng, ns] = ground >= sea ? [yg - gap, ys + gap] : [yg + gap, ys - gap];
    const [SAND, BLUE] = ['#f0c98a', '#9fd3ee'];
    redraw(g,
      words(14, 36, ka < 0.05 ? 'today' : ka >= 20 ? `${Math.round(ka)},000` : (Math.round(ka * 10) * 100).toLocaleString('en-US'), { as: 'figure' }),
      ka < 0.05 ? null : words(15, 55, 'years ago'),
      ...laid.flatMap((l) => {
        if (l.h < 15) return [];
        const [name, what] = l.name.replace(' and dropstones', '').split(': ');
        const y = l.foot - l.h / 2 + 5;
        return l.h > 36 && what ? [words(12, y - 7, name), words(12, y + 9, what, { as: 'note' })] : [words(12, y, what ? l.name : name)];
      }),
      iced(ka) ? words(140, 124, 'ice sheet', { anchor: 'middle' }) : null,
      !iced(ka) && under ? words(140, top - 5, bergs ? 'sea: floating ice drops stones' : 'sea', { anchor: 'middle' }) : null,
      cut > 0.5 ? words(392, BASE - 14, 'waves cut the bluff', { anchor: 'end' }) : null,
      words(392, 52, 'height from today’s sea', { anchor: 'end', as: 'note' }),
      ...[100, 0, -100, -200].flatMap((m) => [
        words(323, yOf(m) + 4, m ? `${m > 0 ? '+' : '−'}${Math.abs(m)}` : '0 m', { anchor: 'end', as: 'note' }),
        line(326, yOf(m), 392, yOf(m), '#fff4dc', 0.8, { opacity: 0.35 }),
      ]),
      under ? svg('rect', { x: GX, y: ys, width: 12, height: yg - ys, fill: BLUE, opacity: 0.55 }) : null,
      line(GX - 4, yg, GX + 14, yg, SAND, 4), line(GX - 4, ys, GX + 14, ys, BLUE, 4),
      words(GX + 17, ng + 4, 'ground', { color: SAND, as: 'note' }), words(GX + 17, ns + 4, 'sea', { color: BLUE, as: 'note' }),
    );
    art.paint();
    const what = iced(ka)
      ? `Ice covers Whidbey${ka < 20 ? ', more than a kilometer thick' : ''}, pressing the land about ${-Math.round(down)} m down.`
      : under
        ? `The ice has thinned and floated off, but the land is still pressed down and has not had time to rise: the sea stands about ${Math.round(sea - ground)} m above the ground here. Clams live in the mud, and stones drop from floating ice.`
        : ka > 100
          ? 'A warm time like today. Rivers lay down sand and silt on a floodplain, and peat grows in its swamps.'
          : ka > 20 && ka < 62
            ? 'A long time without ice here. Some of what was laid down is worn away again.'
            : ka >= 17.6 && ka <= 18.6
              ? 'The Vashon ice is coming from the north. Its meltwater spreads sand ahead of it.'
              : ka < 13
                ? `The land has sprung back up. The sea is ${sea < -1 ? 'still rising toward today’s level' : 'at today’s level'}, and waves cut into the stack of layers, opening the bluff you can walk under today.`
                : ka > 72
                  ? 'The climate cools and the sea falls as ice sheets grow. An older one is on its way here.'
                  : ka > 18.6
                    ? 'It is cold, the sea is at its lowest, and the Vashon ice is growing in the north.'
                    : 'The land rebounds as the sea falls away from it.';
    f.readout.textContent = what;
    if (ka <= 0.5 && t.goal === 'built') t.done();
  };
  const motion = stir(art.node, ctx, (dt) => { run += dt; art.flow(); }, 3);
  const ts = slider('Time', 0, 100, 0.25, 0, (v) => { const k = kaAt(v); return k >= 20 ? `${Math.round(k)},000 years ago` : k > 0.05 ? `${(Math.round(k * 10) * 100).toLocaleString('en-US')} years ago` : 'today'; }, (v) => { p = v; motion.wake(); paint(); }, 'old');
  f.controls.append(player(ts, ctx, { seconds: 24 }).node, ts.node);
  paint();
  return f.node;
});

// ---- W2: a dry month in outwash and in till ----------------------------------------------------

/** Water a young tree can use in the top 60 cm, mm, when the soil is full. */
export const HOLDS = { gravel: 30, till: 110 } as const;
/** What a summer day draws out, mm. */
const PER_DAY = 4;

// What it is for: seeing that the gravel holds so little water that the same
// thirst empties it weeks before the till. The graph under the two soils shows
// them falling side by side, one from a far lower start.
export const soilWaterFigure = figure(['dried'], (ctx, t) => {
  const H = 316;
  const f = LOOK.frame(W, H, 4);
  f.svg.setAttribute('aria-label', 'Two columns of soil, each with a young fir on it: coarse outwash gravel and fine till, with the water left in each. Under them a graph of the water left as the rainless days go by.');
  const g = svg('g');
  f.svg.append(g);
  let day = 0;
  let isOpen: () => boolean = () => false;
  const [TOP, DEEP] = [84, 92];
  const BLUE = LOOK.deep(COL.water);
  const chart = axes(LOOK, { x: 44, y: 246, w: 342, h: 44, across: { from: 0, to: 35, marks: [0, 7, 14, 21, 28, [35, '35 days']] }, up: { from: 0, to: 110, marks: [0, [55, ''], 110], name: 'water left, mm' } });
  tuck(chart.ground, 392, '35 days');
  const left = (kind: 'gravel' | 'till', d: number) => Math.max(0, HOLDS[kind] - PER_DAY * d);
  const column = (x0: number, kind: 'gravel' | 'till'): (SVGElement | null)[] => {
    const full = HOLDS[kind];
    const now = left(kind, day);
    const wilted = now < 0.15 * full;
    const w = 182;
    const wet = isOpen() ? DEEP * (now / HOLDS.till) : 0;
    const out: (SVGElement | null)[] = [bed([[x0, TOP], [x0 + w, TOP]], [[x0, TOP + DEEP], [x0 + w, TOP + DEEP]], kind === 'gravel' ? '#dccba6' : FILL.till, kind === 'gravel' ? 3 : 8)];
    // Stones with wide gaps, or fine grains packed close.
    const rng = makeRng(kind === 'gravel' ? 5 : 9);
    if (kind === 'gravel') for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) out.push(svg('ellipse', { cx: (x0 + 12 + c * 20 + (r % 2) * 8 - (r % 2 && c === 8 ? 8 : 0)).toFixed(1), cy: TOP + 12 + r * 17, rx: (6 + rng() * 2.6).toFixed(1), ry: (5 + rng() * 2).toFixed(1), fill: rng() > 0.5 ? '#a9977a' : '#8f8676' }));
    else for (let k = 0; k < 260; k++) out.push(svg('circle', { cx: (x0 + 3 + rng() * (w - 6)).toFixed(1), cy: (TOP + 6 + rng() * (DEEP - 9)).toFixed(1), r: (0.8 + rng() * 1.5).toFixed(1), fill: rng() > 0.5 ? '#6f675c' : '#c2b9a8' }));
    // Water left, drawn to one scale in both: the till holds more than three times as much.
    if (wet > 0) out.push(svg('rect', { x: x0, y: TOP + DEEP - wet, width: w, height: wet, fill: COL.water, opacity: 0.5 }), line(x0, TOP + DEEP - wet, x0 + w, TOP + DEEP - wet, BLUE, 2));
    const cx = x0 + 140;
    const tree = svg('g', { transform: wilted ? `rotate(14 ${cx} ${TOP})` : '' }, line(cx, TOP + 1, cx, 32, '#5a4632', 2.4),
      ...[0, 1, 2].map((k) => svg('polygon', { points: `${cx - 17 + k * 4},${76 - k * 14} ${cx},${50 - k * 14} ${cx + 17 - k * 4},${76 - k * 14}`, fill: wilted ? '#b08a55' : '#3f6b45' })));
    out.push(
      svg('path', { d: `M${cx},${TOP} q-4,18 -16,30 M${cx},${TOP} q2,22 0,44 M${cx},${TOP} q5,16 16,26`, fill: 'none', stroke: '#5a4632', 'stroke-width': 1.8, 'stroke-linecap': 'round' }), tree,
      line(x0, TOP, x0 + w, TOP, INK, 1.6),
      LOOK.ink(x0, 24, kind === 'gravel' ? 'Outwash gravel' : 'Till', { as: 'title' }),
      LOOK.soft(x0, 40, kind === 'gravel' ? 'the prairie' : 'the forest'),
      kind === 'till' ? LOOK.soft(x0, 54, 'around it') : null,
      isOpen() ? LOOK.ink(x0, TOP + DEEP + 17, wilted ? `${Math.round(now)} of ${full} mm left: it wilts` : `${Math.round(now)} of ${full} mm left`, { color: wilted ? LOOK.deep(COL.bad) : BLUE }) : LOOK.soft(x0, TOP + DEEP + 17, 'the top 60 cm'),
    );
    return out;
  };
  const run = (kind: 'gravel' | 'till', to: number) => Array.from({ length: to + 1 }, (_, d) => [d, left(kind, d)] as const);
  const paint = () => {
    const [gx, gy] = [chart.X(day), left('gravel', day)];
    redraw(g, ...column(10, 'gravel'), ...column(208, 'till'), line(0, 212, W, 212, INK, 1.2), ...chart.ground, ...(isOpen() ? [
      chart.curve(run('till', day), LOOK.deep('#7a6a55')), chart.curve(run('gravel', day), LOOK.deep(COL.young)),
      chart.dot(day, left('till', day), '#7a6a55', 5), chart.dot(day, gy, COL.young, 5),
      // Named beside the ends of the lines, or above each other once the two lines meet.
      LOOK.ink(gx + 9, Math.min(chart.Y(left('till', day)) + 4, chart.Y(gy) - 18), 'till'), LOOK.ink(gx + 9, chart.Y(gy) - 5, 'gravel'),
      LOOK.ink(388, 238, `${day} ${day === 1 ? 'day' : 'days'} without rain`, { anchor: 'end' }),
    ] : []));
    if (!isOpen()) return;
    const gDry = HOLDS.gravel - PER_DAY * day < 0.15 * HOLDS.gravel;
    const tDry = HOLDS.till - PER_DAY * day < 0.15 * HOLDS.till;
    f.readout.textContent = day === 0
      ? 'Both soils are full after the last rain. Let the dry summer go on.'
      : !gDry
        ? `${day} dry days. Water drains straight through the big pores of the gravel, and what clings to the stones goes fast; the fine-grained till holds far more.`
        : !tDry
          ? `${day} dry days. The gravel has nothing left for a young fir's roots, and the seedling wilts. In the till, the seedling still has water. A few rainless weeks each summer are enough to keep firs off the gravel.`
          : `${day} dry days. Even the till is dry now; older trees with deep roots would still reach water.`;
    if (gDry && !tDry && t.goal === 'dried') t.done();
  };
  const ds = slider('Days without rain', 0, 35, 1, 0, (v) => `${v}`, (v) => { day = v; paint(); }, 'heat');
  isOpen = guessFirst(t, f, {
    ask: 'A young Douglas fir grows on each soil. After a few rainless weeks of summer, which one runs out of water first? Guess first.',
    options: ['The one on outwash gravel', 'The one on till', 'Both at once'],
    answer: 0, reveal: 'done',
    sliders: [ds],
    after: () => paint(),
  });
  f.controls.append(player(ds, ctx, { seconds: 10 }).node, ds.node);
  paint();
  return f.node;
});

// ---- W5: a trench across a fault scarp --------------------------------------------------------

interface Step { when: string; quake?: boolean; layer?: { name: string; px: number; fill: string } }
/** A made-up history, simplified from the kind of trench logs dug across the faults of the Puget Lowland. */
export const TRENCH_STEPS: readonly Step[] = [
  { when: '16,000 years ago', layer: { name: 'outwash gravel', px: 40, fill: '#cdb27a' } },
  { when: '12,000 years ago', layer: { name: 'pond silt', px: 26, fill: '#a7a2c2' } },
  { when: 'about 10,000 years ago', quake: true },
  { when: '8,000 years ago', layer: { name: 'peaty soil', px: 22, fill: '#6e5a45' } },
  { when: 'about 6,000 years ago', quake: true },
  { when: '5,000 years ago', layer: { name: 'sand', px: 24, fill: '#e3c98f' } },
  { when: 'about 3,000 years ago', quake: true },
  { when: 'since then', layer: { name: 'topsoil', px: 18, fill: '#8a7354' } },
];
export const TRENCH_QUAKES = TRENCH_STEPS.filter((s) => s.quake).length;
const STEP_PX = 14;

// What it is for: counting earthquakes by which layers each one broke. How far
// each layer has been lifted is written on it, so the steps can be counted.
export const trenchFigure = figure(['counted'], (ctx, t) => {
  const H = 262;
  const f = LOOK.frame(W, H, 5);
  f.svg.setAttribute('aria-label', 'The wall of a trench cut across a fault. Layers of gravel, silt, peaty soil, sand and topsoil lie on both sides; the older ones stand higher on the left, by a step for each earthquake since they were laid down.');
  const g = svg('g');
  f.svg.append(g);
  let n = 0;
  let isOpen: () => boolean = () => false;
  const paint = () => {
    const upTo = isOpen() ? n : TRENCH_STEPS.length - 1;
    const [X0, FX, X1] = [12, 206, 388];
    const BASE = 236;
    // Each layer: base and top on the left (raised) and right sides, and the earthquakes it has been through.
    const layers: { name: string; fill: string; lb: number; lt: number; rb: number; rt: number; hit: number }[] = [];
    let L = 0;
    let R = 0;
    for (let i = 0; i <= upTo; i++) {
      const s = TRENCH_STEPS[i];
      if (s.quake) {
        for (const l of layers) {
          l.lb += STEP_PX;
          l.lt += STEP_PX;
          l.hit++;
        }
        L += STEP_PX;
      } else if (s.layer) {
        const top = Math.max(L, R) + s.layer.px;
        layers.push({ name: s.layer.name, fill: s.layer.fill, lb: L, lt: top, rb: R, rt: top, hit: 0 });
        L = top;
        R = top;
      }
    }
    const y = (h: number) => BASE - h;
    const parts: (SVGElement | null)[] = [];
    // From the top down, so each layer's brushed edge lies over the one above it. The lowest goes on down out of sight.
    layers.slice().reverse().forEach((l, k) => {
      const lowest = k === layers.length - 1;
      const seed = l.name.length + 3;
      parts.push(bed([[X0, y(l.lt)], [FX, y(l.lt)]], [[X0, lowest ? BASE : y(l.lb)], [FX, lowest ? BASE : y(l.lb)]], l.fill, seed));
      parts.push(bed([[FX, y(l.rt)], [X1, y(l.rt)]], [[FX, y(l.rb)], [X1, y(l.rb)]], l.fill, seed + 1));
      const color = l.fill === '#6e5a45' || l.fill === '#8a7354' ? '#fff8ea' : INK;
      parts.push(LOOK.ink(FX + 12, y((l.rt + l.rb) / 2) + 4, l.name, { color }));
      if (isOpen()) parts.push(LOOK.soft(X0 + 8, (y(l.lt) + (lowest ? BASE : y(l.lb))) / 2 + 4, l.hit === 0 ? 'not lifted' : l.hit === 1 ? 'lifted once' : `lifted ${l.hit} steps`, { color }));
    });
    const top = Math.max(L, R);
    const broken = layers.filter((l) => l.hit > 0).pop();
    const RED = LOOK.deep(COL.heat);
    const shaking = isOpen() && !!TRENCH_STEPS[upTo].quake;
    parts.push(
      // The fault stops at the first layer it has not broken.
      line(FX, BASE + 4, FX, broken ? y(broken.lt) - (shaking ? 6 : 0) : y(0), '#fff4dc', shaking ? 7 : 4.4),
      line(FX, BASE + 4, FX, broken ? y(broken.lt) - (shaking ? 6 : 0) : y(0), RED, shaking ? 3.4 : 2.4),
      LOOK.ink(FX, BASE + 18, 'fault', { anchor: 'middle', color: RED }),
      LOOK.ink(X0, 24, isOpen() ? TRENCH_STEPS[upTo].when.replace(/^./, (c) => c.toUpperCase()) : 'The trench wall today', { as: 'title' }),
      shaking ? LOOK.ink(X1, 24, 'earthquake: up one step', { anchor: 'end', color: RED }) : null,
      shaking ? pointer(X0 + 150, y(top) - 5, X0 + 150, y(top) - 28, RED, 2.4) : null,
      LOOK.soft(X0, BASE + 18, 'raised side'), LOOK.soft(X1, BASE + 18, 'lower side', { anchor: 'end' }),
    );
    redraw(g, ...parts);
    if (!isOpen()) return;
    const s = TRENCH_STEPS[upTo];
    const quakes = TRENCH_STEPS.slice(0, upTo + 1).filter((q) => q.quake).length;
    f.readout.textContent = s.quake
      ? `An earthquake. The fault slips about a meter, and every layer that exists now is broken and lifted on the left. ${quakes} so far.`
      : `${s.layer!.name.replace(/^./, (c) => c.toUpperCase())} spreads across the ground, filling the low side first. ${quakes === 0 ? 'Nothing is broken yet.' : `It lies across the fault unbroken, so it is younger than earthquake ${quakes}.`}`;
    if (upTo === TRENCH_STEPS.length - 1) {
      f.readout.textContent = `The gravel at the bottom is lifted ${TRENCH_QUAKES} steps, the sand only one, and the topsoil none: ${TRENCH_QUAKES} earthquakes, each dated by the youngest layer it broke and the oldest one it did not.`;
      if (t.goal === 'counted') t.done();
    }
  };
  const ns = slider('Step', 0, TRENCH_STEPS.length - 1, 1, 0, (v) => TRENCH_STEPS[v].when, (v) => { n = v; paint(); }, 'old');
  isOpen = guessFirst(t, f, {
    ask: 'This is a trench wall cut across a small scarp, simplified. Each earthquake on the fault lifts the left side about a metre. How many earthquakes broke these layers? Guess first, then replay the history.',
    options: ['Two', 'Three', 'Four'],
    answer: 1, reveal: 'done',
    sliders: [ns],
    after: () => paint(),
  });
  f.controls.append(player(ns, ctx, { seconds: 12 }).node, ns.node);
  paint();
  return f.node;
});
