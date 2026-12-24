// Branch T3, The otters came back: sea otters spreading along the outer
// coast of Washington from where they were released, with urchins thinning
// and kelp growing where they arrive.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { block, chart, key, path, spot } from './chart';
import { COL, figure, player, slider } from './kit';
import { LOOK } from './look';
import { shape } from './shapes';

const W = 400;

/** Stretches of coast, from Cape Flattery (0) south to Point Grenville (last). */
export const STRETCHES = 12;
/** Where otters were released in 1969 and 1970: near La Push and at Point Grenville. */
const RELEASED = [6, 11];
/** Otters a stretch can hold. */
const ROOM = 250;

/** Counts of sea otters in Washington: the release, and surveys. */
export const COUNTS: readonly [number, number][] = [
  [1970, 59],
  [1977, 19],
  [1989, 208],
  [2017, 2058],
];

export const FIRST = 1977;
export const LAST = 2022;

/**
 * Otters in each stretch, year by year from the 19 counted in 1977. Each
 * stretch grows by the logistic rule toward the otters it can hold, and a
 * share wanders to the stretches either side. A model.
 */
export function otters(years = LAST - FIRST): number[][] {
  let n: number[] = Array.from({ length: STRETCHES }, (_, i) => (i === RELEASED[0] ? 10 : i === RELEASED[1] ? 9 : 0));
  const out = [n.slice()];
  for (let y = 1; y <= years; y++) {
    n = n.map((v, i) => {
      const left = n[i - 1] ?? v;
      const right = n[i + 1] ?? v;
      return v + 0.17 * v * (1 - v / ROOM) + 0.1 * (left + right - 2 * v);
    });
    out.push(n.slice());
  }
  return out;
}

/** Urchins per square metre and kelp canopy (% of the most) in a stretch with `n` otters. */
export const urchinsFor = (n: number) => 30 / (1 + n / 25);
export const kelpFor = (n: number) => 100 / (1 + urchinsFor(n) / 6);

/** Otters to one drawn. */
const EACH = 50;

/**
 * What the reader should be able to work out: the kelp grows back stretch by
 * stretch as the otters reach it, not all at once. The map has the sea on the
 * west, as it is, with otters offshore, then the kelp, and the urchins
 * grazing it; the chart checks the model against the counts.
 */
export const coastFigure = figure(['spread'], (ctx, t) => {
  const f = LOOK.frame(W, 290, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  const run = otters();
  let year = FIRST;
  const URCHIN = '#a8448f';
  const paint = () => {
    const i = Math.round(year) - FIRST;
    const now = run[i];
    const total = now.reduce((a, b) => a + b, 0);
    const [top, step, shore] = [30, 18, 138];
    const rows = now.flatMap((n, k) => {
      const y = top + k * step + step / 2;
      const kelp = (kelpFor(n) / 100) * 72;
      const pods = Math.max(n >= 2 ? 1 : 0, Math.round(n / EACH));
      return [
        block(shore - kelp, y - 6, kelp, 12, COL.plant, { opacity: 0.85, rx: 2 }),
        ...Array.from({ length: Math.min(8, Math.round(urchinsFor(n) / 4)) }, (_, j) => shape('urchin', shore - 7 - j * 8.6, y, 9.5, URCHIN)),
        ...Array.from({ length: pods }, (_, j) => shape('otter', 10 + j * 12, y + 2, 14, COL.predator)).map((m) => { if (n < EACH / 2) m.setAttribute('opacity', '0.5'); return m; }),
      ];
    });
    const a = chart({ x: 262, y: 52, w: 124, h: 154, across: { from: 1970, to: LAST, marks: [1970, 1990, 2010].map((y): [number, string] => [y, String(y)]) }, up: { from: 0, to: 3000, marks: [0, 1000, 2000, 3000] } });
    const edge = Array.from({ length: 13 }, (_, k) => `${(shore + 3 + Math.sin(k * 2.1) * 2.4).toFixed(1)},${top + k * step}`);
    redraw(g,
      block(0, top - 4, shore + 6, STRETCHES * step + 8, COL.water, { opacity: 0.26 }),
      path(`M${shore + 3},${top - 4} L${edge.join(' L')} V${top + STRETCHES * step + 4} H218 V${top - 4} Z`, '#c5cfa4'),
      ink(6, 19, 'Pacific'), ink(214, 19, 'Washington', { anchor: 'end' }),
      ...rows,
      ...([['C. Flattery', 0], ['La Push', 6], ['Pt Grenville', 11]] as const).map(([w, k]) => soft(shore + 9, top + k * step + 13, w, { color: LOOK.color.ink })),
      ink(226, 19, 'Sea otters'),
      soft(226, 34, 'in Washington'),
      ...a.ground,
      ...a.ridge(run.slice(0, i + 1).map((n, k) => [FIRST + k, n.reduce((p, q) => p + q, 0)] as const), COL.predator),
      a.dot(Math.round(year), total, COL.predator),
      ...COUNTS.map((c) => spot(a.X(c[0]), a.Y(c[1]), 4, COL.data, { stroke: '#ffffff', 'stroke-width': 1.2 })),
      ...key(226, 246, [{ text: 'counted', color: COL.data, as: 'dot' }, { text: 'model', color: COL.predator }]),
      shape('otter', 14, 278, 16, COL.predator), soft(25, 280, `= ${EACH} otters`),
      shape('urchin', 118, 276, 10, URCHIN), soft(128, 280, 'urchins'),
      ...key(188, 280, [{ text: 'kelp: a longer bar, more of it', color: COL.plant, as: 'patch' }]),
    );
    const reached = now.filter((n) => n >= 20).length;
    f.readout.textContent = `${Math.round(year)}: about ${Math.round(total).toLocaleString('en-US')} otters, settled along ${reached} of ${STRETCHES} stretches of coast. ${reached ? `Where they live, urchins are few and kelp grows thick${reached < STRETCHES ? '; elsewhere urchins still graze it short' : ''}.` : 'Too few yet to change anything.'}`;
    if (year >= 2015) t.done();
  };
  const ys = slider('Year', FIRST, LAST, 1, FIRST, (v) => String(v), (v) => { year = v; paint(); }, 'model');
  const play = player(ys, ctx, { seconds: 10 });
  f.controls.append(play.node, ys.node);
  paint();
  return f.node;
});
