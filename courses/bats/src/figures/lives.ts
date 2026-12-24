// Lesson 8, Long lives, slow births: lifespan against body mass for ground
// mammals, bats and birds (guess first where a 7 g bat falls); how fast a bat
// colony and a mouse population recover from a loss; and rabies in plain
// numbers (a still).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, type FigureFactory, guessFirst, slider, toggles } from './kit';
import { DEEP, LOOK } from './look';
import { chart, key, para, type KeyItem } from './parts';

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

// What the reader should be able to work out: size predicts how long a ground
// mammal lives, and bats break the rule by several times. Birds do too, which
// points at flight.
export const lifespanFigure = figure(['placed'], (_ctx, t) => {
  const f = LOOK.frame(W, 292, 4);
  const g = svg('g');
  f.svg.append(g);
  let birds = false;
  let odd = false;
  const brandt = BATS[0];
  const ax = chart({
    x: 40, y: 34, w: 348, h: 196,
    across: { from: 0.0025, to: 6300, marks: [[0.01, '10 g'], [0.1, '100 g'], [1, '1 kg'], [10, '10 kg'], [100, '100 kg'], [1000, '1 t']], name: 'body mass', log: true },
    up: { from: 2, to: 150, marks: [2, 5, 10, 20, 50, 100], name: 'longest known life, years', log: true },
  });
  const line = [0.0025, 6300].map((kg) => [kg, expected(kg)] as const);
  const EDGE = LOOK.paper[0];
  const paint = () => {
    const shown = open();
    const name = (a: Animal, color: string, dx = 8, dy = 4, anchor?: 'end' | 'middle') => LOOK.ink(ax.X(a[1]) + dx, ax.Y(a[2]) + dy, a[0], { color, anchor, edge: EDGE });
    const all = (list: readonly Animal[], color: string, r: number) => list.map((a) => ax.dot(a[1], a[2], color, r));
    const bx = ax.X(brandt[1]);
    const [bird, noise] = [LOOK.deep(COL.bird), LOOK.deep(COL.noise)];
    const items: KeyItem[] = [{ text: 'ground mammals', color: COL.data, as: 'dot' }, ...(shown ? [{ text: 'bats', color: COL.call, as: 'dot' } as KeyItem] : []), ...(shown && birds ? [{ text: 'birds', color: COL.bird, as: 'dot' } as KeyItem] : []), { text: 'line', color: COL.model, as: 'dash' }];
    redraw(g,
      ...ax.ground,
      ax.curve(line, COL.model, 2, '7 5'),
      ...all(GROUND, COL.data, 4),
      name(GROUND[1], LOOK.color.soft, -2, 20),
      name(GROUND[13], LOOK.color.soft, 8, -11, 'end'),
      ...(shown ? [
        svg('path', { d: `M${bx},${ax.Y(expected(brandt[1]))} V${ax.Y(brandt[2]) + 7}`, stroke: COL.call, 'stroke-width': 1.6 }),
        ...all(BATS, COL.call, 5),
        name(brandt, DEEP.call, -2, -11),
        LOOK.ink(bx + 5, ax.Y(7.2), `× ${Math.round(times(brandt))}`, { color: DEEP.call, edge: EDGE }),
      ] : [
        svg('rect', { x: bx - 7, y: 34, width: 14, height: 196, fill: COL.call, opacity: 0.2 }),
        LOOK.ink(bx + 13, ax.Y(76), 'Brandt’s bat, 7 g:', { color: DEEP.call }), LOOK.ink(bx + 13, ax.Y(76) + 16, 'how high?', { color: DEEP.call }),
      ]),
      ...(shown && birds ? [...all(BIRDS, COL.bird, 4.4), name(BIRDS[5], bird, -9, -4, 'end')] : []),
      ...(shown && odd ? [...all(ODD, COL.noise, 5), ...LOOK.tag([ax.X(ODD[0][1]) , ax.Y(ODD[0][2]) + 5], [ax.X(0.032), ax.Y(11)], ODD[0][0], [], { color: noise }), name(ODD[1], noise, -10, 5, 'end')] : []),
      ...key(40, 284, items, { gap: 22 }),
    );
    if (!shown) return;
    const b = meanTimes(BATS);
    f.readout.textContent = odd
      ? `The naked mole-rat lives underground in guarded colonies, and people live in groups that protect them: two other animals that are seldom killed by predators, both far above the line.`
      : birds
        ? `Birds sit above the line too, about ${meanTimes(BIRDS).toFixed(1)} times it on average. Flight is the thing bats and birds share.`
        : `Brandt's bat reaches 41 years, about ${Math.round(times(brandt))} times what the line gives a 7 g mammal. The bats here average ${b.toFixed(1)} times the line; a mouse falls a little below it.`;
    t.done();
  };
  const which = toggles(['Add birds', 'Add two odd ones out'], [false, false], (on) => { birds = on[0]; odd = on[1]; paint(); });
  f.controls.append(which.node);
  const open = guessFirst(t, f, {
    ask: "The dashed line is how long a ground mammal of each size can live. How long can a 7 g Brandt's bat live?",
    options: ['About 4 years, on the line', 'About 10 years', 'About 40 years'],
    answer: 2,
    sliders: [],
    buttons: which.buttons,
    hidden: [which.node],
    after: () => paint(),
  });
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

// What the reader should be able to work out: one pup a year caps how fast a
// colony can grow, near 10% a year, so a big loss takes decades to mend and a
// few extra deaths a year are enough that it never does.
export const colonyFigure = figure(['fail'], (_ctx, t) => {
  const f = LOOK.frame(W, 264, 4);
  const g = svg('g');
  f.svg.append(g);
  let pups = 1;
  let loss = 0.9;
  let extra = 0;
  const ax = chart({
    x: 48, y: 34, w: 340, h: 166,
    across: { from: 0, to: COLONY.years, marks: [0, 10, 20, 30, 40, 50, 60], name: 'years' },
    up: { from: 0, to: 1.12, marks: [[0, '0%'], [0.5, '50%'], [1, '100%']], name: 'colony, share of its old size' },
  });
  const at = COLONY.lossAt;
  const paint = () => {
    const run = colony(pups, loss, extra);
    const mouse = mouseMonths(loss);
    const mice: (readonly [number, number])[] = [[0, 1], [at, 1], [at, 1 - loss], [at + Math.max(mouse, 1) / 12, 0.9], [at + 1.5, 1], [COLONY.years, 1]];
    const back = recovery(run);
    const r = growthRate(pups);
    const good = LOOK.deep(COL.good);
    const fungus = LOOK.deep(COL.fungus);
    const x = back === null ? 0 : ax.X(at + back);
    const pts = run.slice(0, open() ? run.length : at + 1).map((v, y) => [y, v] as const);
    redraw(g,
      ...ax.ground,
      svg('path', { d: `M${ax.X(at)},${ax.Y(1)} V${ax.Y(1 - loss)}`, stroke: COL.fungus, 'stroke-width': 9, opacity: 0.45 }),
      ax.curve(mice, LOOK.color.soft, 1.8, '6 4'),
      // Before the guess, only the years up to the loss: the recovery is the answer.
      open() ? ax.between(pts, [[0, 0], [COLONY.years, 0]], COL.bat, 0.12) : null,
      ax.curve(pts, COL.bat, 3),
      LOOK.ink(ax.X(at) + 14, ax.Y(0.8), `loss of ${Math.round(loss * 100)}%`, { color: fungus }),
      open() && back !== null ? svg('path', { d: `M${ax.X(at)},${ax.Y(0.06)} H${x} M${ax.X(at)},${ax.Y(0.06) - 4} v8 M${x},${ax.Y(0.06) - 4} v8`, stroke: good, 'stroke-width': 1.6 }) : null,
      open() && back !== null ? LOOK.ink(x > 330 ? x - 8 : Math.max(x + 10, ax.X(at) + 40), x > 330 ? ax.Y(0.12) : ax.Y(0.03), `${back} years`, { color: good, anchor: x > 330 ? 'end' : 'start', edge: LOOK.paper[0] }) : null,
      open() && back !== null ? ax.dot(at + back, run[at + back], COL.good, 5.5) : null,
      ...key(48, 254, [{ text: 'bat colony', color: COL.bat }, { text: 'mice after the same loss', color: LOOK.color.soft, as: 'dash' }]),
    );
    if (!open()) return;
    const fails = extra >= r;
    const next = extra === 0 ? ' Now raise the extra deaths each year until it never comes back.' : '';
    f.readout.textContent = fails
      ? `The colony can add at most ${Math.round(r * 100)}% a year, and ${Math.round(extra * 100)}% more die every year: it dwindles away however long you wait.`
      : back === null
        ? `With ${pups} pup${pups === 1 ? '' : 's'} a year and ${Math.round(extra * 100)}% extra deaths, the colony is still below 90% after ${COLONY.years - COLONY.lossAt} years. Mice are back in ${mouse} months.${next}`
        : `Back to 90% after ${back} years${extra > 0 ? `, settling lower because of the extra deaths` : ''}. Mice, with litters every month, are back in ${mouse} month${mouse === 1 ? '' : 's'}.${next}`;
    if (fails) t.done();
  };
  const ps = slider('Pups per female a year', 1, 4, 0.5, pups, (v) => `${v}`, (v) => { pups = v; paint(); }, 'bat');
  const ls = slider('One bad winter kills', 0, 0.95, 0.05, loss, (v) => `${Math.round(v * 100)}%`, (v) => { loss = v; paint(); }, 'fungus');
  const xs = slider('Then extra deaths each year', 0, 0.2, 0.01, extra, (v) => `${Math.round(v * 100)}%`, (v) => { extra = v; paint(); }, 'cost');
  f.controls.append(ps.node, ls.node, xs.node);
  const open = guessFirst(t, f, {
    ask: 'A colony of little brown bats, one pup a year each, loses 90% of its members in one bad winter. Then the disease is gone. How long until it is back to 90% of its old size?',
    options: ['A few years', 'About ten years', 'Several decades'],
    answer: 2,
    sliders: [ps, ls, xs],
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
