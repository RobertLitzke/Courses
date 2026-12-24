// Lesson 2, A desert turned to stone: moving water and wind sort grains by
// size, and a dune that marches downwind leaves sloping layers behind it.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { segmented } from 'didactics/ui';
import { makeRng, oneOf } from 'didactics/rng';
import { blend } from '../../../../models/diagram-art/src/tone';
import { choices, COL, figure, lock, lockIn, player, slider, startRng, tellCard } from './kit';
import { bed, INK, LOOK, SOFT } from './look';
import { arrow, FILL, said } from './pieces';

const W = 400;

// ---- Sorting by speed --------------------------------------------------------------

type State = 'stays' | 'rolls' | 'carried';

interface Grain {
  name: string;
  /** Diameter in millimetres. */
  mm: number;
  color: string;
  /** Speeds (m/s) at which it starts to roll or hop along the bed, and at which the flow holds it up; Infinity for never. */
  water: [number, number];
  wind: [number, number];
}

// Rough thresholds for a beginner's picture: water speed near the bed, wind
// speed a metre up. Clay's stickiness (which makes a dried mud bed hard to
// pick up again) is left out: here it is loose grains settling or not.
const GRAINS: Grain[] = [
  { name: 'Clay', mm: 0.002, color: '#9c7b6a', water: [0, 0.01], wind: [6, 6] },
  { name: 'Silt', mm: 0.03, color: '#b49a7e', water: [0.02, 0.05], wind: [6, 6] },
  { name: 'Fine sand', mm: 0.2, color: COL.sand, water: [0.2, 1.2], wind: [5, Infinity] },
  { name: 'Coarse sand', mm: 1, color: '#c08a3a', water: [0.35, Infinity], wind: [10, Infinity] },
  { name: 'Gravel', mm: 10, color: '#8f8a80', water: [1, Infinity], wind: [Infinity, Infinity] },
  { name: 'Cobble', mm: 100, color: '#6f6a62', water: [3, Infinity], wind: [Infinity, Infinity] },
];

const stateOf = (g: Grain, medium: 'water' | 'wind', speed: number): State => {
  const [roll, carry] = g[medium];
  return speed >= carry ? 'carried' : speed >= roll ? 'rolls' : 'stays';
};

const sayMm = (mm: number) => (mm < 0.01 ? `${mm * 1000} µm` : mm < 1 ? `${mm} mm` : `${mm} mm`);

/** Where the grains that settle lie in the bed: the same places whatever the speed. */
const BED_GRAINS = (() => {
  const rng = makeRng(12);
  return Array.from({ length: 330 }, () => ({ x: rng() * W, y: rng() ** 0.8, pick: rng(), k: 0.75 + rng() * 0.5 }));
})();
/** Size on the page grows with the log of the size, so clay and cobbles both show. */
const across = (mm: number) => 1.8 + Math.log10(mm / 0.002) * 2.5;

