// Lesson 15, The plant in the cupboard: a year of day length with a
// short-day and a long-day plant and a flash of light at midnight; lettuce
// seeds under red and far-red flashes; and seedlings under a canopy.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { words } from '../../../../models/diagram-art/src/type';
import { button, COL, figure, guessFirst, pick, slider, toggles } from './kit';
import { INK, LOOK } from './look';
import { bar, blade, leaf, lines, shape, soil, stem } from './plate';

const W = 400;

/** Hours from sunrise to sunset on day `d` of the year (0 = 1 January) at `lat` degrees north. */
export function dayLength(lat: number, d: number): number {
  const decl = (23.44 * Math.PI) / 180 * Math.sin((2 * Math.PI * (284 + d + 1)) / 365);
  const phi = (lat * Math.PI) / 180;
  // Sunrise and sunset counted when the sun's top edge meets the horizon, bent up by the air: 0.83° below it.
  const h0 = (-0.833 * Math.PI) / 180;
  const x = (Math.sin(h0) - Math.sin(phi) * Math.sin(decl)) / (Math.cos(phi) * Math.cos(decl));
  if (x <= -1) return 24;
  if (x >= 1) return 0;
  return (2 * Math.acos(x) * 180) / Math.PI / 15;
}

/** The longest unbroken dark period in a night of `night` hours, with or without a flash at midnight. */
export const longestDark = (night: number, flash: boolean) => (flash ? night / 2 : night);

/** A short-day plant flowers once its longest dark period passes 12.5 hours; a long-day plant once it falls below 10. */
export const SHORT_DAY_NIGHT = 12.5;
export const LONG_DAY_NIGHT = 10;

export function flowering(lat: number, flash: boolean): { shortDay: boolean[]; longDay: boolean[] } {
  const shortDay: boolean[] = [];
  const longDay: boolean[] = [];
  for (let d = 0; d < 365; d++) {
    const dark = longestDark(24 - dayLength(lat, d), flash);
    shortDay.push(dark >= SHORT_DAY_NIGHT);
    longDay.push(dark <= LONG_DAY_NIGHT);
  }
  return { shortDay, longDay };
}

const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

/** Runs of true days as [start, end] pairs. */
function runs(on: boolean[]): [number, number][] {
  const out: [number, number][] = [];
  let start = -1;
  on.forEach((v, i) => {
    if (v && start < 0) start = i;
    if (!v && start >= 0) {
      out.push([start, i - 1]);
      start = -1;
    }
  });
  if (start >= 0) out.push([start, on.length - 1]);
  return out;
}

