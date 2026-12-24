// Lesson 19, Travelling and waiting: seeds of different shapes let go in the
// wind; a soil seed bank woken by different disturbances; and a run of good
// and bad years for an annual that keeps some seeds back.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { makeRng, type Rng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { button, COL, figure, frame, guessFirst, pick, slider } from './kit';
import { cell, INK, inked, LOOK } from './look';
import { blade, broken, leaf, lines, petals, plot, shape, soil, stem } from './plate';
import { ACROSS, GROUND, H, paintFlight, UP, X0, type Flight } from './seed-art';
import { many } from './tree';

const W = 400;

// ---- How far a seed goes ---------------------------------------------------------------------------

export const SEEDS = [
  { id: 'pea', name: 'Heavy seed', fall: 5, release: 1 },
  { id: 'maple', name: 'Maple key', fall: 1, release: 15 },
  { id: 'dandelion', name: 'Dandelion', fall: 0.3, release: 0.4 },
] as const;
export type Seed = (typeof SEEDS)[number]['id'];

/** How far a seed travels (m): released at `height` m in a wind of `wind` m/s, it drifts with the wind for as long as it takes to fall. */
export const distance = (height: number, wind: number, fall: number) => (height * wind) / fall;

/** Where a crowd of seeds lands, with gusts varying the wind about its mean: one distance per seed. */
export function shadow(height: number, wind: number, fall: number, rng: Rng, n = 200): number[] {
  return Array.from({ length: n }, () => distance(height, Math.max(0, wind * (0.4 + rng() * 1.2)), fall));
}