// What it is for: working out that a flow keeps the small grains moving and
// drops the large ones, so its speed picks what the bed is made of. So the bed
// under the flow is drawn from what a slowing flow drops at that speed.
export const sortFigure = figure(['sand-bed'], (_ctx, t) => {
  const FLOOR = 142;
  const END = 266;
  const f = LOOK.frame(W, END, 4);
  f.svg.setAttribute('aria-label', 'Six grains side by side in a flow from left to right: clay, silt, fine sand, coarse sand, gravel and a cobble. Each one is carried in the flow, rolls along the bed, or stays put, depending on the speed. Under them is the bed that builds up from the grains that stay.');
  const g = svg('g');
  f.svg.append(g);
  let medium: 'water' | 'wind' = 'water';
  let water = 0.5;
  let wind = 8;
  const paint = () => {
    const speed = medium === 'water' ? water : wind;
    const states = GRAINS.map((gr) => stateOf(gr, medium, speed));
    const col = (i: number) => 33 + i * 66.8;
    const fluid = LOOK.deep(medium === 'water' ? COL.water : COL.wind);
    // What a slowing flow drops at this speed: the smallest grains that stay. Bigger ones dropped out before they got here.
    const stay = GRAINS.filter((_, i) => states[i] === 'stays');
    const settled = stay.length === GRAINS.length || medium === 'wind' ? stay : stay.filter((x) => x === stay[0] || (stay[0].name === 'Fine sand' && x.name === 'Coarse sand'));
    const pace = medium === 'water' ? 18 + Math.min(1, speed / 4) * 72 : 18 + (speed / 30) * 72;
    const parts: (SVGElement | null)[] = [
      svg('rect', { x: 0, y: 34, width: W, height: FLOOR - 34, fill: medium === 'water' ? FILL.water : blend(COL.wind, '#f6ecda', 0.82) }),
      LOOK.ink(12, 24, medium === 'water' ? 'River' : 'Wind', { as: 'title' }),
      speed > 0 ? arrow(66, 19, 66 + pace, 19, fluid, 3) : null,
      speed > 0 ? LOOK.ink(76 + pace, 24, `${medium === 'water' ? speed.toFixed(2) : speed} m/s`, { color: fluid }) : null,
    ];
    // The bed: grains of each size that settles, or bare rock when none does.
    parts.push(svg('rect', { y: FLOOR, width: W, height: 48, fill: settled.length ? blend(settled[0].color, '#fff4dc', 0.35) : FILL.rock }));
    if (settled.length) for (const p of BED_GRAINS) {
      const gr = settled[Math.floor(p.pick * settled.length)];
      const r = Math.min(7, across(gr.mm) * 0.62) * p.k;
      parts.push(svg('circle', { cx: p.x.toFixed(1), cy: (FLOOR + r + p.y * (46 - 2 * r)).toFixed(1), r: r.toFixed(1), fill: gr.color, stroke: blend(gr.color, INK, 0.35), 'stroke-width': 0.6 }));
    }
    parts.push(line(0, FLOOR, W, FLOOR, INK, 1.6), svg('rect', { y: FLOOR + 48, width: W, height: END - FLOOR - 48, fill: LOOK.paper[1] }), line(0, FLOOR + 48, W, FLOOR + 48, INK, 0.8));
    const made = !settled.length ? 'nothing settles' : settled.length === GRAINS.length ? 'mud, sand and stones' : settled[0].name === 'Fine sand' && medium === 'water' ? 'clean sand' : settled.map((x) => x.name.toLowerCase()).join(' and ');
    const tag = `the bed here: ${made}`;
    parts.push(svg('rect', { x: 8, y: FLOOR + 14, width: tag.length * 6.7 + 10, height: 20, rx: 4, fill: '#fff8ea', opacity: 0.92 }), LOOK.ink(14, FLOOR + 28, tag));
    GRAINS.forEach((gr, i) => {
      const x = col(i);
      const r = across(gr.mm);
      const st = states[i];
      const y = st === 'carried' ? 62 + (i % 2) * 24 : FLOOR - r - (st === 'rolls' ? 4 : 0);
      if (st === 'rolls') parts.push(svg('path', { d: `M${x - 24},${FLOOR - r}q12,-16 24,-4`, fill: 'none', stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '3 3' }));
      parts.push(svg('circle', { cx: x, cy: y, r, fill: gr.color, stroke: INK, 'stroke-width': 1 }));
      if (st !== 'stays') parts.push(arrow(x + r + 3, y, x + r + (st === 'carried' ? 28 : 17), y, st === 'carried' ? fluid : INK, st === 'carried' ? 2.4 : 1.8));
      parts.push(
        ...gr.name.split(' ').reverse().map((word, k) => LOOK.ink(x, FLOOR + 81 - k * 14, word, { anchor: 'middle' })),
        LOOK.soft(x, FLOOR + 97, sayMm(gr.mm), { anchor: 'middle' }),
        LOOK.ink(x, FLOOR + 115, st === 'stays' ? 'settles' : st === 'rolls' ? 'rolls' : 'carried', { anchor: 'middle', color: st === 'carried' ? fluid : INK }),
      );
    });
    redraw(g, ...parts);
    const stays = GRAINS.filter((_, i) => states[i] === 'stays').map((gr) => gr.name.toLowerCase());
    const moving = GRAINS.filter((_, i) => states[i] !== 'stays').map((gr) => gr.name.toLowerCase());
    const say = (names: string[]) => names.join(', ').replace(/, ([^,]*)$/, ' and $1');
    const sandOnly = medium === 'water' && states[2] === 'stays' && states[1] === 'carried';
    f.readout.textContent = medium === 'wind' && speed >= 5
      ? `At ${speed} m/s the wind moves ${say(moving)}. It leaves ${say(stays)}. Air is about 800 times less dense than water, so even a gale cannot shift gravel. Wind sorts sand from everything bigger, and blows the dust far away.`
      : stays.length === GRAINS.length
        ? 'Too slow to move anything: every size settles here, mud and all.'
        : sandOnly
          ? `At ${speed} m/s the mud is carried off and the sand settles: this bed will become clean sandstone.`
          : `At ${speed} ${medium === 'water' ? 'm/s' : 'm/s of wind'}, ${stays.length ? `${say(stays)} ${stays.length === 1 ? 'settles' : 'settle'} here` : 'nothing settles here'}; ${say(moving)} ${moving.length === 1 ? 'is' : 'are'} moved on.`;
    if (sandOnly && t.goal === 'sand-bed') t.done();
  };
  const ws = slider('River speed', 0, 4, 0.05, water, (v) => `${v.toFixed(2)} m/s`, (v) => { water = v; paint(); }, 'water');
  const as = slider('Wind speed', 0, 30, 1, wind, (v) => `${v} m/s`, (v) => { wind = v; paint(); }, 'wind');
  const show = () => {
    ws.node.style.display = medium === 'water' ? '' : 'none';
    as.node.style.display = medium === 'wind' ? '' : 'none';
  };
  f.controls.append(
    segmented([{ value: 'water', label: 'River' }, { value: 'wind', label: 'Wind' }] as const, 'water', (v) => { medium = v; show(); paint(); }),
    ws.node,
    as.node,
  );
  show();
  paint();
  return f.node;
});

