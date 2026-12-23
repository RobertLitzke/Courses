// Lesson 4, The hare and the lynx: two coupled stocks that cycle, and
// Volterra's fish.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { axes, COL, figure, guessFirst, player, run, slider, toggles, type Axes } from './kit';
import { LOOK, ridge } from './look';
import { crowd } from './silhouettes';
import { block, deep, rule } from './chart';
import { row } from './shapes';

const W = 400;

/** Pelts traded to the Hudson's Bay Company, thousands, 1900 to 1920, as most textbooks reprint them (after MacLulich 1937). */
export const LEDGERS: readonly (readonly [number, number, number])[] = [
  [1900, 30, 4], [1901, 47.2, 6.1], [1902, 70.2, 9.8], [1903, 77.4, 35.2], [1904, 36.3, 59.4], [1905, 20.6, 41.7], [1906, 18.1, 19], [1907, 21.4, 13],
  [1908, 22, 8.3], [1909, 25.4, 9.1], [1910, 27.1, 7.4], [1911, 40.3, 8], [1912, 57, 12.3], [1913, 76.6, 19.5], [1914, 52.3, 45.7], [1915, 19.5, 51.1],
  [1916, 11.2, 29.7], [1917, 7.6, 15.8], [1918, 14.6, 9.7], [1919, 16.2, 10.1], [1920, 24.7, 8.6],
];

export interface Cycle {
  /** Hares born per hare per year, with plenty of food and no lynx. */
  births: number;
  /** How good the lynx are at catching hares. */
  hunting: number;
  /** Hares limited by their own food too. */
  food: boolean;
  /** Share of each kind taken each year by people (Volterra's fishing). */
  harvest?: number;
}

/** Lotka and Volterra's two equations, in thousands, stepped every 0.02 year for `years` years from the ledgers' 1900 numbers. */
export function cycle(c: Cycle, years: number): number[][] {
  const lynxDeath = 0.8;
  const convert = 0.55;
  const f = c.harvest ?? 0;
  return run(([h, l]) => [
    h * (c.births - f - c.hunting * l - (c.food ? (c.births * h) / 160 : 0)),
    l * (convert * c.hunting * h - lynxDeath - f),
  ], [30, 4], 0.02, Math.round(years / 0.02));
}

/** Years of the peaks of kind `k` (0 hares, 1 lynx) in a run, up to its end. */
const peaks = (runs: readonly number[][], k: 0 | 1): number[] =>
  runs.flatMap((y, i) => (i > 0 && i < runs.length - 1 && y[k] > runs[i - 1][k] && y[k] >= runs[i + 1][k] ? [i * 0.02] : []));

/**
 * What the reader should be able to work out: lynx peak after hares, because
 * they go on breeding while hares last, and the loop is that lag drawn as one
 * line. The hills carry the timing, a bracket measures the lag, and rows of
 * animals give the numbers at the chosen year.
 */
