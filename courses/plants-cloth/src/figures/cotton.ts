// Lesson 2, cotton: two figures.
//
// 'grow': a cotton fiber over the 50 days after its flower opens. Its
// pressure, relative to the seed's own cells, pushes it longer while its
// primary wall is still stretchy. Shutting the channels (plasmodesmata) that
// join it to the seed keeps the pressure up; when they open again it falls,
// growth stops and the secondary wall is built. A model after Ruan and
// colleagues (2001, 2004), tuned to typical lengths: about 2.8 cm for upland
// cotton with its channels shut from day 10 to day 16, about 3.7 cm shut a few
// days longer, and short fuzz-like fiber if they never shut. Guess first;
// goal 'compare': grown past day 25 with the channels shut and with them open.
//
// 'collapse': a length of fiber drying as the boll opens. The round tube
// collapses to a flattened bean in cross-section, and between each reversal of
// its cellulose spiral it twists the way that stretch of spiral runs. An
// immature fiber, with a thin wall, collapses flat with few twists. Goal
// 'dried': a mature and an immature fiber both dried.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { mix } from '../../../../models/diagram-art/src/paint';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, choices, figure, guessFirst, player, slider } from './kit';
import { INK, LOOK, NIGHT, stitch, through, cell, wash, pen } from './look';

const ramp = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const CHANNELS = [
  { name: 'Shut days 10 to 16', shut: [10, 16] as const },
  { name: 'Shut days 10 to 20', shut: [10, 20] as const },
  { name: 'Never shut', shut: undefined },
] as const;

/** The day lengthening stops being possible: a few days after the channels open again, or about day 14 if they never shut. */
const stopDay = (shut?: readonly [number, number]) => (shut ? shut[1] + 2 : 13);

/** The fiber's pressure on day `d`, relative to the seed's cells (1 = the same). */
export function pressure(d: number, shut?: readonly [number, number]): number {
  const base = 1 + 0.25 * ramp(0, 3, d) * (1 - ramp(8, 14, d));
  const extra = shut ? 0.45 * ramp(shut[0], shut[0] + 2, d) * (1 - ramp(shut[1], shut[1] + 3, d)) : 0;
  return base + extra;
}

/** The fiber on day `d`: its length in mm, and its secondary wall as a share of its final thickness. */
export function fibreOn(d: number, shut?: readonly [number, number]): { mm: number; wall: number } {
  const stop = stopDay(shut);
  let mm = 0;
  for (let x = 0; x < d; x += 0.25) {
    const give = 1 - ramp(stop, stop + 4, x);
    mm += 0.25 * 5.2 * Math.max(0, pressure(x, shut) - 1) * give;
  }
  return { mm, wall: ramp(stop + 1, stop + 30, d) };
}

const days = (to: number) => Array.from({ length: Math.round(to * 2) + 1 }, (_, i) => i / 2);