// ---- A dune on the march ---------------------------------------------------------

const SLIP = Math.tan((32 * Math.PI) / 180);
const STOSS = Math.tan((12 * Math.PI) / 180);

const BASE = 178;
const DUNE = 78;
/** How much of each slope survives under the next dune's scour. */
const KEPT = 40;

/**
 * A dune crossing the drawing from upwind to downwind, laying slip-face beds
 * as it goes. `dir` is +1 for wind from the left. `time` 0 to 1. With `old`,
 * only the beds it left, as they are found in the rock.
 */
function duneScene(dir: 1 | -1, time: number, old: boolean): (SVGElement | null)[] {
  // Everything is worked out for wind from the left, then mirrored.
  const m = (x: number) => (dir === 1 ? x : W - x);
  const flat = (p: [number, number][]) => p.map(([x, y]): [number, number] => [m(x), y]).sort((a, b) => a[0] - b[0]);
  const toe0 = 140;
  const toe = toe0 + 236 * time;
  const crest = toe - DUNE / SLIP;
  const out: (SVGElement | null)[] = [];
  const SAND = '#ecd29a';
  if (!old) {
    const back: [number, number] = [crest - DUNE / STOSS, BASE];
    out.push(svg('polygon', { points: said([[back[0], BASE], [crest, BASE - DUNE], [toe, BASE]].map(([x, y]) => [m(x), y] as const)), fill: SAND }),
      svg('polyline', { points: said([back, [crest, BASE - DUNE], [toe, BASE]].map(([x, y]) => [m(x), y] as const)), fill: 'none', stroke: '#8d6a2a', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }));
  }
  const cut = (x: number) => x - KEPT / SLIP;
  out.push(svg('polygon', { points: said([[cut(toe0), BASE - KEPT], [cut(toe), BASE - KEPT], [toe, BASE], [toe0, BASE]].map(([x, y]) => [m(x), y] as const)), fill: '#cf9b52' }));
  for (let x = toe0; x <= toe - 4; x += 11) out.push(line(m(cut(x)), BASE - KEPT, m(x), BASE, '#fff0d2', 2.6), line(m(cut(x)), BASE - KEPT, m(x), BASE, COL.fossil, 1.3));
  if (toe > toe0 + 4) out.push(line(m(cut(toe0)), BASE - KEPT, m(cut(toe)), BASE - KEPT, INK, 1.6, old ? {} : { 'stroke-dasharray': '5 4' }));
  out.push(bed(flat([[-10, BASE], [W + 10, BASE]]), [[-10, 222], [W + 10, 222]], '#c08d52', 6, 0.9), LOOK.ink(12, BASE + 26, old ? 'older sandstone' : 'older sand'));
  if (!old) {
    out.push(line(m(crest), BASE - DUNE, m(toe), BASE, '#fff4dc', 5.5), line(m(crest), BASE - DUNE, m(toe), BASE, COL.heat, 3));
    const [sx, sy] = [m(crest + (toe - crest) * 0.32) + dir * 8, BASE - DUNE * 0.68];
    out.push(LOOK.soft(m(crest), BASE - DUNE - 9, 'crest', { anchor: 'middle', color: INK }));
    const room = dir === 1 ? W - sx > 92 : sx > 92;
    if (room) out.push(LOOK.ink(sx, sy, 'slip face, 32°', { anchor: dir === 1 ? 'start' : 'end', color: LOOK.deep(COL.heat) }));
    if (time > 0.3) out.push(LOOK.ink(m((cut(toe0) + cut(toe)) / 2), BASE - KEPT - 7, 'cut off here', { anchor: 'middle', edge: SAND }));
  }
  return out;
}