export const cycleFigure = figure(['loop'], (ctx, t) => {
  const f = LOOK.frame(W, 290, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  const c: Cycle = { births: 0.5, hunting: 0.025, food: false };
  let year = 0;
  let ledgers = false;
  let runs = cycle(c, 40);
  const paint = () => {
    const upto = runs.slice(0, Math.round(year / 0.02) + 1);
    const now = upto[upto.length - 1];
    const time = axes({ x: 34, y: 30, w: 216, h: 146, xmin: 0, xmax: 40, ymin: 0, ymax: 200 });
    const phase = axes({ x: 292, y: 62, w: 90, h: 114, xmin: 0, xmax: 200, ymin: 0, ymax: 100 });
    const over = { edge: LOOK.paper[0] };
    const thin = upto.filter((_, i) => i % 5 === 0 || i === upto.length - 1);
    const series = (k: 0 | 1) => thin.map((y, i) => [Math.min(year, i * 0.1), y[k]] as const);
    const grid = (ax: Axes, xs: number[], ys: number[]) => [
      ...ys.flatMap((v) => [line(ax.o.x, ax.Y(v), ax.o.x + ax.o.w, ax.Y(v), v ? COL.grid : COL.ink, v ? 1 : 1.2), soft(ax.o.x - 5, ax.Y(v) + 4, String(v), { anchor: 'end' })]),
      ...xs.map((v) => soft(ax.X(v), ax.o.y + ax.o.h + 15, String(v), { anchor: 'middle' })),
    ];
    const hare = peaks(upto, 0).pop();
    const lynx = peaks(upto, 1).pop();
    const lag = hare !== undefined && lynx !== undefined && lynx > hare ? lynx - hare : 0;
    const drop = (at: number, k: 0 | 1, color: string) => line(time.X(at), 30, time.X(at), time.Y(runs[Math.round(at / 0.02)][k]), color, 1, { 'stroke-dasharray': '3 2' });
    redraw(g,
      soft(8, 18, 'thousands'),
      ...grid(time, [0, 10, 20, 30], [0, 100, 200]),
      soft(250, 191, 'years', { anchor: 'end' }),
      ...ridge(time, series(0), COL.prey),
      ...ridge(time, series(1), COL.predator),
      ...(ledgers ? ([[1, COL.prey], [2, COL.predator]] as const).flatMap(([k, color]) => LEDGERS.map((r) => svg('circle', { cx: time.X(r[0] - 1900), cy: time.Y(r[k]), r: 2.6, fill: k === 1 ? LOOK.paper[0] : color, stroke: color, 'stroke-width': 1.5 }))) : []),
      ...(ledgers ? [soft(392, 262, 'dots: pelts, 1900 to 1920', { anchor: 'end' })] : []),
      line(time.X(year), 30, time.X(year), 176, COL.ink, 1, { opacity: year ? 0.45 : 0 }),
      ...(lag ? [drop(hare!, 0, COL.prey), drop(lynx!, 1, COL.predator), line(time.X(hare!), 31, time.X(lynx!), 31, COL.ink, 2.6), lynx! < 28 ? ink(time.X(lynx!) + 6, 35, `${lag.toFixed(1)} years`, over) : ink(time.X(hare!) - 6, 35, `${lag.toFixed(1)} years`, { anchor: 'end', ...over })] : []),
      // The same run as a loop.
      ink(292, 18, 'The same run'),
      ink(292, 33, 'as a loop'),
      soft(292, 54, 'lynx'),
      ...grid(phase, [0, 100, 200], [0, 100]),
      line(292, 62, 292, 176, COL.ink, 1.2),
      soft(340, 207, 'hares', { anchor: 'middle' }),
      phase.path(thin.map((y) => [y[0], y[1]] as const), COL.model, 2),
      svg('circle', { cx: phase.X(now[0]), cy: phase.Y(now[1]), r: 4.5, fill: COL.model, stroke: LOOK.paper[0], 'stroke-width': 1.5 }),
      // The numbers at this year, one animal to every ten thousand.
      ...([['hare', 'hares', now[0], COL.prey, 238], ['lynx', 'lynx', now[1], COL.predator, 262]] as const).flatMap(([kind, name, n, color, y]) => [
        ink(8, y, `${Math.round(n)} thousand ${name}`),
        ...crowd(kind, 134, y + 1, n, 10, kind === 'hare' ? 15.5 : 12.5, 13.2, color),
      ]),
      soft(136, 281, 'one drawn = 10 thousand'),
    );
    if (!open()) return;
    f.readout.textContent = year < 1
      ? 'Lynx are born from hares eaten, and starve when hares are few. Press Play.'
      : lag
        ? `Hares peaked in year ${Math.round(hare!)}, lynx about ${lag.toFixed(1)} years later. ${c.food ? 'With the hares short of food too, the swings shrink and the loop spirals in.' : year < 12 ? 'With hares scarce the lynx starve, and then the hares can climb again.' : 'The loop closes on itself: neither kind runs out, and neither settles.'}`
        : `Year ${Math.round(year)}: ${Math.round(now[0])} thousand hares, ${Math.round(now[1])} thousand lynx${hare !== undefined ? '. Hares are past their peak, and lynx are still rising.' : `. Hares are rising, and lynx are ${now[1] > upto[Math.max(0, upto.length - 10)][1] ? 'rising after them' : 'still going hungry'}.`}`;
    if (year >= 20) t.done();
  };
  const rerun = () => { runs = cycle(c, 40); paint(); };
  const years = slider('Year', 0, 40, 0.5, 0, (v) => `${Math.round(v)}`, (v) => { year = v; paint(); }, 'model');
  const play = player(years, ctx, { seconds: 12 });
  const hunting = slider('A thousand lynx catch', 0.022, 0.04, 0.001, c.hunting, (v) => `${(v * 100).toFixed(1)}% of hares a year`, (v) => { c.hunting = v; rerun(); }, 'predator');
  const sw = toggles(['Hares’ food limit', 'Fur records'], [false, false], (on) => { c.food = on[0]; ledgers = on[1]; rerun(); });
  f.controls.append(play.node, years.node, hunting.node, sw.node);
  const open = guessFirst(t, f, {
    ask: 'When the hares are at their peak, what are the lynx doing?',
    options: ['At their peak too', 'Still rising', 'Already falling'],
    answer: 1,
    reveal: 'done',
    sliders: [years, hunting],
    buttons: sw.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Volterra's fish ----------------------------------------------------------------------

/** The averages over a cycle, which are the model's balance point: prey (m + f) / (c b), predators (a - f) / b. */
export const averages = (fishing: number) => {
  const a = 0.5;
  const b = 0.025;
  const cb = 0.55 * b;
  return { prey: (0.8 + fishing) / cb, predators: Math.max(0, (a - fishing) / b) };
};

/**
 * What the reader should be able to work out: nets that take both kinds alike
 * leave more prey, because the predators lose their food as well as their
 * lives. Each row of fish is a bar, long as the average number; the dashed
 * line is where it stood with no fishing, and the split bar is what Volterra
 * had to explain, the share of sharks landed.
 */
export const fishingFigure = figure(['fished'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let fishing = 0;
  const X = (n: number) => 14 + n * 3.7;
  const none = averages(0);
  const paint = () => {
    const now = averages(fishing);
    const share = now.predators / (now.prey + now.predators);
    const cut = 14 + 370 * (1 - share);
    const band = (y: number, name: string, v: number, was: number, shapeOf: 'fish' | 'shark', color: string) => [
      ink(14, y, `${name}: ${Math.round(v)} thousand`, { color: deep(color) }),
      block(14, y + 10, 370, 32, '#ffffff', { opacity: 0.4 }),
      ...row(shapeOf, 14, y + 26, v, 10, 33, 37, color),
      rule(X(was), y + 6, X(was), y + 46, LOOK.color.ink, 1.4, '4 3'),
      ...(fishing ? [soft(X(was) + 6, v > was ? y + 4 : y + 30, 'with no fishing')] : []),
    ];
    redraw(g,
      soft(14, 18, 'Average over a cycle. One drawn = 10 thousand.'),
      ...band(44, 'Prey fish', now.prey, none.prey, 'fish', COL.prey),
      ...band(114, 'Sharks and rays', now.predators, none.predators, 'shark', COL.predator),
      ...[0, 25, 50, 75, 100].flatMap((n) => [rule(X(n), 164, X(n), 169, LOOK.color.ink, 1.2), soft(X(n), 183, n === 100 ? '100 thousand' : String(n), { anchor: n === 100 ? 'end' : n ? 'middle' : 'start' })]),
      rule(14, 164, 384, 164, LOOK.color.ink, 1.3),
      ink(14, 212, 'What the nets bring up'),
      block(14, 220, cut - 14, 18, COL.prey), block(cut, 220, 384 - cut, 18, COL.predator),
      ink(384, 212, `${Math.round(share * 100)}% sharks and rays`, { anchor: 'end', color: deep(COL.predator) }),
      ...(fishing ? [rule(14 + 370 * (1 - none.predators / (none.prey + none.predators)), 216, 14 + 370 * (1 - none.predators / (none.prey + none.predators)), 242, LOOK.color.ink, 1.4, '4 3')] : []),
      soft(14, 254, 'prey fish'),
    );
    if (!open()) return;
    f.readout.textContent = fishing === 0
      ? 'No fishing. Now fish: each year nets take the same share of every kind.'
      : `Fishing takes ${Math.round(fishing * 100)}% of each kind a year. The prey average rises to ${Math.round(now.prey)} thousand and the predators’ falls to ${Math.round(now.predators)} thousand: fishing hurts the predators more, because it also takes their food.`;
    if (fishing >= 0.3) t.done();
  };
  const s = slider('Fishing', 0, 0.45, 0.01, 0, (v) => `${Math.round(v * 100)}% a year`, (v) => { fishing = v; paint(); }, 'sea');
  f.controls.append(s.node);
  const open = guessFirst(t, f, {
    ask: 'Nets take the same share of every kind of fish, prey and predator alike. Fish harder: what happens to the average number of prey fish?',
    options: ['It falls', 'It rises', 'It stays the same'],
    answer: 1,
    sliders: [s],
    after: () => paint(),
  });
  paint();
  return f.node;
});