/** What the reader should work out: how far a seed goes is its time in the air times the wind, so it can go far by starting high or by falling slowly. */
export const dropFigure = figure(['compare'], (_ctx, t) => {
  let at = 1;
  let wind = 5;
  const tried = new Set<string>();
  const v: Flight = { kind: 'maple', release: 15, lands: [], run: 1 };
  const art: Stage = stage(W, H, (c) => paintFlight(c, v), 0.4);
  const f = frame({ drawing: art.node, lines: 5 });
  const g = svg('g');
  art.svg.append(g);
  const flat = { edge: 'none' } as const;
  const note = { as: 'note', ...flat } as const;
  const [BINS, FLOOR] = [40, 300];
  const X = (m: number) => X0 + Math.min(200, m) * ACROSS;
  const paint = () => {
    const s = SEEDS[at];
    const d = distance(s.release, wind, s.fall);
    v.kind = s.id;
    v.release = s.release;
    v.lands = shadow(s.release, wind, s.fall, makeRng(7));
    const bins = new Array(BINS).fill(0);
    for (const m of v.lands) bins[Math.min(BINS - 1, Math.floor((m / 200) * BINS))]++;
    const peak = Math.max(...bins);
    const secs = s.release / s.fall;
    redraw(g,
      ...[5, 10, 15].flatMap((m) => [svg('path', { d: `M${X0 - 12},${GROUND - m * UP} h6`, stroke: LOOK.color.cream, 'stroke-width': 1 }), words(X0 - 15, GROUND - m * UP + 4, `${m}`, { ...note, anchor: 'end' })]), words(4, 20, 'meters up', note), words(4, 35, '(7 times too tall)', { ...note, color: LOOK.color.pale }),
      words(388, 20, s.name, { as: 'title', anchor: 'end', ...flat }),
      words(388, 146, `let go ${s.release} m up`, { ...note, anchor: 'end' }), words(388, 161, `falls ${s.fall} m each second`, { ...note, anchor: 'end' }),
      words(388, 176, `so ${secs < 1 ? secs.toFixed(1) : secs.toFixed(secs < 10 ? 1 : 0)} s in the air`, { anchor: 'end', color: '#ffd98a', ...flat }),
      // The middle of the crowd, and where all of it comes down.
      ...(d <= 200 ? [svg('path', { d: `M${X(d)},${GROUND - 8} V${FLOOR}`, stroke: '#ffd98a', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' })] : []),
      words(d > 170 ? Math.min(388, X(d) - 6) : X(d) + (d < 20 ? 14 : 6), 248, `${Math.round(d)} m`, { as: 'title', color: '#ffd98a', ...flat, anchor: d > 170 ? 'end' : 'start' }),
      ...bins.map((b, i) => (b ? svg('rect', { x: (X0 + (i / BINS) * 200 * ACROSS + 0.6).toFixed(1), y: (FLOOR - (b / peak) * 44).toFixed(1), width: ((200 * ACROSS) / BINS - 1.2).toFixed(1), height: ((b / peak) * 44).toFixed(1), fill: LOOK.lit(COL.leaf), opacity: 0.85 }) : null)).filter((x): x is SVGElement => !!x),
      svg('path', { d: `M${X0},${FLOOR} H${X(200)}`, stroke: LOOK.color.cream, 'stroke-width': 1.2 }),
      ...[0, 50, 100, 150, 200].map((m) => words(X(m), FLOOR + 15, m === 200 ? '200+' : `${m}`, { ...note, anchor: 'middle' })),
      words(X0, FLOOR + 32, 'meters away: where 200 land, in gusty wind', { ...note, color: LOOK.lit(COL.leaf) }),
    );
    art.paint();
    tried.add(s.id);
    f.readout.textContent = `Distance = height × wind speed ÷ fall speed: ${s.release} × ${wind} ÷ ${s.fall} ≈ ${Math.round(d)} m. ${s.id === 'dandelion' ? 'Let go near the ground, most dandelion seeds land within meters. But they fall so slowly that any rising air lifts them, and a few travel kilometers; this model leaves rising air out.' : s.id === 'pea' ? 'A heavy seed drops almost at its parent’s feet, unless an animal moves it.' : 'The maple key’s spin slows its fall and its height gives it time.'}`;
    if (tried.size >= 2 && wind >= 5) t.done();
  };
  const fly = glide((k) => { v.run = k; art.paint(); }, 2);
  const which = pick(SEEDS.map((s) => s.name), at, (i) => { at = i; paint(); fly(); });
  const ws = slider('Wind', 0, 12, 1, wind, (x) => `${x} m/s`, (x) => { wind = x; paint(); }, 'water');
  const again = button('Let them go', () => fly(), false);
  f.controls.append(which.node, ws.node, again);
  paint();
  return f.node;
});

// ---- The seed bank ---------------------------------------------------------------------------------

export type Disturbance = 'none' | 'plough' | 'fire' | 'gap';
export const DISTURBANCES: { id: Disturbance; name: string }[] = [
  { id: 'none', name: 'Leave it' },
  { id: 'plough', name: 'Plough it' },
  { id: 'fire', name: 'A fire' },
  { id: 'gap', name: 'A tree falls' },
];

/** The kinds waiting in a soil seed bank under a forest edge, and the cue each needs to sprout. */
export const BANK = [
  { name: 'Poppy', cue: 'light on bare soil', wakes: ['plough'] as Disturbance[], color: COL.red },
  { name: 'Foxglove', cue: 'red light through a gap', wakes: ['plough', 'gap'] as Disturbance[], color: '#9b59b6' },
  { name: 'Snowbrush', cue: 'heat cracks its seed coat', wakes: ['fire'] as Disturbance[], color: COL.autumn },
  { name: 'Lodgepole pine', cue: 'heat opens its sealed cones', wakes: ['fire'] as Disturbance[], color: COL.leaf },
];

export const sprouts = (d: Disturbance) => BANK.filter((k) => k.wakes.includes(d)).map((k) => k.name);

/** Each kind once it is up, standing at (x, y). */
const RISEN: ((x: number, y: number) => SVGElement[])[] = [
  (x, y) => [[-20, 48], [2, 62], [21, 44]].flatMap(([dx, h]) => [...stem([[x + dx * 0.4, y], [x + dx * 0.8, y - h * 0.5], [x + dx, y - h]], 2.2, 1.6, COL.leaf, 0.8, 0.9), ...leaf(x + dx * 0.5, y - 8, 16, 6, dx < 0 ? 205 : -25), ...petals(x + dx, y - h, 4, 12, 14, '#d63a2c', { from: 1, turn: 45, alpha: 0.75, w: 1 }), svg('circle', { cx: x + dx, cy: y - h, r: 3, fill: '#2b2320' })]),
  (x, y) => [[-13, 58], [11, 72]].flatMap(([dx, h]) => [...stem([[x + dx, y], [x + dx, y - h * 0.5], [x + dx, y - h]], 2.6, 1.4, COL.leaf, 0.8, 1), ...leaf(x + dx, y - 4, 20, 9, dx < 0 ? 200 : -20), ...many([0, 1, 2, 3, 4, 5].map((i) => blade(x + dx, y - h * 0.32 - i * h * 0.11, 14 - i * 1.4, 9 - i * 0.8, i % 2 ? 28 : 152, 0.75, true)), '#a95fc0', 0.75, 1)]),
  (x, y) => [...stem([[x, y], [x - 6, y - 14], [x - 19, y - 30]], 2.6, 1.6, COL.wood, 0.8, 1), ...stem([[x, y], [x + 6, y - 16], [x + 18, y - 32]], 2.6, 1.6, COL.wood, 0.8, 1), ...stem([[x, y], [x, y - 20], [x + 1, y - 42]], 2.6, 1.6, COL.wood, 0.8, 1), ...many([[-26, -28, 200], [-14, -36, 240], [-20, -18, 170], [24, -30, -20], [13, -36, -60], [19, -18, 10], [-4, -46, 230], [8, -48, -50], [-8, -26, 190], [9, -26, -10]].map(([dx, dy, a]) => blade(x + dx * 0.7, y + dy, 15, 10, a, 0.5, true)), COL.leaf, 0.7, 1), ...many([-19, 1, 18].flatMap((dx, i) => [0, 1, 2, 3, 4].map((k) => cell(x + dx + Math.cos(k * 1.26) * 4, y - [36, 54, 38][i] + Math.sin(k * 1.26) * 4, 6, 6, k, 0, 0.1))), '#fbfaf0', 1, 0.8)],
  (x, y) => [[-15, 36], [14, 46]].flatMap(([dx, h]) => [...stem([[x + dx, y], [x + dx, y - h * 0.5], [x + dx, y - h]], 3, 1.6, COL.wood, 0.8, 1), ...many([0, 1, 2, 3, 4].flatMap((i) => [-1, 1].map((k) => blade(x + dx, y - h * (0.24 + i * 0.17), 15 - i * 2, 4, -90 + k * 52, 0.6))), COL.leaf, 0.75, 0.9)]),
];
const FLAME = '#f0862e';

/** What the reader should work out: each kind of seed answers only its own cue, so the kind of disturbance decides which plants come up. */
export const bankFigure = figure(['fire'], (_ctx, t) => {
  const f = LOOK.frame(W, 302, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let d: Disturbance = 'none';
  const ground = 158;
  const canopy = (xs: readonly number[]) => many(xs.map((x, i) => blade(x, 34 + (i % 3) * 5, 30, 17, 70 + (i % 5) * 12, 0.5)), COL.leaf, 0.55, 0.9);
  const paint = () => {
    const shown = open();
    const now = shown ? d : 'none';
    const up = shown ? sprouts(d) : [];
    const roof = Array.from({ length: 27 }, (_, i) => 2 + i * 15.4).filter((x) => now !== 'gap' || x < 96 || x > 276);
    redraw(g,
      ink(10, 21, shown ? { none: 'Leaves overhead, soil undisturbed', plough: 'The soil is turned over', fire: 'A fire passes through', gap: 'A tree falls and lets in light' }[d] : 'Under trees at a forest edge'),
      ...(now === 'gap' || now === 'plough' ? [svg('path', { d: now === 'gap' ? `M112,30 H280 L306,${ground} H70 Z` : `M0,30 H400 V${ground} H0 Z`, fill: COL.light, opacity: 0.24 })] : []),
      ...(now === 'fire' ? [svg('rect', { x: 0, y: 30, width: W, height: ground - 30, fill: COL.heat, opacity: 0.12 })] : []),
      ...(now === 'fire' || now === 'plough' ? [] : canopy(roof)),
      ...soil(0, ground, W, 74),
      ...(now === 'plough' ? Array.from({ length: 13 }, (_, i) => shape([[i * 32 - 6, ground + 4], [i * 32 + 2, ground - 9], [i * 32 + 13, ground - 12], [i * 32 + 24, ground - 4], [i * 32 + 27, ground + 5], [i * 32 + 10, ground + 9]], COL.soil, 0.75, 1.2)).flat() : []),
      ...(now === 'fire' ? Array.from({ length: 19 }, (_, i) => { const [x, h] = [8 + i * 21.5, 15 + ((i * 7) % 5) * 4]; return shape([[x - 6, ground + 1], [x - 7, ground - h * 0.4], [x - 1, ground - h * 0.7], [x + 1, ground - h], [x + 1, ground - h], [x + 6, ground - h * 0.5], [x + 5, ground + 1]], FLAME, 0.7, 1); }).flat() : []),
      soft(392, ground + 69, 'seeds waiting in the soil', { anchor: 'end' }),
      ...BANK.flatMap((k, i) => {
        const x = 50 + i * 100;
        const awake = up.includes(k.name);
        const seeds = many([[-24, 18], [-11, 34], [4, 20], [18, 36], [28, 18]].map(([dx, dy], j) => cell(x + dx, ground + dy, 11, 8, i * 9 + j, 0.05, 0.08)), k.color, awake ? 0.35 : 0.95, 1.2);
        return [
          ...seeds, ...(awake ? RISEN[i](x, ground) : []),
          (awake ? ink : soft)(x, 250, k.name, { anchor: 'middle', as: 'name', ...(awake ? { color: deep(COL.leaf) } : {}) }),
          // What each waits for would give the guess away.
          ...(shown ? lines(x, 266, broken(k.cue, 15), soft, { anchor: 'middle' }) : []),
        ];
      }),
    );
    if (!shown) return;
    f.readout.textContent = !up.length
      ? 'Nothing changes, so nothing wakes. The seeds stay dormant, some of them for decades.'
      : `${up.join(' and ')} ${up.length > 1 ? 'come' : 'comes'} up: ${d === 'fire' ? 'their cue is heat, which only a fire brings.' : d === 'plough' ? 'turning the soil brings them up to the light.' : 'the new gap lets in light rich in red (lesson 15).'} The others wait.`;
    if (d === 'fire') t.done();
  };
  const which = pick(DISTURBANCES.map((x) => x.name), 0, (i) => { d = DISTURBANCES[i].id; paint(); });
  f.controls.append(which.node);
  const open = guessFirst(t, f, {
    ask: 'A fire sweeps through a forest whose soil holds poppy, foxglove, snowbrush and lodgepole pine seed. Which come up first?',
    options: ['The ones that need light', 'The ones that need heat', 'All of them at once'],
    answer: 1,
    reveal: 'done',
    sliders: [],
    buttons: which.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Waiting as insurance ---------------------------------------------------------------------------

/**
 * An annual plant through a run of years, each good (each seedling leaves
 * 10 seeds) or, with chance `bad`, a drought that kills every seedling. Each
 * year a share `sprout` of the seeds in the soil comes up; the rest wait, and
 * a tenth of the waiting seeds die. Returns the seeds in the soil each year.
 */
export function hedge(sprout: number, years: number, seed: number, bad = 0.3): number[] {
  const rng = makeRng(seed);
  let bank = 100;
  const out = [bank];
  for (let y = 1; y <= years; y++) {
    const up = bank * sprout;
    const wait = (bank - up) * 0.9;
    const good = rng() >= bad;
    bank = Math.min(1e6, wait + (good ? up * 10 : 0));
    if (bank < 1) bank = 0;
    out.push(bank);
  }
  return out;
}

/** What the reader should work out: a plant that sprouts every seed is ended by its first drought, while one that holds some back loses only a year. */
export const hedgeFigure = figure(['hedge'], (_ctx, t) => {
  const f = LOOK.frame(W, 300, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let share = 1;
  let seed = 3;
  let sawAll = false;
  let sawSome = false;
  /** The run before this one, with the same weather, for comparison. */
  let last: { share: number; run: number[] } | null = null;
  const years = 40;
  const a = axes(LOOK, { x: 62, y: 52, w: 322, h: 162, across: { from: 0, to: years, marks: [0, 10, 20, 30, 40], name: 'years' }, up: { from: 1, to: 1e6, log: true, marks: [[1, '1'], [100, '100'], [1e4, '10,000'], [1e6, '1 million']] } });
  const paint = () => {
    const run = hedge(share, years, seed);
    const rng = makeRng(seed);
    const bad = Array.from({ length: years }, () => rng() < 0.3);
    const alive = run.findIndex((v) => v === 0);
    const upTo = (r: readonly number[]) => { const end = r.indexOf(0); return (end < 0 ? r : r.slice(0, end + 1)).map((v, i) => [i, Math.max(1, v)] as const); };
    redraw(g,
      ink(12, 20, 'Seeds in the soil'), soft(12, 36, 'each line up is 100 times more'),
      svg('rect', { x: 268, y: 10, width: 13, height: 13, fill: COL.autumn, opacity: 0.45 }), soft(286, 21, 'drought year'), soft(286, 36, 'seedlings all die'),
      ...a.ground,
      ...bad.map((b, i) => (b ? svg('rect', { x: a.X(i + 0.5).toFixed(1), y: 52, width: (a.X(1) - a.X(0)).toFixed(1), height: 162, fill: COL.autumn, opacity: 0.3 }) : null)).filter((x): x is SVGElement => !!x),
      ...(last && last.share !== share ? [a.curve(upTo(last.run), INK, 1.5, '3 4')] : []),
      ...plot(a, upTo(run), COL.leaf),
      ...(alive > 0 ? [svg('path', { d: `M${a.X(alive) - 6},${a.Y(1) - 6} l12,12 m0,-12 l-12,12`, stroke: deep(COL.bad), 'stroke-width': 3, 'stroke-linecap': 'round' }), ink(Math.min(300, a.X(alive) + 12), a.Y(1) - 10, `died out in year ${alive}`, { color: deep(COL.bad), edge: '#e8eed8' })] : []),
      // The year's seeds, split: those that sprout and those that wait.
      soft(12, 273, 'of 20 seeds'), ...Array.from({ length: 20 }, (_, i) => {
        const [x, up] = [96 + i * 15, i < Math.round(share * 20)];
        return [svg('ellipse', { cx: x, cy: 273, rx: 5, ry: 3.6, fill: up ? '#c9a566' : COL.wood, stroke: INK, 'stroke-width': 1 }), ...(up ? [inked([[x, 270], [x + 1, 263], [x, 257]] as P[], deep(COL.leaf), 2.4), ...many([blade(x, 259, 7, 4, -30), blade(x, 259, 7, 4, 210)], COL.leaf, 0.8, 0.8)] : [])];
      }).flat(),
      ink(96, 294, `${Math.round(share * 20)} sprout`, { color: deep(COL.leaf) }), ink(388, 294, `${20 - Math.round(share * 20)} wait`, { anchor: 'end' }),
    );
    if (share >= 0.99 && alive > 0) sawAll = true;
    if (share <= 0.7 && alive < 0) sawSome = true;
    f.readout.textContent = alive > 0
      ? `With ${Math.round(share * 100)}% of the seeds sprouting each year, the first drought ${share >= 0.99 ? 'kills every plant and leaves no seed in the soil' : 'catches too many and the bank runs out'}: extinct in year ${alive}.`
      : `With ${Math.round(share * 100)}% sprouting and the rest waiting, each drought costs only that year's seedlings; the seeds still in the soil carry the plant through to the next good year.`;
    if (sawAll && sawSome) t.done();
  };
  const ss = slider('Share of seeds that sprout each year', 0.1, 1, 0.05, share, (v) => `${Math.round(v * 100)}%`, (v) => { if (v !== share) last = { share, run: hedge(share, years, seed) }; share = v; paint(); }, 'leaf');
  const again = button('Another run of years', () => { seed += 1; last = null; paint(); });
  f.controls.append(ss.node, again);
  paint();
  return f.node;
});