/** What the reader should work out: the fiber lengthens while its channels are shut and its pressure is up, so the days shut set its length. A length already grown another way stays marked, to compare with. */
export const growFigure = figure(['compare'], (ctx, t) => {
  const W = 400;
  const H = 268;
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let mode = 0;
  let day = 0;
  const grown = new Set<string>();
  /** The longest each kind has been grown so far, by its place in CHANNELS. */
  const best = new Map<number, number>();
  const LONG = '#a87f1c';
  const plot = axes(LOOK, { x: 44, y: 140, w: 312, h: 92,
    across: { from: 0, to: 50, marks: [0, 10, 20, 30, 40, 50] }, up: { from: 0, to: 40, marks: [[0, '0'], [20, '2 cm'], [40, '4 cm']] } });
  /** Pressure on the same panel: 1 times the seed's at the bottom line but one, 1.8 near the top. */
  const P0 = (v: number) => ((v - 0.9) / 0.9) * 40;

  const paint = () => {
    const shut = CHANNELS[mode].shut;
    const { mm, wall } = fibreOn(day, shut);
    const P = pressure(day, shut);
    const isShut = !!shut && day >= shut[0] && day < shut[1];
    if (mm > (best.get(mode) ?? 0)) best.set(mode, mm);
    // The seed and its fiber, 1 mm to 7.8 units.
    const [sx, sy, mmTo] = [40, 38, 7.8];
    const foot = sx + 22;
    const tip = foot + mm * mmTo;
    const seed = through(cell(sx, sy, 48, 33, 7, 0.1, 0.04), true);
    const body = `M${foot - 3},${sy - 6} H${tip - 6} Q${tip + 5},${sy} ${tip - 6},${sy + 6} H${foot - 3} Z`;
    const others = [...best].filter(([m, len]) => m !== mode && len > 2);
    redraw(g,
      ...(mm > 0.5 ? [svg('path', { d: body, fill: COL.water, 'fill-opacity': 0.35 }), svg('path', { d: body, fill: 'none', stroke: INK, 'stroke-width': 2.2 + 4.4 * wall, 'stroke-linejoin': 'round' }), svg('path', { d: body, fill: 'none', stroke: COL.fibre, 'stroke-width': 1.1 + 4.4 * wall, 'stroke-linejoin': 'round' })] : []),
      wash(seed, COL.wood, 0.85), pen(seed, 1.6),
      // The channels at the fiber's foot: open, or plugged.
      svg('rect', { x: foot - 7, y: sy - 8, width: 9, height: 16, rx: 2.5, fill: isShut ? COL.bad : LOOK.paper[0], stroke: INK, 'stroke-width': 1.4 }),
      ...(isShut ? [] : [pen(`M${foot - 9},${sy - 3} h13 M${foot - 9},${sy + 3} h13`, 1.2)]),
      // A ruler in centimeters, and how long the others grew.
      svg('path', { d: `M${foot},${sy + 24} H${foot + 40 * mmTo}`, stroke: INK, 'stroke-width': 1.2 }),
      ...[0, 1, 2, 3, 4].flatMap((c) => [svg('path', { d: `M${foot + c * 10 * mmTo},${sy + 24} v5`, stroke: INK, 'stroke-width': 1.2 }), soft(foot + c * 10 * mmTo, sy + 42, c ? `${c} cm` : '0', { anchor: c === 4 ? 'end' : 'middle' })]),
      ...others.map(([m, len]) => svg('g', {}, stitch([[foot + len * mmTo, sy - 22], [foot + len * mmTo, sy + 24]], INK, { wide: 1.4 }), soft(foot + len * mmTo - 4, sy - 15, m === 2 ? 'never shut' : `to day ${CHANNELS[m].shut![1]}`, { anchor: 'end' }))),
      ink(16, sy + 62, isShut ? 'Channels to the seed shut' : 'Channels to the seed open', { color: isShut ? deep(COL.bad) : INK }),
      ink(388, sy + 62, `Day ${day}: ${(mm / 10).toFixed(1)} cm`, { anchor: 'end' }),
      soft(388, sy + 77, `thick wall ${Math.round(wall * 100)}% built`, { anchor: 'end' }),
      ...(shut ? [svg('rect', { x: plot.X(shut[0]), y: 140, width: plot.X(shut[1]) - plot.X(shut[0]), height: 92, fill: COL.bad, opacity: 0.13 }), soft((plot.X(shut[0]) + plot.X(shut[1])) / 2, 228, 'shut', { anchor: 'middle' })] : []),
      ...plot.ground,
      ...[1, 1.5].map((v) => soft(362, plot.Y(P0(v)) + 4, `×${v}`, { color: deep(COL.water) })),
      ...(day > 0 ? [plot.curve(days(day).map((d) => [d, P0(pressure(d, shut))]), COL.water, 2.6), plot.curve(days(day).map((d) => [d, fibreOn(d, shut).mm]), LONG, 3), plot.dot(day, P0(P), COL.water), plot.dot(day, mm, LONG)] : []),
      ink(44, 132, 'length', { color: deep(LONG) }), ink(98, 132, 'and pressure, against the seed’s', { color: deep(COL.water) }),
      soft(356, 263, 'days after the flower opens', { anchor: 'end' }),
    );
    f.readout.textContent = day === 0
      ? 'The day the flower opens: a cell on the young seed\'s skin starts to bulge out.'
      : wall > 0
        ? `Lengthening has stopped at ${(mm / 10).toFixed(1)} cm. The fiber is now building its thick secondary wall of cellulose, layer by layer, inside the first.`
        : isShut
          ? `P = ${P.toFixed(2)} times the seed's. With its channels shut, the sugars and salts the fiber pumps in stay in, its pressure rises, and it lengthens fastest.`
          : `P = ${P.toFixed(2)} times the seed's. The fiber's pressure pushes its thin, stretchy wall longer${shut && day >= shut[1] ? '; with the channels open again, the pressure is leaking away and growth is slowing' : ''}.`;
    if (day >= 25) grown.add(shut ? 'shut' : 'open');
    if (grown.size === 2) t.done();
  };

  const pick = choices(CHANNELS.map((c) => c.name), (i) => { mode = i; paint(); });
  pick.pick(0);
  const s = slider('Day', { min: 0, max: 50, step: 0.5, value: 0, show: (v) => `${v}`, onInput: (v) => { day = v; paint(); }, color: 'fibre' });
  const play = player(s, ctx);
  f.controls.append(pick.node, s.node, play.node);
  paint();
  guessFirst(t, f, {
    ask: 'Suppose a fiber never shut its channels to the seed. How long would it grow?',
    options: ['Longer', 'About the same', 'Shorter'],
    answer: 2,
    why: [
      'Longer is the wrong way round: with the channels open, what the fiber pumps in leaks back into the seed.',
      'Not the same: the closing is what lifts the fiber\'s pressure above the seed\'s in its fastest days.',
      'Shorter: without the closing its pressure never rises far above the seed\'s, so it lengthens slowly and stops early.',
    ],
    sliders: [s],
    hidden: [pick.node, play.node],
    after: () => paint(),
  });
  return f.node;
});