/** What the reader should work out: these plants time the unbroken dark, since a flash that splits the night changes who flowers and leaves the days as they were. */
export const photoperiodFigure = figure(['nightbreak'], (_ctx, t) => {
  const f = LOOK.frame(W, 312, 5);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, cream, deep } = LOOK;
  let lat = 48;
  let flash = false;
  const [X0, X1, TOP, LOW] = [66, 388, 38, 176];
  const X = (d: number) => X0 + (d / 365) * (X1 - X0);
  // Noon at the top, midnight in the middle, noon again at the foot, so a night is one dark band.
  const Y = (h: number) => TOP + (h / 24) * (LOW - TOP);
  const paint = () => {
    const shown = open();
    const fl = flowering(lat, flash);
    const days = Array.from({ length: 74 }, (_, i) => Math.min(364, i * 5));
    const dusk = days.map((d): P => [X(d), Y(dayLength(lat, d) / 2)]);
    const dawn = days.map((d): P => [X(d), Y(24 - dayLength(lat, d) / 2)]);
    const darks = days.map((d) => longestDark(24 - dayLength(lat, d), flash));
    const line = (pts: P[]) => pts.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' L');
    const band = (on: boolean[], y: number, color: string) => [
      svg('rect', { x: X0, y, width: X1 - X0, height: 14, fill: INK, opacity: 0.09 }),
      ...runs(on).map(([s, e]) => svg('rect', { x: X(s).toFixed(1), y, width: Math.max(1.5, X(e + 1) - X(s)).toFixed(1), height: 14, fill: color, 'fill-opacity': 0.85, stroke: INK, 'stroke-width': 1 })),
      ...(on.some(Boolean) ? [] : [ink((X0 + X1) / 2, y + 11.5, 'no flowers all year', { anchor: 'middle' })]),
    ];
    redraw(g,
      ink(12, 20, 'A year of days and nights'), words(388, 21, `${lat}° N`, { as: 'title', anchor: 'end', color: INK, edge: 'none' }),
      svg('rect', { x: X0, y: TOP, width: X1 - X0, height: LOW - TOP, fill: COL.light, opacity: 0.38 }),
      svg('path', { d: `M${line(dusk)} L${line([...dawn].reverse())} Z`, fill: LOOK.dusk[0] }),
      ...([[0, 'noon'], [6, '6 pm'], [12, 'midnight'], [18, '6 am'], [24, 'noon']] as const).flatMap(([h, s]) => [soft(X0 - 6, Y(h) + 4, s, { anchor: 'end' }), svg('path', { d: `M${X0 - 3},${Y(h)} h3`, stroke: INK, 'stroke-width': 1.2 })]),
      svg('path', { d: `M${X0},${TOP} V${LOW} H${X1}`, stroke: INK, 'stroke-width': 1.3, fill: 'none' }),
      ...(flash ? [svg('path', { d: `M${X0},${Y(12)} H${X1}`, stroke: '#fff3b8', 'stroke-width': 3.4 }), cream(X(182), Y(12) - 7, 'a minute of light at midnight', { anchor: 'middle' })] : [cream(X(182), Y(12) + 4, 'night', { anchor: 'middle' })]),
      ink(X(182), Y(1.2) + 8, 'day', { anchor: 'middle' }),
      ...MONTHS.map((m, i) => soft(X(i * 30.4 + 15), LOW + 16, m, { anchor: 'middle' })),
      ...(shown ? [ink(12, 212, 'Longest unbroken dark'), ink(388, 212, `${Math.min(...darks).toFixed(1)} to ${Math.max(...darks).toFixed(1)} hours`, { anchor: 'end' })] : []),
      ink(12, 238, 'Short-day plant', { color: deep(COL.autumn) }), soft(388, 238, shown ? `flowers over ${SHORT_DAY_NIGHT} hours of dark` : 'flowers in autumn', { anchor: 'end' }),
      ...(shown ? band(fl.shortDay, 244, COL.autumn) : [soft((X0 + X1) / 2, 256, '?', { anchor: 'middle' })]),
      ink(12, 280, 'Long-day plant', { color: deep(COL.leaf) }), soft(388, 280, shown ? `flowers under ${LONG_DAY_NIGHT} hours of dark` : 'flowers in summer', { anchor: 'end' }),
      ...(shown ? band(fl.longDay, 286, COL.leaf) : [soft((X0 + X1) / 2, 298, '?', { anchor: 'middle' })]),
    );
    if (!open()) return;
    const sd = fl.shortDay.some(Boolean);
    const ld = fl.longDay.filter(Boolean).length;
    f.readout.textContent = flash
      ? `A flash at midnight splits every night in two. ${sd ? 'Even so, the longest nights here are long enough for the short-day plant.' : 'No dark period is ever long enough now, and the short-day plant never flowers,'} while the long-day plant flowers ${ld > 360 ? 'all year' : 'for longer'}, though the days themselves haven't changed.`
      : `At ${lat}° N the short-day plant flowers ${sd ? 'when the nights grow long' : 'never: the nights are never long enough'}, and the long-day plant ${ld ? 'when they are short' : 'never'}. Each is timing the night. A model.`;
    if (flash) t.done();
  };
  const ls = slider('Latitude', 0, 60, 1, lat, (v) => `${v}° N`, (v) => { lat = v; paint(); }, 'light');
  const nb = toggles(['Flash of light at midnight'], [false], (on) => { flash = on[0]; paint(); });
  f.controls.append(ls.node, nb.node);
  const open = guessFirst(t, f, {
    ask: 'A short-day plant flowers in autumn. Give it a one-minute flash of light at midnight every night, and leave the days alone. Does it flower?',
    options: ['Yes, the days are still short', 'No, never', 'Yes, but sooner'],
    answer: 1,
    reveal: 'done',
    sliders: [ls],
    buttons: nb.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Lettuce seeds and the last flash ------------------------------------------------------------------

/** The share of lettuce seeds that sprout after a run of flashes ('R' red, 'F' far-red): only the last one counts. */
export function lettuce(flashes: string): number {
  const last = flashes[flashes.length - 1];
  return last === 'R' ? 0.9 : 0.05;
}

/** What the reader should work out: red and far-red light each undo the other, so only the last flash decides whether the seeds sprout. */
export const lettuceFigure = figure(['last'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 3, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  const { cream, pale, color, lit } = LOOK;
  let flashes = '';
  let endedR = false;
  let endedF = false;
  const [RED, FAR] = ['#e2503c', '#6f2434'];
  const paint = () => {
    const share = flashes ? lettuce(flashes) : 0.05;
    const awake = flashes.endsWith('R');
    const seeds: SVGElement[] = [];
    for (let i = 0; i < 20; i++) {
      const x = 32 + (i % 10) * 37;
      const y = 186 + Math.floor(i / 10) * 56;
      if (i / 20 < share) seeds.push(...stem([[x, y - 2], [x + 1, y - 12], [x + 5, y - 22]], 3.4, 2.6, '#9ed06a', 0.9, 1), ...[-8, -140].flatMap((d) => shape(blade(x + 5, y - 22, 13, 8, d, 0.55), '#9ed06a', 0.9, 1, color.cream)));
      seeds.push(...shape(blade(x - 10, y, 20, 9, 4, 0.5), '#cdb27a', 0.95, 1.2, '#fff3d2'));
    }
    const form = (x: number, name: string, says: string, on: boolean) => [
      svg('rect', { x, y: 84, width: 150, height: 44, rx: 8, fill: on ? '#9ed06a' : '#000000', 'fill-opacity': on ? 0.26 : 0.15, stroke: color.cream, 'stroke-width': on ? 2 : 0.8, 'stroke-opacity': on ? 1 : 0.4 }),
      (on ? cream : pale)(x + 75, 102, name, { anchor: 'middle' }), pale(x + 75, 118, says, { anchor: 'middle' }),
    ];
    redraw(g,
      cream(12, 22, 'Flashes so far, in order'),
      ...(flashes ? [...flashes].flatMap((c, i) => {
        const x = 12 + i * 27;
        const last = i === flashes.length - 1;
        return [svg('rect', { x, y: 32, width: 23, height: 23, rx: 4, fill: c === 'R' ? RED : FAR, stroke: last ? '#ffffff' : color.cream, 'stroke-width': last ? 2.4 : 0.9 }), cream(x + 11.5, 48, c === 'R' ? 'R' : 'FR', { anchor: 'middle' }), ...(last ? [svg('path', { d: `M${x + 11.5},58 l-4,7 h8 Z`, fill: '#ffffff' })] : [])];
      }) : [pale(12, 48, 'none yet: seeds kept in the dark')]),
      // The pigment the flashes switch, in whichever form it is now.
      ...form(12, 'resting form', 'seeds stay asleep', !awake), ...form(238, 'active form', 'seeds sprout', awake),
      svg('path', { d: 'M168,97 H230 m-8,-5 l8,5 l-8,5', stroke: lit(RED), 'stroke-width': 2, fill: 'none' }), svg('path', { d: 'M232,115 H170 m8,-5 l-8,5 l8,5', stroke: lit(FAR), 'stroke-width': 2, fill: 'none' }),
      cream(200, 91, 'red', { anchor: 'middle', color: lit(RED) }), cream(200, 131, 'far-red', { anchor: 'middle', color: lit(FAR) }),
      pale(12, 148, 'the pigment phytochrome'),
      ...seeds, words(388, 149, `${Math.round(share * 100)}% sprout`, { as: 'title', anchor: 'end', edge: 'none' }),
    );
    f.readout.textContent = !flashes
      ? 'Damp lettuce seeds in the dark hardly sprout. Give them flashes of red and far-red light in any order.'
      : flashes[flashes.length - 1] === 'R'
        ? `The last flash was red, and most seeds sprout, whatever came before it. Red turns phytochrome to its active form.`
        : `The last flash was far-red, and the seeds stay asleep, whatever came before it. Far-red turns phytochrome back.`;
    if (flashes.length >= 3) {
      if (flashes.endsWith('R')) endedR = true;
      else endedF = true;
    }
    if (endedR && endedF) t.done();
  };
  const red = button('Red flash', () => { flashes = (flashes + 'R').slice(-14); paint(); }, false);
  const far = button('Far-red flash', () => { flashes = (flashes + 'F').slice(-14); paint(); }, false);
  const reset = button('Start again', () => { flashes = ''; paint(); });
  f.controls.append(red, far, reset);
  paint();
  return f.node;
});

// ---- Seedlings under a canopy ---------------------------------------------------------------------------

export const CANOPY = [
  { name: 'Open sky', light: 1, ratio: 1.2 },
  { name: 'Under one layer of leaves', light: 0.2, ratio: 0.5 },
  { name: 'Under a dense canopy', light: 0.03, ratio: 0.15 },
] as const;

/** Stem length (1 = in the open) of a shade-avoiding and a shade-tolerant seedling at a red to far-red ratio. */
export function stretch(ratio: number): { avoider: number; tolerant: number } {
  const shade = Math.max(0, 1 - ratio / 1.2);
  return { avoider: 1 + 2.2 * shade, tolerant: 1 + 0.15 * shade };
}

/** What the reader should work out: leaves overhead take the red and pass the far-red, and a plant that reads that as shade spends its food on height. */
export const canopyFigure = figure(['stretch'], (_ctx, t) => {
  const f = LOOK.frame(W, 292, 5);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let at = 0;
  const FAR = '#7d3346';
  const paint = () => {
    const c = CANOPY[at];
    const s = open() ? stretch(c.ratio) : { avoider: 1, tolerant: 1 };
    const GROUND = 256;
    const young = (x: number, times: number, big: number, name: string) => {
      const h = 50 * times;
      return [
        ...stem([[x, GROUND], [x + 1.5, GROUND - h * 0.5], [x, GROUND - h]], times > 1.5 ? 4.5 : 6, 4, COL.leaf, 0.5, 1.5),
        ...[-14, -166].flatMap((d) => leaf(x, GROUND - h, big * 1.5, big * 0.85, d, { alpha: 0.6, w: 1.5, veins: 3, full: 0.55 })), ...[-62, -118].flatMap((d) => leaf(x, GROUND - h, big * 0.6, big * 0.36, d, { alpha: 0.6, w: 1.1 })),
        ink(x, GROUND + 30, name, { anchor: 'middle' }),
      ];
    };
    const roof = (y: number, n: number, seed: number) => Array.from({ length: n }, (_, i) => leaf((i % 2 ? -6 : 46) + (i * 214) / (n - 1) + ((i * seed) % 7), y + ((i * seed) % 9), 50, 23, (i % 2 ? 14 : 158) + ((i * 13 * seed) % 17), { alpha: 0.5, w: 1.3, veins: 4 })).flat();
    const pale = (v: number) => Math.max(0.03, v);
    redraw(g,
      svg('rect', { x: 0, y: 0, width: 262, height: GROUND, fill: at ? INK : COL.light, opacity: [0.22, 0.08, 0.2][at] }),
      ...(at >= 1 ? roof(16, 9, 5) : []), ...(at >= 2 ? [...roof(4, 10, 11), ...roof(30, 9, 3), ...roof(42, 10, 8)] : []),
      svg('path', { d: `M6,${GROUND - 50} H256`, stroke: INK, 'stroke-width': 1, 'stroke-dasharray': '4 4', opacity: 0.6 }), soft(129, GROUND - 32, 'height in', { anchor: 'middle' }), soft(129, GROUND - 17, 'the open', { anchor: 'middle' }),
      ...soil(0, GROUND, 262, 10), ...young(52, s.avoider, 19, 'shade-avoider'), ...young(206, s.tolerant, 26, 'shade-tolerant'),
      ...lines(276, 22, [['Open sky'], ['Under one', 'layer of leaves'], ['Under a dense', 'canopy']][at], ink),
      soft(276, 66, 'reaching the ground'),
      ink(276, 90, 'red', { color: deep(COL.red) }), ink(388, 90, `${Math.round(c.light * 100)}%`, { anchor: 'end' }), ...bar(276, 96, 112, pale(c.light), COL.red, 13),
      ink(276, 132, 'far-red', { color: FAR }), ...bar(276, 138, 112, pale(c.light / c.ratio), FAR, 13),
      soft(276, 182, 'red for each far-red'), words(276, 212, c.ratio.toFixed(2), { as: 'figure', color: INK, edge: 'none' }),
      ...lines(276, 240, ['leaves soak up red', 'and pass far-red']),
    );
    if (!open()) return;
    f.readout.textContent = at === 0
      ? 'In the open, red and far-red come in about equal amounts, and both seedlings grow short and sturdy.'
      : `Leaves overhead have taken most of the red and let the far-red through. The shade-avoider reads that as a neighbor above it and puts its food into a long stem, ${s.avoider.toFixed(1)} times its length in the open. The shade-tolerant one barely changes.`;
    if (at === 2) t.done();
  };
  const where = pick(CANOPY.map((c) => c.name), 0, (i) => { at = i; paint(); });
  f.controls.append(where.node);
  const open = guessFirst(t, f, {
    ask: 'Two seedlings are moved from the open into deep shade under trees. Which grows the longer stem?',
    options: ['The shade-avoider, a sunflower', 'The shade-tolerant forest herb', 'Neither: both slow down'],
    answer: 0,
    reveal: 'done',
    sliders: [],
    buttons: where.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});
