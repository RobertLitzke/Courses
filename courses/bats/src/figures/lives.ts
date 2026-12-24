// Lesson 8, Long lives, slow births: lifespan against body mass for ground
// mammals, bats and birds (slide a ground mammal up the line until it lasts as
// long as a 7 g bat); a bat colony and a mouse colony racing back from a loss; and rabies in plain
// numbers (a still).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, type FigureFactory, guessFirst, player, slider, toggles } from './kit';
import { DEEP, LOOK } from './look';
import { chart, key, para, roosting, type KeyItem } from './parts';

const W = 400;

// ---- Lifespan against body mass ------------------------------------------------------------------------

/** [name, body mass in kg, longest known life in years]: rounded, mostly from the AnAge database. */
export type Animal = readonly [string, number, number];

export const GROUND: readonly Animal[] = [
  ['Common shrew', 0.009, 3.2], ['House mouse', 0.02, 4], ['Brown rat', 0.3, 3.8], ['Grey squirrel', 0.5, 24],
  ['Rabbit', 1.8, 9], ['Cat', 4, 30], ['Raccoon', 6, 21], ['Wolf', 40, 21], ['Chimpanzee', 45, 59],
  ['White-tailed deer', 70, 23], ['Horse', 400, 57], ['Giraffe', 800, 39], ['Hippopotamus', 1500, 61], ['African elephant', 4000, 70],
];

export const BATS: readonly Animal[] = [
  ["Brandt's bat", 0.007, 41], ['Little brown bat', 0.008, 34], ['Common pipistrelle', 0.005, 16], ['Mexican free-tailed bat', 0.012, 18],
  ['Big brown bat', 0.02, 19], ['Greater horseshoe bat', 0.023, 30], ['Common vampire bat', 0.035, 29], ['Egyptian fruit bat', 0.15, 25],
  ['Indian flying fox', 0.9, 31],
];

export const BIRDS: readonly Animal[] = [
  ['Ruby-throated hummingbird', 0.0035, 9], ['House sparrow', 0.028, 23], ['Budgerigar', 0.035, 21], ['Rock pigeon', 0.35, 35],
  ['Herring gull', 1, 49], ['Laysan albatross', 3, 70],
];

/** Ground mammals that also live long for their size, shown with the birds. */
export const ODD: readonly Animal[] = [['Naked mole-rat', 0.035, 31], ['Human', 70, 122]];

/** The line years = a × kg^b through `pts`, fitted on logarithms by least squares. */
export function fitLine(pts: readonly Animal[]): { a: number; b: number } {
  const xs = pts.map((p) => Math.log10(p[1]));
  const ys = pts.map((p) => Math.log10(p[2]));
  const mx = xs.reduce((s, v) => s + v, 0) / xs.length;
  const my = ys.reduce((s, v) => s + v, 0) / ys.length;
  const sxy = xs.reduce((s, v, i) => s + (v - mx) * (ys[i] - my), 0);
  const sxx = xs.reduce((s, v) => s + (v - mx) ** 2, 0);
  const b = sxy / sxx;
  return { a: Math.pow(10, my - b * mx), b };
}

const LINE = fitLine(GROUND);

/** The lifespan the ground mammals' line expects for an animal of `kg`. */
export const expected = (kg: number) => LINE.a * Math.pow(kg, LINE.b);

/** How many times the line's lifespan an animal reaches. */
export const times = (a: Animal) => a[2] / expected(a[1]);

/** The geometric mean of `times` over a group. */
export const meanTimes = (g: readonly Animal[]) => Math.exp(g.reduce((s, a) => s + Math.log(times(a)), 0) / g.length);

/** Ground mammals to say a weight by, in kg. */
const HEFT: readonly (readonly [string, number])[] = [
  ['a shrew', 0.008], ['a house mouse', 0.02], ['a hamster', 0.1], ['a brown rat', 0.3], ['a squirrel', 0.6], ['a rabbit', 1.8], ['a cat', 4], ['a raccoon', 8],
  ['a sheepdog', 20], ['a wolf', 40], ['a deer', 75], ['a brown bear', 220], ['a horse', 450], ['a giraffe', 900], ['a hippopotamus', 1600], ['an elephant', 4000],
];
export const heft = (kg: number) => HEFT.reduce((best, h) => (Math.abs(Math.log(h[1] / kg)) < Math.abs(Math.log(best[1] / kg)) ? h : best))[0];

/** Whether a ground mammal of `kg` is expected to live about as long as `a` did. */
export const lasts = (kg: number, a: Animal) => Math.abs(Math.log(expected(kg) / a[2])) <= 0.09;

