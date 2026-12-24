// Lesson 5, A drought on Daphne Major: selection on beak depth, and whether
// it passes to the chicks.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng, type Rng } from 'didactics/rng';
import { block, chart, deep, key, path, spot } from './chart';
import { button, COL, figure, guessFirst, slider, toggles } from './kit';
import { LOOK } from './look';

const W = 400;

/** A normal draw (Box-Muller). */
const normal = (rng: Rng, mean: number, sd: number) => mean + sd * Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());

export const START_MEAN = 9.4;
const SD = 0.75;
const BIRDS = 1200;

/** The chance a finch of beak depth `d` mm lives through a drought year, when only big hard seeds are left. */
export const survives = (d: number) => 0.5 / (1 + Math.exp(-(d - 10) / 0.6));

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

/**
 * Chicks from random pairs of `parents`: each chick's beak is the old
 * population mean plus `h2` of its parents' average's lead over it, plus the
 * scatter that heredity doesn't pass on.
 */
export function breed(parents: readonly number[], h2: number, n: number, rng: Rng, base = START_MEAN): number[] {
  if (parents.length < 2) return [];
  return Array.from({ length: n }, () => {
    const a = parents[Math.floor(rng() * parents.length)];
    const b = parents[Math.floor(rng() * parents.length)];
    const mid = (a + b) / 2;
    return normal(rng, base + h2 * (mid - base), SD * Math.sqrt(1 - h2 * h2 / 2));
  });
}

type Stage = 'before' | 'after' | 'chicks';

/** A finch's head from the side, its beak `depth` mm deep, drawn 2.2 units to a millimeter. */
const finch = (x: number, y: number, depth: number, color: string): SVGElement[] => {
  const d = depth * 1.1;
  return [
    path(`M${x - 24},${y + 15} Q${x - 22},${y - 13} ${x - 4},${y - 13} Q${x + 7},${y - 13} ${x + 9},${y - d * 0.55} L${x + 9},${y + d * 0.75} Q${x + 3},${y + 11} ${x + 5},${y + 15} Z`, color),
    path(`M${x + 8},${y - d} Q${x + 24},${y - d * 0.55} ${x + 30},${y + 3} Q${x + 18},${y + d} ${x + 8},${y + d} Z`, '#57503f'),
    path(`M${x + 8},${y + 2} L${x + 29},${y + 3}`, 'none', { stroke: LOOK.paper[0], 'stroke-width': 1 }),
    spot(x + 1, y - 5, 1.8, LOOK.paper[0]),
  ];
};

/**
 * What the reader should be able to work out: the average moved because the
 * shallow beaks died, not because any beak grew, and it stays moved only if
 * chicks take after their parents. So the flock from before stays behind as
 * a pale shape, and the three averages are kept in a row.
 */
