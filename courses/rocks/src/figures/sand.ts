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
import { redraw } from 'didactics/draw';
import { COL, figure, guessFirst, slider } from './kit';
import { frame, ink, soft } from './art';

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
const H = 296;
const COLOURS = { quartz: '#e8e2d2', feldspar: '#e3a58e', rock: '#5d5f55' } as const;

export const sandFigure = figure(['mature'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let km = 0;
  const seen = new Set<string>();

  let open = false;

  // What the sand is made of all along the journey, with a marker where this one is.
  const journey = (): SVGElement[] => {
    const [a, b, top, foot] = [12, 388, 212, 262];
    const X = (v: number) => a + (v / 1000) * (b - a);
    const at = Array.from({ length: 51 }, (_, i) => ({ x: X(i * 20), ...sandAt(i * 20) }));
    const band = (lo: (p: (typeof at)[number]) => number, hi: (p: (typeof at)[number]) => number, fill: string) =>
      svg('path', { d: `M${[...at.map((p) => `${p.x.toFixed(1)},${(foot - lo(p) * (foot - top)).toFixed(1)}`), ...[...at].reverse().map((p) => `${p.x.toFixed(1)},${(foot - hi(p) * (foot - top)).toFixed(1)}`)].join(' L')} Z`, fill });
    return [
      soft(12, 205, 'What is left, along the whole journey'),
      band(() => 0, (p) => p.quartz, COLOURS.quartz), band((p) => p.quartz, (p) => p.quartz + p.feldspar, COLOURS.feldspar), band((p) => p.quartz + p.feldspar, () => 1, COLOURS.rock),
      svg('rect', { x: a, y: top, width: b - a, height: foot - top, fill: 'none', stroke: COL.ink, 'stroke-width': 1.2 }),
      ink(250, 250, 'quartz', { as: 'note' }), ink(104, 226, 'feldspar', { as: 'note' }),
      svg('line', { x1: X(km), x2: X(km), y1: top - 5, y2: foot + 5, stroke: COL.you, 'stroke-width': 3, 'stroke-linecap': 'round' }),
      ...[0, 250, 500, 750, 1000].map((v) => soft(X(v), 279, v === 1000 ? '1,000 km' : String(v), { anchor: v === 0 ? 'start' : v === 1000 ? 'end' : 'middle' })),
    ];
  };

  const paint = () => {
    const s = sandAt(km);
    const rng = makeRng(21);
    const x0 = 12;
    const y0 = 36;
    const w = 246;
    const h = 148;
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
      ink(12, 24, 'Sand through the lens', { as: 'title' }),
      ...([['quartz', s.quartz, COLOURS.quartz], ['feldspar', s.feldspar, COLOURS.feldspar], ['rock bits', s.rock, COLOURS.rock]] as const).flatMap(([name, v, c], i) => [
        svg('rect', { x: 270, y: 40 + i * 20, width: 12, height: 12, rx: 2, fill: c, stroke: COL.ink, 'stroke-width': 1 }), ink(288, 51 + i * 20, name, { as: 'note' }), ink(388, 51 + i * 20, pct(v), { anchor: 'end' })]),
      soft(270, 118, s.mud > 0.15 ? 'muddy' : s.mud > 0.03 ? 'a little mud' : 'clean of mud'),
      soft(270, 134, s.round > 0.7 ? 'rounded, one size' : s.round > 0.35 ? 'part rounded' : 'angular, all sizes'),
      ...s.name.split(' ').map((word, i, all) => ink(270, 182 - (all.length - 1 - i) * 17, word, { as: 'title' })),
      ...(open ? journey() : [soft(12, 210, 'Fresh from the hills it came from.')]),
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
    after: () => { open = true; paint(); },
  });
  return f.node;
});