const mass = (kg: number) => (kg < 1 ? `${Number((kg * 1000).toPrecision(2))} g` : `${Number(kg.toPrecision(2)).toLocaleString('en-US')} kg`);

// What the reader should be able to feel: how far out of line a bat is. Size
// sets how long a ground mammal lasts, so ask how big one has to be to last as
// long as a 7 g bat: the reader slides it up the line and passes everything
// from mice to wolves on the way. Then the other bats and the birds show the
// one bat is no freak, which points at flight.
export const lifespanFigure = figure(['placed'], (_ctx, t) => {
  const f = LOOK.frame(W, 292, 4);
  const g = svg('g');
  f.svg.append(g);
  let birds = false;
  let odd = false;
  let kg = 0.007;
  let found = false;
  const brandt = BATS[0];
  const ax = chart({
    x: 40, y: 34, w: 348, h: 196,
    across: { from: 0.0025, to: 6300, marks: [[0.01, '10 g'], [0.1, '100 g'], [1, '1 kg'], [10, '10 kg'], [100, '100 kg'], [1000, '1 t']], name: 'body mass', log: true },
    up: { from: 2, to: 150, marks: [2, 5, 10, 20, 50, 100], name: 'longest known life, years', log: true },
  });
  const line = [0.0025, 6300].map((m) => [m, expected(m)] as const);
  const EDGE = LOOK.paper[0];
  const paint = () => {
    const name = (a: Animal, color: string, dx = 8, dy = 4, anchor?: 'end' | 'middle') => LOOK.ink(ax.X(a[1]) + dx, ax.Y(a[2]) + dy, a[0], { color, anchor, edge: EDGE });
    const all = (list: readonly Animal[], color: string, r: number) => list.map((a) => ax.dot(a[1], a[2], color, r));
    const bx = ax.X(brandt[1]);
    const [bird, noise, model] = [LOOK.deep(COL.bird), LOOK.deep(COL.noise), LOOK.deep(COL.model)];
    const [x, y] = [ax.X(kg), ax.Y(expected(kg))];
    const items: KeyItem[] = [{ text: 'ground mammals', color: COL.data, as: 'dot' }, { text: 'bats', color: COL.call, as: 'dot' }, ...(birds ? [{ text: 'birds', color: COL.bird, as: 'dot' } as KeyItem] : []), { text: 'line', color: COL.model, as: 'dash' }];
    redraw(g,
      ...ax.ground,
      ax.curve(line, COL.model, 2, '7 5'),
      ...all(GROUND, COL.data, 4),
      name(GROUND[13], LOOK.color.soft, 8, -11, 'end'),
      ...(found ? all(BATS, COL.call, 5) : [ax.dot(brandt[1], brandt[2], COL.call, 5.5)]),
      name(brandt, DEEP.call, -2, -11),
      // The ground mammal in hand, and how long one its size is expected to last.
      svg('path', { d: `M${Math.min(x, bx)},${y} H${Math.max(x, bx)}`, stroke: model, 'stroke-width': 1.6, 'stroke-dasharray': '2 4', 'stroke-linecap': 'round' }),
      svg('circle', { cx: x, cy: y, r: 7.5, fill: '#ffffff', stroke: model, 'stroke-width': 3 }),
      LOOK.ink(x > 300 ? 388 : x + 4, y > 190 ? y - 14 : y + 26, `${heft(kg)}: ${Math.round(expected(kg))} years`, { color: model, edge: EDGE, anchor: x > 300 ? 'end' : 'start' }),
      ...(birds ? [...all(BIRDS, COL.bird, 4.4), name(BIRDS[5], bird, -9, -4, 'end')] : []),
      ...(odd ? [...all(ODD, COL.noise, 5), ...LOOK.tag([ax.X(ODD[0][1]), ax.Y(ODD[0][2]) + 5], [ax.X(0.032), ax.Y(11)], ODD[0][0], [], { color: noise }), name(ODD[1], noise, -10, 5, 'end')] : []),
      ...key(40, 284, items, { gap: 22 }),
    );
    f.readout.textContent = !found
      ? lasts(kg, brandt) ? 'About level with the bat.'
        : expected(kg) < brandt[2]
          ? `On the line, a ground mammal the weight of ${heft(kg)} lasts about ${Math.round(expected(kg))} years. The bat outlasts it. Go bigger.`
          : `On the line, a ground mammal the weight of ${heft(kg)} outlasts the bat. Come back down a little.`
      : odd
        ? 'The naked mole-rat lives underground in guarded colonies, and people live in groups that protect them: two other animals that are seldom killed by predators, both far above the line.'
        : birds
          ? `Birds sit above the line too, about ${meanTimes(BIRDS).toFixed(1)} times it on average. Flight is the thing bats and birds share.`
          : `Only a ground mammal of about 220 kg, some 30,000 times its weight, lasts as long as the bat. The bat lived ${Math.round(times(brandt))} times what the line gives its size. The other bats average ${meanTimes(BATS).toFixed(1)} times.`;
  };
  const size = slider('Size of a ground mammal', { value: kg, min: 0.007, max: 4000, scale: 'log', show: mass, onInput: (v) => { kg = v; paint(); }, color: 'model' });
  // Only a size the reader stops at counts, not one passed on the way.
  size.node.addEventListener('change', () => {
    if (found || !lasts(kg, brandt)) return;
    found = true;
    which.node.style.display = '';
    paint();
    t.done();
  });
  const which = toggles(['Add birds', 'Add two odd ones out'], [false, false], (on) => { birds = on[0]; odd = on[1]; paint(); });
  which.node.style.display = 'none';
  f.controls.append(size.node, which.node);
  paint();
  return f.node;
});