// What it is for: working out that sloping beds dip downwind, because each
// was the slip face of a dune on the march.
export const duneFigure = figure(['built'], (ctx, t) => {
  const f = LOOK.frame(W, 220, 4);
  f.svg.setAttribute('aria-label', 'A dune seen from the side. Sand is blown up its gentle back and slides down its steep front, the slip face. As the dune moves downwind it leaves a stack of sloping beds behind it, all sloping down the way the wind blows.');
  const g = svg('g');
  f.svg.append(g);
  let dir: 1 | -1 = 1;
  let time = 0;
  let open = false;
  // The puzzle's beds slope down to the right (wind from the left); a flash card's may slope either way.
  const was: 1 | -1 = t.card ? oneOf(startRng(t), [1, -1] as const) : 1;
  const answer = was === 1 ? 0 : 1;
  const paint = () => {
    if (!open) {
      // The puzzle: a block of old beds, all sloping down the same way.
      redraw(g, ...duneScene(was, 1, true), LOOK.ink(12, 24, 'Old sandstone', { as: 'title' }), LOOK.ink(12, 44, 'Which way was the wind blowing?', { color: SOFT }),
        LOOK.ink(W / 2, BASE - KEPT - 34, 'worn off flat', { anchor: 'middle' }), line(W / 2, BASE - KEPT - 28, W / 2, BASE - KEPT - 3, INK, 1.3));
      return;
    }
    const [from, to] = dir === 1 ? [62, 142] : [W - 62, W - 142];
    redraw(g, ...duneScene(dir, time, false), LOOK.ink(dir === 1 ? 12 : W - 12, 28, 'Wind', { as: 'title', anchor: dir === 1 ? 'start' : 'end', color: LOOK.deep(COL.wind) }), arrow(from, 23, to, 23, LOOK.deep(COL.wind), 4));
    f.readout.textContent = time < 0.05
      ? 'Wind pushes sand up the gentle back of the dune. Move time on.'
      : `Sand blown over the crest slides down the steep slip face and settles there, in a sloping sheet. As the dune moves ${dir === 1 ? 'right' : 'left'}, it leaves a stack of these sheets behind, all sloping down ${dir === 1 ? 'to the right' : 'to the left'}: downwind.`;
    if (time >= 0.8 && t.goal === 'built') t.done();
  };
  const ts = slider('Time', 0, 100, 1, 0, (v) => `${Math.round(v)}%`, (v) => { time = v / 100; paint(); }, 'young');
  const wind = segmented([{ value: 1, label: 'Wind from the left' }, { value: -1, label: 'From the right' }] as const, 1, (v) => { dir = v as 1 | -1; paint(); });
  wind.style.display = 'none';
  const pick = choices(['From the left', 'From the right'], () => (go.disabled = false));
  const go = lockIn('Lock it in', () => {
    const guess = pick.picked();
    if (guess < 0) return;
    t.keep(guess);
    pick.freeze(true);
    if (t.restored || t.card) tellCard(t, pick.mark(answer));
    else void t.promise.then(() => pick.mark(answer));
    go.remove();
    lock([ts], false);
    wind.style.display = '';
    open = true;
    paint();
    f.readout.textContent = `You guessed the wind came from the ${guess === 0 ? 'left' : 'right'}. Now build a dune's beds and see which way they slope.`;
  });
  go.disabled = true;
  lock([ts], true);
  f.controls.append(pick.node, go, wind, player(ts, ctx).node, ts.node);
  paint();
  f.readout.textContent = `These beds in old sandstone all slope down to the ${was === 1 ? 'right' : 'left'}. They were laid by a dune. Guess which way the wind blew.`;
  if (typeof t.kept === 'number' && !t.card) {
    pick.pick(t.kept);
    go.click();
  }
  return f.node;
}, {
  card: {
    front: 'Beds in an old dune sandstone all slope down one way. Which way did the wind blow? Guess, then build a dune.',
    back: 'From the side the beds slope away from: sand blown over the crest slides down the downwind slip face, so the beds dip the way the wind was going.',
  },
});