// ---- Drying -------------------------------------------------------------------

/** Where the spiral reverses, as a share of the length shown, and the twist between reversals (turns per 100 px when fully dry). */
const REVERSALS = [0.34, 0.68];

/** The fiber's twist angle at position x (0 to 1 along it) when `dry` (0 to 1) of the way dry. */
export function twistAt(x: number, dry: number, mature: boolean): number {
  const k = (mature ? 7 : 2.5) * Math.PI * dry;
  let a = 0;
  let sign = 1;
  let from = 0;
  for (const r of [...REVERSALS, 1]) {
    const to = Math.min(x, r);
    if (to > from) a += sign * k * (to - from);
    if (x <= r) break;
    from = r;
    sign = -sign;
  }
  return a;
}

/** Turns along the length shown, counting both hands. */
const turns = (dry: number, mature: boolean) => ((mature ? 7 : 2.5) * dry) / 2;

/** What the reader should work out: the tube falls flat as it dries and its spiral wall pulls it round, one way and then the other; a thin wall falls flat and hardly twists. */
export const collapseFigure = figure(['dried'], (_ctx, t) => {
  const W = 400;
  const H = 216;
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const { cream, pale } = LOOK;
  const g = svg('g');
  f.svg.append(g);
  let mature = true;
  let dry = 0;
  const done = new Set<boolean>();

  /** The bean of the cross-section: `a` and `b` half its width and height, dented by `dent` from below. */
  const bean = (x: number, y: number, a: number, b: number, dent: number) => `M${x - a} ${y} C${x - a} ${y - b * 1.3}, ${x + a} ${y - b * 1.3}, ${x + a} ${y} C${x + a} ${y + b * 1.3}, ${x + 6} ${y + b - dent}, ${x} ${y + b - dent * 1.6} C${x - 6} ${y + b - dent}, ${x - a} ${y + b * 1.3}, ${x - a} ${y} Z`;

  const paint = () => {
    const parts: SVGElement[] = [];
    // The side view: a ribbon seen full face where it faces us and edge on where it turns, lit by how it lies.
    const [x0, x1, cy, w] = [12, 292, 84, 27];
    const flat = dry * (mature ? 0.62 : 0.92);
    const n = 140;
    const skin = dry < 0.05 ? '#8fb9d8' : '#e3c274';
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1) / n];
      const at = (x: number) => {
        const turn = twistAt(x, dry, mature);
        const face = Math.abs(Math.cos(turn));
        return w * (1 - flat * (1 - face) - (mature ? 0 : 0.15 * dry));
      };
      const turn = twistAt((a + b) / 2, dry, mature);
      // Light from the upper left: the two faces of the ribbon catch it by turns.
      const light = 0.5 + 0.5 * Math.cos(2 * turn + 0.9);
      const [ha, hb] = [at(a), at(b)];
      const [xa, xb] = [x0 + a * (x1 - x0), x0 + b * (x1 - x0) + 0.6];
      const quad = (from: number, to: number, fill: string) => svg('path', { d: `M${xa.toFixed(1)},${(cy + ha * from).toFixed(1)} L${xb.toFixed(1)},${(cy + hb * from).toFixed(1)} V${(cy + hb * to).toFixed(1)} L${xa.toFixed(1)},${(cy + ha * to).toFixed(1)}Z`, fill });
      const shade = (k: number) => mix(skin, NIGHT, Math.min(0.8, k + dry * 0.42 * (1 - light)));
      parts.push(quad(-1, -0.45, shade(0.06)), quad(-0.45, 0.35, shade(0)), quad(0.35, 1, shade(0.28)));
    }
    // The wound strands under the skin, leaning one way and then the other.
    for (let X = x0 + 9; X < x1 - 6; X += 11) {
      const x = (X - x0) / (x1 - x0);
      if (REVERSALS.some((r) => Math.abs(x - r) < 0.025)) continue;
      const lean = x < REVERSALS[0] || x > REVERSALS[1] ? 1 : -1;
      const tall = w * (1 - flat * (1 - Math.abs(Math.cos(twistAt(x, dry, mature))))) * 0.78;
      if (tall < 6) continue;
      parts.push(svg('path', { d: `M${X - 6 * lean},${(cy + tall).toFixed(1)} Q${X},${cy} ${X + 6 * lean},${(cy - tall).toFixed(1)}`, fill: 'none', stroke: '#1d6a76', 'stroke-width': 1.5, opacity: 0.75 }));
    }
    const names = ['one way', 'the other', 'one way'];
    [0, ...REVERSALS, 1].forEach((r, i, all) => {
      const X = x0 + r * (x1 - x0);
      if (i && i < 3) parts.push(stitch([[X, cy - 40], [X, cy + 40]], LOOK.color.cream, { wide: 1.4 }), pale(X, cy - 45, 'reversal', { anchor: 'middle' }));
      if (i < 3) parts.push(pale(x0 + ((r + all[i + 1]) / 2) * (x1 - x0), cy + 52, names[i], { anchor: 'middle' }));
    });
    // Cut across: a ring that flattens into a bean (mature) or a flat ribbon (immature).
    const [ccx, r] = [348, 30];
    const rx = r * (1 + 0.25 * dry);
    const ry = r * (1 - dry * (mature ? 0.45 : 0.82));
    const wallT = mature ? 11 : 3;
    const bend = mature ? 8 * dry : 0;
    const lx = Math.max(1.5, rx - wallT);
    const ly = Math.max(0.6, ry - wallT * (1 - 0.2 * dry));
    parts.push(
      svg('path', { d: bean(ccx, cy, rx, ry, bend), fill: '#e3c274', stroke: NIGHT, 'stroke-width': 1.6 }),
      ...(mature ? [0.35, 0.68].map((k) => svg('path', { d: bean(ccx, cy, rx - wallT * k, ry - wallT * k * (1 - 0.2 * dry), bend * (1 - 0.3 * k)), fill: 'none', stroke: '#8d6d28', 'stroke-width': 0.9 })) : []),
      svg('path', { d: bean(ccx, cy, lx, ly * (dry > 0.6 && mature ? 0.5 : 1), bend * 0.5), fill: dry < 0.05 ? '#6da6cf' : '#1a2152', stroke: '#8d6d28', 'stroke-width': 0.8 }),
      pale(ccx, cy + 52, 'cut across', { anchor: 'middle' }),
      cream(12, 22, mature ? 'Mature: a thick wall' : 'Immature: a thin wall', { as: 'title' }),
      cream(388, 22, dry < 0.05 ? 'full of water' : `${Math.round(dry * 100)}% dried`, { anchor: 'end' }),
      // How much it twists, counted.
      pale(12, 166, 'turns along this length'),
      ...Array.from({ length: 7 }, (_, i) => svg('circle', { cx: 18 + i * 17, cy: 184, r: 5.6, fill: i < Math.floor(turns(dry, mature) * 2 + 0.01) ? COL.fibre : 'none', stroke: LOOK.color.pale, 'stroke-width': 1, opacity: i < Math.floor(turns(dry, mature) * 2 + 0.01) ? 1 : 0.35 })),
      pale(12, 207, 'each dot is half a turn, either way'),
    );
    redraw(g, ...parts);
    f.readout.textContent = dry < 0.05
      ? 'Inside the closed boll the fiber is alive, a round tube full of water, its cellulose strands wound in a spiral that changes hand at each reversal.'
      : mature
        ? dry < 0.9
          ? 'As the boll opens the fiber dries. The tube collapses, and as the wall shrinks its wound strands pull it round, one way between two reversals and the other way in the next stretch.'
          : 'Dry: a flattened bean in cross-section with a thin slit of space inside, twisting one way and then the other along its length. These twists help fibers grip each other in a yarn.'
        : dry < 0.9
          ? 'This fiber\'s wall was cut short. With little cellulose to hold it open, the tube flattens almost completely as it dries.'
          : 'Dry: a thin, flat ribbon with few twists. Immature fibers like this are weak, tangle into neps, and take up little dye.';
    if (dry >= 0.9) done.add(mature);
    if (done.size === 2) t.done();
  };

  const pick = choices(['Mature', 'Immature'], (i) => { mature = i === 0; paint(); });
  pick.pick(0);
  const s = slider('Drying', { min: 0, max: 1, step: 0.02, value: 0, show: (v) => `${Math.round(v * 100)}%`, onInput: (v) => { dry = v; paint(); }, color: 'fibre' });
  f.controls.append(pick.node, s.node);
  paint();
  return f.node;
});