// ---- Colony recovery ---------------------------------------------------------------------------------------

/**
 * A colony of little brown bats, counted as a share of what its roost can
 * hold. Each year 85% of adult females survive; each has `pups` pups, half of
 * them female, and at low numbers half the young survive their first year.
 * So the colony can grow at most by r = pups × 0.25 - 0.15 a year (10% with
 * one pup), slowing as it fills the roost (logistic growth).
 */
export const COLONY = { survival: 0.85, firstYear: 0.5, lossAt: 5, years: 60 } as const;

export const growthRate = (pups: number) => pups * 0.5 * COLONY.firstYear - (1 - COLONY.survival);

/**
 * The colony at the start of each year for COLONY.years years: `loss` (a
 * share) dies at once in year COLONY.lossAt, and from then on `extra` (a
 * share) more die every year.
 */
export function colony(pups: number, loss: number, extra: number): number[] {
  const r = growthRate(pups);
  let n = 1;
  const out: number[] = [];
  for (let y = 0; y <= COLONY.years; y++) {
    if (y === COLONY.lossAt) n *= 1 - loss;
    out.push(n);
    const hit = y >= COLONY.lossAt ? extra : 0;
    n = Math.max(0, n + r * n * (1 - n) - hit * n);
  }
  return out;
}

/** Years after the loss until the colony is back to 90%, or null if it never is. */
export function recovery(run: readonly number[]): number | null {
  const k = run.findIndex((v, y) => y > COLONY.lossAt && v >= 0.9);
  return k < 0 ? null : k - COLONY.lossAt;
}

/**
 * Mice after the same loss: a female can breed at six weeks and raise a
 * litter of five or six a month, so at low numbers the population can more
 * than double in a month (logistic growth at 0.8 a month). Months to 90%.
 */
export function mouseMonths(loss: number): number {
  let n = 1 - loss;
  let m = 0;
  while (n < 0.9 && m < 600) {
    n += 0.8 * n * (1 - n);
    m++;
  }
  return m;
}

/** The mice as a share of a full colony, `m` months after the loss. */
export function mice(loss: number, m: number): number {
  let n = 1 - loss;
  for (let k = 0; k < Math.min(m, 600); k++) n += 0.8 * n * (1 - n);
  return n;
}

/** The bad winter that hits both colonies. */
const LOSS = 0.9;

