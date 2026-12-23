// Branch W1, Salmon in the trees: carcasses carried from a spawning stream
// into the forest, and the ocean nitrogen and faster growth they bring to the
// trees, by distance from the bank.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { chart, deep, key, path, rule } from './chart';
import { COL, figure, slider, toggles } from './kit';
import { LOOK } from './look';
import { shape } from './shapes';

const W = 400;
export const FAR = 200;

export interface Run {
  /** Salmon spawning, as a share of a full run. */
  run: number;
  /** Bears (and eagles) carry carcasses into the forest. */
  bears: boolean;
}

/** Ocean nitrogen reaching the soil at `m` metres from the bank, relative to the soil's own supply. */
export const oceanN = (o: Run, m: number) => o.run * 0.333 * Math.exp(-m / (o.bears ? 50 : 8));
/** Share of the nitrogen in a tree's needles that came from the sea. */
export const fromSea = (o: Run, m: number) => oceanN(o, m) / (oceanN(o, m) + 1);
/** Tree growth, times that of a tree by a stream with no salmon. */
export const growth = (o: Run, m: number) => 1 + 6 * oceanN(o, m);

/**
 * What the reader should be able to work out: the sea feeds the trees only as
 * far as something carries the fish. The trees stand at their true distances
 * from the stream and are as tall as their growth, over the same line of
 * meters as the chart; dashes mark a stream with no salmon.
 */
export const salmonTreesFigure = figure(['ocean'], (_ctx, t) => {
  const f = LOOK.frame(W, 322, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  const o: Run = { run: 1, bears: true };
  const tried = new Set<string>();
  const a = chart({ x: 44, y: 160, w: 304, h: 96, across: { from: 0, to: FAR, marks: [0, 50, 100, 150, 200], name: 'meters from the stream bank' }, up: { from: 0, to: 3, marks: [0, [1, '1×'], [2, '2×'], [3, '3×']] } });
  const paint = () => {
    const pts = (fn: (m: number) => number) => Array.from({ length: 81 }, (_, i) => [i * 2.5, fn(i * 2.5)] as const);
    const floor = 108;
    const trees = Array.from({ length: 16 }, (_, i) => 6 + i * 12.6);
    const carcasses = Array.from({ length: Math.round(o.run * 24) }, (_, i) => (o.bears ? 50 : 8) * -Math.log(1 - (i + 0.5) / 25)).filter((m) => m < FAR);
    redraw(g,
      ink(8, 18, 'Tree height: growth in a year'),
      soft(392, 18, 'dashes: no salmon', { anchor: 'end' }),
      ...trees.map((m) => shape('spruce', a.X(m), floor, 30 * growth(o, m), '#3c6b34', { tall: 1 })),
      rule(44, floor - 30, 348, floor - 30, LOOK.color.ink, 1.2, '4 3'),
      path(`M0,${floor + 8} H34 Q40,${floor + 4} 44,${floor} H400 V${floor + 26} H0 Z`, '#b59f78'),
      path(`M0,${floor + 6} H36 Q32,${floor + 22} 18,${floor + 22} H0 Z`, COL.water),
      ...Array.from({ length: Math.round(o.run * 3) }, (_, i) => shape('fish', 11 + (i % 2) * 11, floor + 11 + i * 4, 13, COL.rose)),
      ...carcasses.map((m, i) => shape('fish', a.X(m) + 3, floor + 8 + (i % 3) * 6, 11, COL.rose, { turn: (i * 67) % 40 - 20 })),
      ...(o.bears ? [shape('bear', 372, floor, 36, '#4d3a29')] : []),
      soft(4, floor + 40, 'stream'),
      ...a.ground,
      ...a.ridge(pts((m) => growth(o, m)), COL.plant),
      a.curve(pts((m) => fromSea(o, m) * 10), COL.sea, 2, '6 3'),
      a.level(1, LOOK.color.ink),
      ...[0, 10, 20, 30].map((v) => soft(354, a.Y(v / 10) + 4, `${v}%`, { color: deep(COL.sea) })),
      ...key(8, 314, [{ text: 'tree growth', color: COL.plant }, { text: 'nitrogen from the sea', color: COL.sea, as: 'dash' }]),
      shape('fish', 300, 310, 12, COL.rose), soft(311, 314, 'salmon'),
    );
    if (o.run > 0.8 && o.bears) tried.add('full');
    if (o.run < 0.1 || !o.bears) tried.add('none');
    f.readout.textContent = o.run < 0.05
      ? 'No salmon: the trees grow on the soil’s own nitrogen, the same at every distance.'
      : `At the bank, ${Math.round(fromSea(o, 0) * 100)}% of the needles' nitrogen came from the sea and trees grow ${growth(o, 0).toFixed(1)} times as fast; 100 m in, ${Math.round(fromSea(o, 100) * 100)}% and ${growth(o, 100).toFixed(1)} times. ${o.bears ? 'Bears carry carcasses well into the forest.' : 'Without bears, carcasses stay near the water.'}`;
    if (tried.size === 2) t.done();
  };
  const rs = slider('Salmon run, share of a full one', 0, 1, 0.05, o.run, (v) => `${Math.round(v * 100)}%`, (v) => { o.run = v; paint(); }, 'rose');
  const sw = toggles(['Bears carry carcasses inland'], [true], (on) => { o.bears = on[0]; paint(); });
  f.controls.append(rs.node, sw.node);
  paint();
  return f.node;
});