export const droughtFigure = figure(['shift'], (_ctx, t) => {
  const f = LOOK.frame(W, 292, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let rng = makeRng(1977);
  let birds = Array.from({ length: BIRDS }, () => normal(rng, START_MEAN, SD));
  let before = birds.slice();
  let stage: Stage = 'before';
  let inherited = true;
  const history: { what: string; mean: number }[] = [{ what: 'before', mean: mean(birds) }];
  const ax = chart({ x: 38, y: 48, w: 348, h: 122, across: { from: 7, to: 12, marks: [7, 8, 9, 10, 11, 12] }, up: { from: 0, to: 150, marks: [0, 75, 150] } });
  const bins = (xs: readonly number[]) => {
    const out = new Array(25).fill(0);
    for (const x of xs) {
      const k = Math.floor((x - 7) / 0.2);
      if (k >= 0 && k < 25) out[k]++;
    }
    return out;
  };
  const paint = () => {
    const now = bins(birds);
    const ghost = bins(before);
    const scale = birds.length < 400 ? 4 : 1;
    const wide = ax.X(7.2) - ax.X(7) - 1.4;
    const bar = (k: number, n: number, color: string, extra = {}) => {
      const top = ax.Y(Math.min(150, n));
      return block(ax.X(7 + k * 0.2) + 0.7, top, wide, 170 - top, color, extra);
    };
    const tone = stage === 'chicks' ? COL.births : COL.prey;
    const m = mean(birds);
    redraw(g,
      ink(8, 18, stage === 'before' ? `${birds.length.toLocaleString('en-US')} finches` : stage === 'after' ? `${birds.length} of ${BIRDS.toLocaleString('en-US')} alive` : `${birds.length.toLocaleString('en-US')} chicks`),
      soft(392, 18, scale > 1 ? 'survivors’ bars drawn 4 times as tall' : 'finches at each beak depth', { anchor: 'end' }),
      ...ax.ground,
      ...(stage === 'before' ? [] : ghost.map((c, k) => bar(k, c, LOOK.color.soft, { opacity: 0.24 }))),
      ...now.map((c, k) => bar(k, c * scale, tone, { opacity: stage === 'before' ? 0.9 : 0.8 })),
      ax.moment(START_MEAN, LOOK.color.soft),
      ...(stage === 'before' ? [] : [ax.moment(m, LOOK.color.ink, '')]),
      ink(ax.X(m) + (stage === 'before' ? 0 : 6), 41, `average ${m.toFixed(2)} mm`, { anchor: stage === 'before' ? 'middle' : 'start' }),
      soft(212, 206, 'beak depth, mm', { anchor: 'middle' }),
      ...finch(50, 218, 8, COL.prey), ...finch(344, 218, 11, COL.prey),
      soft(84, 224, '8 mm'), soft(312, 224, '11 mm', { anchor: 'end' }),
      ...history.flatMap((h, i) => {
        const last = i === history.length - 1;
        return [(last ? ink : soft)(8 + i * 134, 262, `${h.what}: ${h.mean.toFixed(2)} mm`, last ? { color: deep(tone) } : {})];
      }),
      ...(stage === 'before' ? [] : key(8, 284, [{ text: 'the flock before', color: '#bcc4b2', as: 'patch' }, { text: stage === 'after' ? 'survivors' : 'their chicks', color: tone, as: 'patch' }])),
    );
    if (!open()) return;
    f.readout.textContent = stage === 'before'
      ? `${birds.length} medium ground finches, beaks from about 8 to 11 mm deep. Bring on the drought.`
      : stage === 'after'
        ? `${birds.length} of ${BIRDS.toLocaleString('en-US')} survived. Their beaks average ${m.toFixed(2)} mm, ${(m - START_MEAN).toFixed(2)} mm deeper than before: the birds that could crack caltrop seeds lived. No bird’s beak changed.`
        : inherited
          ? `The chicks’ beaks average ${m.toFixed(2)} mm, ${(m - START_MEAN).toFixed(2)} mm deeper than the population before the drought. The population has changed, because the chicks inherit their parents’ beaks.`
          : `With beak depth not inherited, the chicks average ${m.toFixed(2)} mm, back where the population started. The drought sorted the parents, and it left no mark.`;
    if (stage === 'chicks' && inherited && m - START_MEAN > 0.2) t.done();
  };
  const drought = button('A drought year', () => {
    if (stage !== 'before') return;
    birds = birds.filter((d) => rng() < survives(d));
    stage = 'after';
    history.push({ what: 'survivors', mean: mean(birds) });
    paint();
  });
  const chicks = button('Survivors breed', () => {
    if (stage !== 'after') return;
    birds = breed(birds, inherited ? 0.8 : 0, BIRDS, rng);
    stage = 'chicks';
    history.push({ what: 'chicks', mean: mean(birds) });
    paint();
  });
  const again = button('Start again', () => {
    rng = makeRng(1977 + history.length);
    birds = Array.from({ length: BIRDS }, () => normal(rng, START_MEAN, SD));
    before = birds.slice();
    stage = 'before';
    history.splice(0, history.length, { what: 'before', mean: mean(birds) });
    paint();
  });
  const heredity = toggles(['Beak depth inherited'], [true], (on) => { inherited = on[0]; });
  const row = document.createElement('div');
  row.className = 'chips';
  row.append(drought, chicks, again);
  f.controls.append(row, heredity.node);
  const open = guessFirst(t, f, {
    ask: 'After the drought, the survivors’ beaks are deeper on average than the flock’s were before. Did any finch’s beak grow?',
    options: ['Yes: hungry finches grew deeper beaks', 'No: finches with deep beaks survived'],
    answer: 1,
    sliders: [],
    buttons: [drought, chicks, again, ...heredity.buttons],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Parents and chicks --------------------------------------------------------------

/**
 * What the reader should be able to work out: a chick can only gain what its
 * parents pass on, so with a flat line a deep-beaked pair raises average
 * chicks and selection leaves no mark. One pair, 1 mm deeper than average, is
 * followed across to its chick.
 */
export const heritFigure = figure(['none'], (_ctx, t) => {
  const f = LOOK.frame(W, 290, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let h2 = 0.8;
  const pairs = (() => {
    const rng = makeRng(83);
    return Array.from({ length: 90 }, () => ({ mid: normal(rng, START_MEAN, SD * 0.75), noise: normal(rng, 0, 1) }));
  })();
  const ax = chart({ x: 40, y: 30, w: 236, h: 212, across: { from: 7.5, to: 11.5, marks: [8, 9, 10, 11], name: 'parents’ average beak depth, mm' }, up: { from: 7.5, to: 11.5, marks: [8, 9, 10, 11], name: 'Chick’s beak depth, mm' } });
  const paint = () => {
    const chick = (mid: number) => START_MEAN + h2 * (mid - START_MEAN);
    const pts = pairs.map((p) => [p.mid, chick(p.mid) + p.noise * SD * 0.6 * Math.sqrt(1 - h2 * h2 / 2)] as const);
    const [px, py] = [START_MEAN + 1, chick(START_MEAN + 1)];
    redraw(g,
      ...ax.ground,
      ax.level(START_MEAN, LOOK.color.soft), ax.moment(START_MEAN, LOOK.color.soft),
      ...pts.filter(([x, y]) => x > 7.5 && x < 11.5 && y > 7.5 && y < 11.5).map(([x, y]) => spot(ax.X(x), ax.Y(y), 3.2, COL.prey, { opacity: 0.7 })),
      ax.curve([[7.5, chick(7.5)], [11.5, chick(11.5)]], COL.heat),
      ax.curve([[px, 7.5], [px, py]], LOOK.color.ink, 1.3), ax.curve([[px, py], [11.5, py]], LOOK.color.ink, 1.3), ax.dot(px, py, COL.heat, 5),
      ink(288, 58, `slope ${h2.toFixed(2)}`, { color: deep(COL.heat) }),
      soft(288, 74, 'the heritability'),
      ...finch(312, 118, py, COL.births),
      ink(288, 156, 'Parents 1 mm'), ink(288, 171, 'over average'),
      soft(288, 187, 'raise chicks'), ink(288, 203, `${h2.toFixed(2)} mm over`, { color: deep(COL.births) }),
      soft(288, 219, 'on average'),
      soft(44, ax.Y(START_MEAN) - 5, 'average', { edge: LOOK.paper[0] }),
    );
    f.readout.textContent = h2 === 0
      ? 'Heritability 0: chicks of deep-beaked parents are no deeper than any others. Selection on the parents would change nothing in the next generation.'
      : h2 >= 0.75
        ? `Heritability ${h2.toFixed(2)}, about what Boag found on Daphne Major: deep-beaked parents have deep-beaked chicks. Selection on parents carries through.`
        : `Heritability ${h2.toFixed(2)}: the line’s slope is the share of the parents’ difference from the average that their chicks inherit.`;
    if (h2 === 0) t.done();
  };
  f.controls.append(slider('Heritability', 0, 1, 0.05, h2, (v) => v.toFixed(2), (v) => { h2 = Math.round(v * 100) / 100; paint(); }, 'heat').node);
  paint();
  return f.node;
});