// What the reader should be able to feel: the same blow is over in months for
// mice and lasts a bat colony a working lifetime, because a bat has one pup a
// year. A colony that mends so slowly has no slack: a few more deaths a year
// and it never comes back. Both colonies are lanes of animals, so the race is
// seen before it is read off the chart.
export const colonyFigure = figure(['fail'], (ctx, t) => {
  const f = LOOK.frame(W, 326, 4);
  const g = svg('g');
  f.svg.append(g);
  let pups = 1;
  let extra = 0;
  const at = COLONY.lossAt;
  const LAST = COLONY.years - at;
  let after = 0; // years since the loss
  const ax = chart({
    x: 48, y: 118, w: 340, h: 144,
    across: { from: 0, to: COLONY.years, marks: [0, 10, 20, 30, 40, 50].map((y) => [y + at, `${y}`] as const), name: 'years after the loss' },
    up: { from: 0, to: 1.12, marks: [[0, '0%'], [0.5, '50%'], [1, '100%']], name: 'share of the old size' },
  });
  /** A mouse on its feet, nose to the right, 26 across. */
  const mouse = (x: number, y: number, on: boolean) => {
    const line = on ? '#5f566b' : LOOK.color.soft;
    return svg('g', { transform: `translate(${x} ${y})`, fill: on ? '#9a90a3' : 'none', stroke: line, 'stroke-width': on ? 1.2 : 1, 'stroke-linejoin': 'round', opacity: on ? 1 : 0.4 },
      svg('path', { d: 'M-8,6 C-15,7 -15,-1 -11,-5', fill: 'none', 'stroke-linecap': 'round' }),
      svg('path', { d: 'M-8,7 C-12,-1 -6,-7 1,-6 C6,-6 10,-2 13,3 C13,5 11,7 8,7 Z' }),
      svg('circle', { cx: 3, cy: -6, r: 3.6 }),
      ...(on ? [svg('circle', { cx: 8, cy: -0.5, r: 1.1, fill: line, stroke: 'none' })] : []));
  };
  const paint = () => {
    const run = colony(pups, LOSS, extra);
    const back = recovery(run);
    const r = growthRate(pups);
    const good = LOOK.deep(COL.good);
    const fungus = LOOK.deep(COL.fungus);
    const months = mouseMonths(LOSS);
    const bats = run[at + after];
    const mouseShare = mice(LOSS, after * 12);
    const home = open() && back !== null && after >= back;
    const x = back === null ? 0 : ax.X(at + back);
    const pts = run.slice(0, at + after + 1).map((v, y) => [y, v] as const);
    const TOP: (readonly [number, number])[] = [[0, 1], [at, 1], [at, 1 - LOSS]];
    const miceLine = after ? [...TOP, ...Array.from({ length: 12 }, (_, m) => [at + (m + 1) / 12, mice(LOSS, m + 1)] as const), [at + after, 1] as const] : TOP;
    /** Ten places, each a tenth of the colony. */
    const lane = (y: number, share: number, draw: (x: number, y: number, on: boolean) => SVGElement) => Array.from({ length: 10 }, (_, k) => draw(68 + k * 34, y, k < Math.round(Math.min(1, share) * 10)));
    redraw(g,
      LOOK.ink(12, 28, 'mice'), ...lane(24, mouseShare, mouse),
      LOOK.ink(12, 70, 'bats'), ...lane(65, bats, (px, py, on) => svg('g', { opacity: on ? 1 : 0.35 }, roosting(px, py, 1.4, on ? COL.bat : 'none', on ? COL.bat : LOOK.color.soft, on ? 1.2 : 0.9))),
      ...ax.ground,
      svg('path', { d: `M${ax.X(at)},${ax.Y(1)} V${ax.Y(1 - LOSS)}`, stroke: COL.fungus, 'stroke-width': 9, opacity: 0.45 }),
      ax.curve(miceLine, LOOK.color.soft, 1.8, '6 4'),
      after ? ax.between(pts, [[0, 0], [at + after, 0]], COL.bat, 0.12) : null,
      ax.curve(pts, COL.bat, 3),
      LOOK.ink(ax.X(at) + 14, ax.Y(0.82), 'both lose nine in ten', { color: fungus }),
      home ? svg('path', { d: `M${ax.X(at)},${ax.Y(0.06)} H${x} M${ax.X(at)},${ax.Y(0.06) - 4} v8 M${x},${ax.Y(0.06) - 4} v8`, stroke: good, 'stroke-width': 1.6 }) : null,
      home ? LOOK.ink(x > 330 ? x - 8 : Math.max(x + 10, ax.X(at) + 40), x > 330 ? ax.Y(0.13) : ax.Y(0.03), `${back} years`, { color: good, anchor: x > 330 ? 'end' : 'start', edge: LOOK.paper[0] }) : null,
      home ? ax.dot(at + back!, run[at + back!], COL.good, 5.5) : null,
      ...key(48, 318, [{ text: 'bat colony', color: COL.bat }, { text: 'mouse colony', color: LOOK.color.soft, as: 'dash' }]),
    );
    if (!open()) return;
    const fails = extra >= r;
    const now = `${Math.round(bats * 100)}%`;
    const next = extra === 0 ? ' Now raise the extra deaths until the colony never comes back.' : '';
    f.readout.textContent = fails
      ? `Even at its best this colony adds ${Math.round(r * 100)} bats a year for every 100. Losing ${Math.round(extra * 100)} more in every 100, it dwindles however long you wait.`
      : after === 0
        ? 'The day after. Press Play and watch the two lanes.'
        : after < 5 && back !== null && after < back
          ? `Year ${after}: the mice were back within ${months} months. The bats stand at ${now} of their old number.`
          : back === null
            ? `Year ${after}: the colony stands at ${now} of its old size. With ${Math.round(extra * 100)}% extra deaths a year it never gets back to 90%.${after < LAST ? '' : ' A little more and it dies out.'}`
            : home
              ? `The bats took ${back} years to get back to nine tenths of their old number. The mice took ${months} months.${next}`
              : `Year ${after}: the mice are long back. The bats stand at ${now} of their old number.`;
    if (fails) t.done();
  };
  const ps = slider('Pups per female a year', 1, 4, 0.5, pups, (v) => `${v}`, (v) => { pups = v; whole(); }, 'bat');
  const ys = slider('Years after the loss', 0, LAST, 1, after, (v) => `${v}`, (v) => { after = v; paint(); }, 'ink');
  const xs = slider('Extra deaths each year', 0, 0.2, 0.01, extra, (v) => `${Math.round(v * 100)}%`, (v) => { extra = v; whole(); }, 'cost');
  const play = player(ys, ctx, { seconds: 12 });
  /** A change to the colony shows its whole future at once. */
  const whole = () => { play.pause(); if (after < LAST) ys.set(LAST); paint(); };
  f.controls.append(play.node, ys.node, ps.node, xs.node);
  const open = guessFirst(t, f, {
    ask: 'A bad winter kills nine in ten of each colony. Mice have a litter every month and soon fill their colony again. On the day they do, how are the bats?',
    version: 2,
    options: ['Nearly back too', 'About halfway back', 'Hardly any better'],
    answer: 2,
    why: [
      'To keep up, a bat would need young every month. It has one pup a year.',
      'Halfway would take several good summers. The mice are done before the bats have had one.',
      'The mice need only months. By then the bats have had one season’s pups at most, one to a mother.',
    ],
    sliders: [ps, ys, xs],
    hidden: [play.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Rabies in plain numbers (still) -----------------------------------------------------------------------

/** Out of 200 bats: how many have rabies among wild bats caught at random, and among bats sent in for testing. */
export const RABIES = { wild: 1, submitted: 11, of: 200 } as const;

/**
 * What the reader should be able to work out: a bat someone can pick up is
 * far likelier to be ill than a bat in the sky, because the ill ones are the
 * ones that get picked up. Two samples of 200, side by side.
 */
export const rabiesStill = () => {
  const s = LOOK.still(W, 307);
  const grid = (x0: number, sick: number, title: string, share: string, note: string) => {
    s.svg.append(LOOK.ink(x0, 24, title));
    // Spread the sick ones through the grid, not in one corner.
    const marked = new Set(Array.from({ length: sick }, (_, k) => Math.floor(((k + 0.5) * RABIES.of) / sick)));
    for (let k = 0; k < RABIES.of; k++) {
      const ill = marked.has(k);
      s.svg.append(svg('circle', { cx: (x0 + 5 + (k % 20) * 9).toFixed(1), cy: 42 + Math.floor(k / 20) * 9.4, r: ill ? 4.4 : 3.1, fill: ill ? COL.bad : 'none', stroke: ill ? LOOK.color.ink : '#9486ad', 'stroke-width': ill ? 1.3 : 1.1 }));
    }
    s.svg.append(LOOK.ink(x0, 152, share, { as: 'title' }), ...para(x0, 170, note, 29));
  };
  grid(12, RABIES.wild, 'Wild bats, caught at random', 'Under 1%', 'About one bat in 200 has rabies (filled).');
  grid(210, RABIES.submitted, 'Bats sent in for testing', 'About 5 to 6%', 'Found grounded, sick or in houses, so more are ill.');
  s.svg.append(
    svg('path', { d: 'M12,204 H388', stroke: LOOK.color.soft, 'stroke-width': 0.8, opacity: 0.6 }),
    LOOK.ink(12, 226, 'People in the United States who die of rabies:'),
    LOOK.ink(12, 243, 'one to three a year, most of them infected by bats.'),
    ...para(12, 264, 'Rabies can be prevented after a bite with vaccine, but not cured once symptoms start. Never pick up a bat with bare hands.', 62),
  );
  return { node: s.node };
};

export const FIGS: Record<string, FigureFactory> = {
  lifespan: lifespanFigure,
  'colony-recovery': colonyFigure,
  'rabies-numbers': rabiesStill,
};
