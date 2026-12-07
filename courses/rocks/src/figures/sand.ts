// Lesson 15: sand growing up. A patch of sand seen through a lens after it
// has been carried a set distance from the granite and dark rocks it came
// from. Along the way the weak grains are lost: rock fragments break up
// first, feldspar weathers to clay and splits on its cleavage, mica is
// winnowed into quiet water with the mud; quartz, hard and with no cleavage,
// survives. The survivors are rounded and sorted to one size.
//
// The model is a rule of thumb, not a calculation: each kind decays with
// distance, rock fragments over about 80 km, feldspar over about 300 km, mud
// over 40 km; rounding and sorting grow with distance over about 250 km.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { label, redraw } from 'didactics/draw';
import { COL, figure, frame, guessFirst, slider } from './kit';

export const START = { quartz: 0.35, feldspar: 0.3, rock: 0.35, mud: 0.3 };

export function sandAt(km: number) {
  const q = START.quartz;
  const fs = START.feldspar * Math.exp(-km / 300);
  const rk = START.rock * Math.exp(-km / 80);
  const total = q + fs + rk;
  const mud = START.mud * Math.exp(-km / 40);
  const round = 1 - Math.exp(-km / 250);
  const quartz = q / total;
  const feldspar = fs / total;
  const rock = rk / total;
  const name = mud > 0.15 && rock > 0.2
    ? 'greywacke'
    : feldspar > 0.25
      ? 'arkose'
      : quartz > 0.9
        ? 'quartz sandstone'
        : 'sandstone';
  return { quartz, feldspar, rock, mud, round, name };
}

const W = 400;
const H = 250;
const COLOURS = { quartz: '#e8e2d2', feldspar: '#e3a58e', rock: '#5d5f55' } as const;

export const sandFigure = figure(['mature'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let km = 0;
  const seen = new Set<string>();

  const paint = () => {
    const s = sandAt(km);
    const rng = makeRng(21);
    const x0 = 20;
    const y0 = 34;
    const w = 260;
    const h = 190;
    const clip = svg('clipPath', { id: 'sand-clip' });
    clip.append(svg('rect', { x: x0, y: y0, width: w, height: h, rx: 10 }));
    const defs = svg('defs');
    defs.append(clip);
    const view = svg('g', { 'clip-path': 'url(#sand-clip)' });
    // Mud between the grains, then a clean cement.
    const mudTint = Math.min(1, s.mud / START.mud);
    view.append(svg('rect', { x: x0, y: y0, width: w, height: h, fill: mudTint > 0.3 ? '#6d5e4a' : '#efe4cc', opacity: 0.5 + mudTint * 0.5 }));
    const placed: [number, number, number][] = [];
    const mean = 9;
    const spread = 7 * (1 - s.round) + 1;
    for (let k = 0; k < 3000 && placed.length < 260; k++) {
      const r = Math.max(3, mean + (rng() - 0.5) * 2 * spread);
      const x = x0 - 8 + rng() * (w + 16);
      const y = y0 - 8 + rng() * (h + 16);
      const u = rng();
      if (placed.some(([px, py, pr]) => Math.hypot(px - x, py - y) < (pr + r) * 0.95)) continue;
      placed.push([x, y, r]);
      const kind = u < s.quartz ? 'quartz' : u < s.quartz + s.feldspar ? 'feldspar' : 'rock';
      // Angular grains have few corners and lumpy radii; rounded ones are smooth.
      const n = s.round > 0.7 ? 18 : s.round > 0.35 ? 9 : 5;
      const pts = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + rng() * 0.3;
        const rr = r * (1 - (1 - s.round) * 0.35 * rng());
        return `${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr * 0.85).toFixed(1)}`;
      }).join(' ');
      view.append(svg('polygon', { points: pts, fill: COLOURS[kind], stroke: 'rgba(0,0,0,0.3)', 'stroke-width': 0.6 }));
    }
    const pct = (v: number) => `${Math.round(v * 100)}%`;
    redraw(g, defs, view,
      svg('rect', { x: x0, y: y0, width: w, height: h, rx: 10, fill: 'none', stroke: COL.ink, 'stroke-width': 1.5 }),
      label(16, 18, 'Sand through the lens', { bold: true }),
      svg('rect', { x: 294, y: 50, width: 10, height: 10, fill: COLOURS.quartz, stroke: COL.ink }), label(310, 59, `quartz ${pct(s.quartz)}`, { size: 'small' }),
      svg('rect', { x: 294, y: 68, width: 10, height: 10, fill: COLOURS.feldspar, stroke: COL.ink }), label(310, 77, `feldspar ${pct(s.feldspar)}`, { size: 'small' }),
      svg('rect', { x: 294, y: 86, width: 10, height: 10, fill: COLOURS.rock, stroke: COL.ink }), label(310, 95, `rock bits ${pct(s.rock)}`, { size: 'small' }),
      label(294, 122, s.mud > 0.15 ? 'muddy' : s.mud > 0.03 ? 'a little mud' : 'clean', { size: 'small', soft: true }),
      label(294, 138, s.round > 0.7 ? 'rounded, one size' : s.round > 0.35 ? 'part rounded' : 'angular, mixed sizes', { size: 'small', soft: true }),
      label(294, 170, 'the rock', { size: 'small', soft: true }),
      label(294, 186, s.name, { size: 'small', bold: true }),
    );
    f.readout.textContent = s.name === 'greywacke'
      ? 'Dumped close to its source: dark rock bits, feldspar and quartz of all sizes in mud. Hardened, it is greywacke.'
      : s.name === 'arkose'
        ? 'The rock bits are breaking up, but plenty of pink feldspar survives the short journey: arkose.'
        : s.name === 'quartz sandstone'
          ? 'After a long journey only quartz is left, rounded and sorted to one size: a mature quartz sandstone.'
          : 'Feldspar is weathering away and the grains are rounding: an ordinary sandstone, on its way to maturity.';
    seen.add(s.name);
    if (seen.has('quartz sandstone') && (seen.has('greywacke') || seen.has('arkose'))) t.done();
  };

  const dist = slider('Distance carried', { min: 0, max: 1000, step: 10, value: km, show: (v) => `${v} km`, onInput: (v) => { km = v; paint(); }, color: 'water' });
  f.controls.append(dist.node);
  paint();
  guessFirst(t, f, {
    ask: 'This sand starts as quartz, pink feldspar and dark rock bits. After a journey of hundreds of kilometres, which will be left as most of it?',
    options: ['Quartz', 'Feldspar', 'The dark rock bits'],
    answer: 0,
    why: [
      'Quartz is hard, has no cleavage and hardly dissolves, so it outlasts the rest.',
      'Feldspar splits along its cleavage and weathers to clay, so it thins out on a long journey.',
      'Rock bits are made of several minerals with weak boundaries, and they break up first.',
    ],
    sliders: [],
    hidden: [dist.node],
    after: () => paint(),
  });
  return f.node;
});
