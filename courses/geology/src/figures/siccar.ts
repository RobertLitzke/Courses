// Lesson 7, The rock at Siccar Point: an unconformity built up stage by stage,
// with the time each stage takes at the rates rock is laid down and worn away;
// the rock cycle that ties the lessons so far together is a loop block in the
// lesson's JSON (didactics/live-charts).

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { COL, figure, guessFirst, player, slider } from './kit';
import { mix } from '../../../../models/diagram-art/src/paint';
import { bed, deep, INK, LOOK, SOFT } from './look';

// What it is for: adding up the rock laid down and worn away, dividing by how
// fast that goes on today, and seeing that no reasonable speed gets the answer
// anywhere near 6,000 years. So the section stands over a scale of years, and
// the second slider moves the mark on it.
const W = 400;
const SEA = 98;
const FLOOR = 233;
/** The foot of the section, the years' axis under it, and the foot of the drawing. */
const H = 236;
const AXIS = 279;
const END = 304;

// Kilometres of rock in each stage, roughly as at Siccar Point.
const GREY_KM = 4;
const WORN_KM = 5;
const RED_KM = 1;
const LAST_KM = 1;

/** Short names for the head of the drawing, and what each stage does. */
const NAMES = ['An empty sea floor', '1. Grey beds laid down', '2. Squeezed and pushed up', '3. Worn down to a plain', '4. Red sand on top', '5. Tipped, and cut by the sea'];
const STAGES = [
  'grey sand and mud pile up on the sea floor',
  'the pile is squeezed on end and pushed up into mountains',
  'the mountains are worn down to a plain',
  'rivers spread red sand and pebbles over the plain',
  'the whole pile is tipped gently and worn down to today’s coast',
];

let clipCount = 0;

const ease = (x: number) => Math.max(0, Math.min(1, x));

/** Years for `km` of rock at `mmPerYear`, said in words. */
function sayYears(years: number): string {
  if (years >= 1e9) return `${(years / 1e9).toFixed(1)} billion years`;
  if (years >= 1e6) return `${years >= 1e7 ? Math.round(years / 1e6) : (years / 1e6).toFixed(1)} million years`;
  if (years >= 1e3) return `${Math.round(years / 1e3).toLocaleString('en')} thousand years`;
  return `${Math.round(years)} years`;
}

/** The mountain profile pushed up in stage 2, as heights above the base line at x. */
const ridge = (x: number) => 52 * Math.exp(-(((x - 210) / 95) ** 2)) + 18 * Math.exp(-(((x - 90) / 50) ** 2));

// The squeeze folds the grey beds rather than turning them as one block: a
// train of tight upright folds whose limbs end up about 80 degrees from flat,
// the beds thickened as the pile shortens. Rounded hinges, straight limbs.
const FOLD_WAVE = 100; // px from one arch to the next
const FOLD_LIMB = 80; // degrees
const FOLD_AMP = (Math.tan((FOLD_LIMB * Math.PI) / 180) * FOLD_WAVE) / (4 * 0.98);
const fold = (x: number) => (2 / Math.PI) * Math.asin(0.98 * Math.sin((2 * Math.PI * (x - 10)) / FOLD_WAVE));
const BED = 9; // a grey bed's thickness before the squeeze
const BED_SQUEEZED = 40; // its height measured straight up afterwards (about 7 px across a steep limb)

// The red sandstone at Siccar Point dips gently out to sea; stage 5 tips the
// whole pile that way (the sea is on the right) about the foot of today's cliff.
const TIP = 12; // degrees
const CLIFF = 206;

type Line = [number, number][];
const GREY = ['#8a949c', '#a4adb2'] as const;
const RED = ['#ab5236', '#c06a47'] as const;

/** Where `years` falls along the scale, which runs from a thousand to three billion, ten times longer at each step. */
const yearX = (years: number) => 24 + (352 * (Math.log10(Math.max(1000, years)) - 3)) / 6.5;

export const unconformityFigure = figure(['story'], (ctx, t) => {
  const f = LOOK.frame(W, END, 4);
  f.svg.setAttribute('aria-label', 'A section through the rock at Siccar Point, changing from a sea floor to today\u2019s cliff, over a scale of years on which a mark shows how long the rock laid down and worn away so far would take.');
  const id = `unc${++clipCount}`;
  const defs = svg('defs');
  const g = svg('g');
  f.svg.append(defs, g);
  let s = 0;
  let rate = -1; // log10 mm per year

  const rng = makeRng(6);
  const pebbles = Array.from({ length: 34 }, () => ({ x: 12 + rng() * 376, dy: rng() * 6, r: 1.3 + rng() * 1.6, turn: rng() * 3 }));

  const paint = () => {
    const a = ease(s); // grey pile builds
    const b = ease(s - 1); // squeeze and uplift
    const c = ease(s - 2); // erosion
    const d = ease(s - 3); // red beds
    const e = ease(s - 4); // tilt and wear
    const greyTop = FLOOR - 80 * a; // flat top of the grey pile while it builds
    const plain = SEA - 2; // the worn-down plain, just above sea level: the red sand is river-laid
    // The grey rock's upper surface: flat, then pushed up, then worn to the plain.
    const raised = (x: number) => greyTop - b * (greyTop - (SEA - 4) + ridge(x));
    const greySurface = (x: number) => raised(x) + c * (plain - raised(x));
    const across = (y: (x: number) => number, from = -80, to = W + 80, step = 8): Line => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => [from + i * step, y(from + i * step)]);
    const said = (l: Line) => l.map(([x, y]) => `${x},${y.toFixed(1)}`).join(' ');
    // Wider and deeper than the panel, so no corner shows when stage 5 tips it.
    const greyPoly = `-80,${H + 120} ${said(across(greySurface))} ${W + 80},${H + 120}`;
    const redTop = plain - 46 * d;
    // Today's ground, cut after the tip: the land, a cliff, and the shore platform under the sea.
    const cut = (y: number) => SEA - 130 + (y - SEA + 130) * e;
    const today: Line = [[0, cut(SEA - 30)], [90, cut(SEA - 33)], [170, cut(SEA - 27)], [CLIFF - 10, cut(SEA - 24)], [CLIFF, cut(SEA + 3)], [W, cut(SEA + 12)]];
    defs.replaceChildren(
      svg('clipPath', { id: `${id}g` }, svg('polygon', { points: greyPoly })),
      svg('clipPath', { id: `${id}r` }, svg('rect', { x: -60, y: redTop, width: W + 120, height: Math.max(0, plain - redTop) })),
      svg('clipPath', { id: `${id}n` }, svg('polygon', { points: `0,${H} ${said(today)} ${W},${H}` })),
    );
    // Grey beds: flat, then folded as they are squeezed.
    const amp = FOLD_AMP * b;
    const thick = BED + (BED_SQUEEZED - BED) * b;
    const edge = (k: number): Line => across((x) => FLOOR - k * thick - amp * fold(x), -80, W + 80, b > 0 ? 2 : 24);
    const grey: SVGElement[] = [];
    const k0 = Math.floor((FLOOR - H - amp - 140) / thick);
    const k1 = Math.ceil((FLOOR + amp - (b > 0 ? 0 : greyTop - 12)) / thick);
    for (let k = k0, base = edge(k0); k < k1; k++) {
      const top = edge(k + 1);
      grey.push(bed(top, base, GREY[((k % 2) + 2) % 2 ? 0 : 1], k + 40, 0.75));
      base = top;
    }
    const red: SVGElement[] = [];
    for (let k = 7; k >= 0; k--) red.push(bed([[-60, plain - (k + 1) * 6], [W + 60, plain - (k + 1) * 6]], [[-60, plain - k * 6], [W + 60, plain - k * 6]], RED[k % 2], k + 3, 0.55));
    // Broken bits of the grey rock in the foot of the red.
    for (const p of pebbles) red.push(svg('path', { d: `M${-p.r * 1.3},${p.r * 0.6} L${-p.r * 0.3},${-p.r} L${p.r * 1.3},${-p.r * 0.2} L${p.r * 0.5},${p.r}Z`, transform: `translate(${p.x} ${plain - 2.4 - p.dy}) rotate(${(p.turn * 60).toFixed(0)})`, fill: '#c3cace' }));
    // Tipped as one, then cut to today's ground (the cut is not tipped).
    const tip = TIP * e;
    const rock = svg('g', { 'clip-path': `url(#${id}n)` }, svg('g', { transform: `rotate(${tip} ${CLIFF} ${plain})` },
      svg('g', { 'clip-path': `url(#${id}g)` }, ...grey), svg('g', { 'clip-path': `url(#${id}r)` }, ...red),
      line(-60, plain, W + 60, plain, '#fff0d8', d > 0 ? 3.4 : 0),
      line(-60, plain, W + 60, plain, COL.heat, d > 0 ? 2 : 0, { 'stroke-dasharray': '6 3' })));
    const uncY = (x: number) => plain + (x - CLIFF) * Math.tan((tip * Math.PI) / 180);
    const wet = (x: number, alpha: number) => svg('g', {},
      svg('rect', { x, y: SEA, width: W - x, height: H - SEA, fill: mix(COL.water, '#cfdcd2', 0.42), opacity: alpha }),
      svg('rect', { x, y: SEA, width: W - x, height: 7, fill: COL.water, opacity: alpha * 0.4 }));
    // Time taken so far at this rate: kilometres laid down or worn away.
    const mm = 10 ** rate;
    const km = GREY_KM * a + WORN_KM * c + RED_KM * d + LAST_KM * e;
    const years = (km * 1e6) / mm;
    const stage = Math.min(5, Math.ceil(s));
    redraw(g,
      s < 1 ? wet(0, 0.7) : s < 2 ? wet(0, 0.7 * (1 - 0.8 * b)) : null,
      e > 0 ? wet(CLIFF, 0.7 * e) : null,
      rock,
      b > 0 && b >= 1 && c > 0 && d < 1 ? svg('polyline', { points: said(across(raised, 0, W)), fill: 'none', stroke: SOFT, 'stroke-width': 1.2, 'stroke-dasharray': '4 4', opacity: 1 - d }) : null,
      c > 0.4 && d < 0.4 ? LOOK.soft(214, SEA - 20, 'worn away', { anchor: 'middle', color: INK }) : null,
      s < 1.7 || e > 0.6 ? line(0, SEA, W, SEA, deep('water'), 1, { 'stroke-dasharray': '2 3' }) : null,
      s < 1.7 || e > 0.6 ? LOOK.soft(W - 10, SEA - 6, 'sea level', { anchor: 'end', color: deep('water') }) : null,
      LOOK.ink(12, 24, NAMES[stage], { as: 'title' }),
      a > 0.4 && b < 0.3 ? LOOK.ink(12, H - 9, 'grey sand and mud', { edge: GREY[1] }) : null,
      b >= 0.3 ? LOOK.ink(12, H - 9, 'grey beds, folded on end', { edge: GREY[1] }) : null,
      d > 0.45 ? LOOK.ink(e > 0.4 ? 100 : 12, e > 0.4 ? SEA - 42 : redTop + 17, 'red sandstone', { color: e > 0.4 ? deep('heat') : '#fff3e0' }) : null,
      ...(d > 0.45 ? LOOK.tag([e > 0.4 ? 330 : 300, uncY(e > 0.4 ? 330 : 300)], [e > 0.4 ? 336 : 300, uncY(330) + 38], 'the unconformity', [], { anchor: 'middle' }) : []),
      scale(km, years),
    );
    if (s <= 0) f.readout.textContent = 'A sea floor, some time in the distant past. Move time forward.';
    else {
      const speed = `${mm < 0.1 ? mm.toFixed(2) : mm < 1 ? mm.toFixed(1) : Math.round(mm)} mm a year`;
      const so = stage === 5 && e >= 1 ? 'In all' : 'So far';
      f.readout.textContent = `Stage ${stage}: ${STAGES[stage - 1]}. ${so}, ${km.toFixed(1)} km of rock laid down or worn away: at ${speed}, ${sayYears(years)}.${stage === 2 ? ' The squeezing is extra.' : e >= 1 && rate > 0.9 ? ' Far more than 6,000.' : ''}`;
    }
    if (s >= 5 && t.goal === 'story') t.done();
  };

  /** The years' scale: a mark for this rate, a pale band for every rate the slider reaches. */
  const scale = (km: number, years: number): SVGElement => {
    const x = yearX(years);
    const at = Math.max(70, Math.min(W - 78, x));
    const marks = [
      svg('rect', { y: H, width: W, height: END - H, fill: LOOK.paper[1] }),
      line(0, H, W, H, INK, 1.2),
      km > 0 ? svg('rect', { x: yearX(km * 1e5), y: AXIS - 9, width: yearX(km * 1e8) - yearX(km * 1e5), height: 9, fill: COL.old, opacity: 0.22 }) : null,
      line(16, AXIS, W - 12, AXIS, INK, 1.2),
      ...[[1e3, 'a thousand'], [1e6, 'a million'], [1e9, 'a billion years']].flatMap(([v, name]) => [
        line(yearX(v as number), AXIS, yearX(v as number), AXIS + 5, INK, 1.2),
        LOOK.soft(v === 1e3 ? 12 : yearX(v as number), AXIS + 18, name as string, { anchor: v === 1e3 ? 'start' : 'middle' })]),
      line(yearX(6000), AXIS - 8, yearX(6000), AXIS + 5, INK, 1.6),
      LOOK.ink(yearX(6000) - 14, AXIS - 14, '6,000 years'),
      km > 0 ? svg('path', { d: `M${x},${AXIS - 1} l-6,-10 h12Z`, fill: COL.old }) : null,
      km > 0 ? LOOK.ink(Math.max(190, at), AXIS - 16, sayYears(years), { anchor: 'middle', color: deep('old') }) : null,
    ];
    return svg('g', {}, ...marks.filter((m) => m !== null));
  };

  const time = slider('Time', 0, 5, 0.05, 0, (v) => (v <= 0 ? 'start' : v >= 5 ? 'today' : `stage ${Math.ceil(v)}`), (v) => { s = v; paint(); }, 'old');
  const pace = slider('Laid down or worn away', -2, 1, 0.05, rate, (v) => `${(10 ** v < 0.1 ? (10 ** v).toFixed(2) : 10 ** v < 1 ? (10 ** v).toFixed(1) : Math.round(10 ** v))} mm a year`, (v) => { rate = v; paint(); }, 'heat');
  f.controls.append(player(time, ctx).node, time.node, pace.node);
  paint();
  guessFirst(t, f, {
    ask: 'At Siccar Point, grey beds stand on end under flat-lying red sandstone. How long do you think it took to make that arrangement? Guess first.',
    options: ['About 6,000 years', 'A few hundred thousand years', 'Tens of millions of years'],
    answer: 2, reveal: 'done',
    sliders: [time, pace],
    after: (guess) => {
      paint();
      f.readout.textContent = `You guessed ${['about 6,000 years', 'a few hundred thousand years', 'tens of millions of years'][guess]}. Move time forward, and set the rate at which rock piles up and wears away: a tenth of a millimetre a year is typical today.`;
    },
  });
  return f.node;
});
