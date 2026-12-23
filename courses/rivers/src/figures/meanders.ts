// Lesson 5, The river that changed its mind: Einstein's teacup (the swirl and
// the slow loop across it), a bend cut across (a still), a meander migrating
// across its floodplain until a neck cutoff, braided against meandering by
// slope and sediment supply, and an avulsion (a still).

import { svg } from 'didactics/dom';
import { arrow, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, pick, player, slider, type FigureFactory } from './kit';
import { hachures, INK, LOOK, type Pt } from './look';
import { avulsionStill, pushesStill, sectionStill } from './meanders-stills';
import { BANKS, BOTTOM, sinuosity, startChannel, stepChannel, TOP, visibleOxbows, YEARS, type Channel } from './meanders-model';
import { box, key, patch, rule, run } from './pieces';

export * from './meanders-model';

const W = 400;

// ---- The teacup ---------------------------------------------------------------------------------

/** Seconds for the swirl to die away to about a third after the spoon comes out. */
export const SPIN_DOWN = 5;

/** The swirl's speed `t` seconds after stirring stops, as a share of how hard it was stirred. */
export const swirl = (stir: number, t: number) => stir * Math.exp(-t / SPIN_DOWN);

/**
 * How far a leaf has moved toward the middle `t` seconds after stirring stops,
 * as the share of its starting distance from the centre it still has. The slow
 * loop across the cup goes with the square of the swirl, so the inward drift
 * is k·stir²·e^(−2t/τ), which adds up to k·stir²·τ/2·(1 − e^(−2t/τ)).
 */
export function leafRadius(stir: number, t: number): number {
  const k = 0.76;
  return Math.exp(-k * stir * stir * (SPIN_DOWN / 2) * (1 - Math.exp((-2 * t) / SPIN_DOWN)));
}

export const teacupFigure = figure(['gather'], (ctx, t) => {
  const f = LOOK.frame(W, 262, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let stir = 1;
  let time = 0;
  const rng = makeRng(7);
  const leaves = Array.from({ length: 16 }, () => ({ r: 0.55 + 0.4 * rng(), a: rng() * Math.PI * 2 }));
  const paint = () => {
    const w = swirl(stir, time);
    const shrink = leafRadius(stir, time);
    // How far the leaves have been carried round: the bottom water turns at a third of the swirl.
    const turned = stir * SPIN_DOWN * (1 - Math.exp(-time / SPIN_DOWN)) * 0.9;
    const [cx, cy, R] = [100, 128, 78];
    // Tea in three steps of wash, darker toward the middle of the cup, and the swirl's arrows, thinner and paler as it dies.
    const at = (r: number, a: number): Pt => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const strong = (k: number) => ({ width: 1.2 + 3 * k, fade: Math.max(0.18, Math.min(1, 0.3 + k)) });
    const lash = (pts: Pt[], k: number) => {
      const { width, fade } = strong(k);
      const [a, b] = [pts[pts.length - 2], pts[pts.length - 1]];
      const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return svg('g', { opacity: fade }, run(pts, COL.flow, width), arrow(a[0], a[1], b[0] + ((b[0] - a[0]) / far) * 5, b[1] + ((b[1] - a[1]) / far) * 5, COL.flow, width));
    };
    const top: SVGElement[] = [
      svg('circle', { cx, cy, r: R + 9, fill: '#ffffff', stroke: INK.ink, 'stroke-width': 1.4 }),
      ...[[R, '#ecd9b4'], [R * 0.7, '#e3cb9d'], [R * 0.36, '#d8bb85']].map(([r, c]) => svg('circle', { cx, cy, r, fill: c })),
      svg('circle', { cx, cy, r: R, fill: 'none', stroke: INK.ink, 'stroke-width': 1.2 }),
      svg('path', { d: `M${cx + R + 8},${cy - 14}q26,2 24,16q-2,16 -25,14`, fill: 'none', stroke: INK.ink, 'stroke-width': 1.4 }),
      ...[0, 1, 2].map((k) => { const a0 = (k * 2 * Math.PI) / 3 + turned * 0.3; return lash(Array.from({ length: 12 }, (_, i) => at(R * 0.84, a0 + i * 0.1)), w); }),
      ...leaves.map((lf) => { const a = lf.a + turned; const [x, y] = at(lf.r * shrink * (R - 6), a); return svg('ellipse', { cx: x, cy: y, rx: 5, ry: 2.6, fill: '#3b2a1a', stroke: '#fff6e0', 'stroke-width': 0.6, transform: `rotate(${(a * 180) / Math.PI + 90} ${x} ${y})` }); }),
      ink(cx, 22, 'From above', { anchor: 'middle', as: 'title' }),
    ];
    // The cup cut in half: the surface a dish, and the slow loop.
    const [x0, x1, bottom, rim] = [228, 386, 206, 62];
    const mid = (x0 + x1) / 2;
    const dip = 30 * w * w;
    const surf = (x: number) => 80 + dip * (1 - ((x - mid) / ((x1 - x0) / 2)) ** 2) - dip * 0.5;
    const line: Pt[] = Array.from({ length: 25 }, (_, i) => [x0 + ((x1 - x0) * i) / 24, surf(x0 + ((x1 - x0) * i) / 24)]);
    const loop = w * w;
    const cup: Pt[] = [[x0 - 4, rim], [x0 - 4, bottom + 4], [x1 + 4, bottom + 4], [x1 + 4, rim]];
    const side: SVGElement[] = [
      patch([...line, [x1, bottom], [x0, bottom]], '#ecd9b4'), box(x0, 124, x1 - x0, bottom - 124, '#d8bb85', { opacity: 0.4 }), box(x0, 166, x1 - x0, bottom - 166, '#d8bb85', { opacity: 0.4 }),
      run(cup, INK.ink, 5), run(cup, '#ffffff', 2.4),
      rule(x0, 80, x1, 80, INK.ink, 1, { 'stroke-dasharray': '4 3', opacity: 0.7 }),
      run(line, COL.water),
      // Two loops, one each side of the middle: out at the top, down the wall, in along the bottom, up the middle.
      ...[-1, 1].flatMap((d) => {
        const [xin, xout] = [mid + d * 13, mid + d * 66];
        return [
          lash([[xin + d * 2, surf(xin) + 14], [xout - d * 9, surf(xout) + 15]], loop), lash([[xout, surf(xout) + 22], [xout, bottom - 24]], loop),
          lash([[xout - d * 8, bottom - 14], [xin + d * 6, bottom - 14]], loop), lash([[xin, bottom - 24], [xin, surf(xin) + 24]], loop),
        ];
      }),
      ...leaves.map((lf) => svg('ellipse', { cx: mid + Math.cos(lf.a + turned) * lf.r * shrink * ((x1 - x0) / 2 - 6), cy: bottom - 3, rx: 4.6, ry: 2.6, fill: '#3b2a1a', stroke: '#fff6e0', 'stroke-width': 0.6 })),
      ink(mid, 22, 'Cut in half', { anchor: 'middle', as: 'title' }), soft(mid, 40, w > 0.25 ? 'surface higher at the rim' : 'surface nearly level', { anchor: 'middle' }),
    ];
    redraw(g, ...top, ...side,
      soft(12, 250, `${time.toFixed(1)} s after the spoon comes out`),
      soft(388, 250, `swirl at ${Math.round(w * 100)}% of a hard stir`, { anchor: 'end' }));
    const spread = shrink;
    f.readout.textContent = time < 0.5
      ? 'The swirl is at its fastest. The surface is a dish, higher at the rim, and the slow loop runs out at the top, down the wall, in along the bottom and up the middle.'
      : spread < 0.3
        ? 'The leaves have been swept into a heap in the middle. The slow water at the bottom was pushed inward by the higher water at the rim; the leaves were too heavy to follow it up the middle.'
        : w < 0.15
          ? `The swirl has nearly stopped, and the leaves have only moved ${Math.round((1 - spread) * 100)}% of the way in. A gentle stir drives a much weaker loop: it goes with the square of the swirl's speed.`
          : 'The swirl is dying away. Along the bottom, where friction slows it, the inward push of the dish wins and the bottom water creeps toward the middle, carrying the leaves.';
    if (spread < 0.3 && t.goal === 'gather') t.done();
  };
  const st = slider('How hard you stirred', 0.2, 1, 0.05, stir, (v) => (v < 0.45 ? 'gently' : v < 0.8 ? 'briskly' : 'hard'), (v) => { stir = v; paint(); }, 'flow');
  const ts = slider('Seconds since', 0, 20, 0.1, time, (v) => `${v.toFixed(1)} s`, (v) => { time = v; paint(); }, 'soft');
  const play = player(ts, ctx, { seconds: 8 });
  f.controls.append(st.node, play.node, ts.node);
  paint();
  return f.node;
});

// ---- A meander migrating across its floodplain ----------------------------------------------------

/** Firs across the floodplain, for banks held by roots. */
const FOREST = (() => {
  const rng = makeRng(17);
  let d = '';
  for (let y = TOP + 16; y < BOTTOM + 6; y += 13) for (let x = 6 + rng() * 10; x < W; x += 15 + rng() * 6) d += `M${(x - 3).toFixed(1)},${(y + rng() * 5).toFixed(1)}l3,-9l3,9Z`;
  return d;
})();

export const migrateFigure = figure(['cutoff'], (ctx, t) => {
  const f = LOOK.frame(W, 300, 4);
  const clip = `mclip${Math.floor(Math.random() * 1e9)}`;
  f.svg.append(svg('defs', {}, svg('clipPath', { id: clip }, svg('rect', { x: 0, y: TOP + 2, width: W, height: BOTTOM - TOP + 6 }))));
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let bank = 1;
  let year = 0;
  // Each kind of bank's years, worked out only as far as the reader has gone.
  const cache: Channel[][] = [[startChannel()], [startChannel()], [startChannel()]];
  const at = (yr: number) => {
    const all = cache[bank];
    while (all.length <= yr) all.push(stepChannel(all[all.length - 1], BANKS[bank].rate, all.length));
    return all[yr];
  };
  const path = (x: number[], y: number[]) => x.map((v, i) => `${i ? 'L' : 'M'}${v.toFixed(1)},${y[i].toFixed(1)}`).join(' ');
  const paint = () => {
    const ch = at(year);
    const scrolls: SVGElement[] = [];
    for (let yr = Math.max(25, Math.floor((year - 100) / 25) * 25); yr < year; yr += 25) {
      const old = at(yr);
      scrolls.push(svg('path', { d: path(old.x, old.y), fill: 'none', stroke: deep(COL.sediment), 'stroke-width': 1.3, opacity: 0.35 + 0.5 * (1 - (year - yr) / 100) }));
    }
    const lakes = visibleOxbows(ch, year);
    const sin = sinuosity(ch);
    const [first, now] = [cache[bank][0], path(ch.x, ch.y)];
    const [t0, t1] = [TOP + 2, BOTTOM + 8];
    redraw(g,
      box(0, t0, W, t1 - t0, bank === 0 ? '#d3e0c4' : '#e6ebdc'),
      ...(bank === 0 ? [svg('path', { d: FOREST, fill: COL.leaf, opacity: 0.35 })] : []),
      svg('g', { 'clip-path': `url(#${clip})` },
        ...scrolls,
        // An oxbow greens as it fills with mud and plants.
        ...lakes.flatMap((o) => { const age = (year - o.year) / 160; const d = path(o.x, o.y); return [svg('path', { d, fill: 'none', stroke: INK.ink, 'stroke-width': 7, opacity: 0.5 * (1 - age) }), svg('path', { d, fill: 'none', stroke: '#8dbbd9', 'stroke-width': 5 }), svg('path', { d, fill: 'none', stroke: COL.leaf, 'stroke-width': 5, opacity: 0.25 + 0.6 * age })]; }),
        ...(bank === 2 ? [svg('path', { d: now, fill: 'none', stroke: COL.works, 'stroke-width': 13, opacity: 0.55 })] : []),
        svg('path', { d: now, fill: 'none', stroke: deep(COL.water), 'stroke-width': 7.6, 'stroke-linejoin': 'round' }),
        svg('path', { d: now, fill: 'none', stroke: '#8dbbd9', 'stroke-width': 4.8, 'stroke-linejoin': 'round' }),
        ...(year > 0 ? [svg('path', { d: path(first.x, first.y), fill: 'none', stroke: INK.ink, 'stroke-width': 1.3, 'stroke-dasharray': '5 4' })] : []),
      ),
      rule(0, t0, W, t0), hachures(() => t1, 3, W - 3, { every: 7 }), rule(0, t1, W, t1),
      arrow(12, 14, 50, 14, deep(COL.flow), 2.4), ink(57, 18, 'downstream', { color: deep(COL.flow) }),
      ink(388, 19, `Year ${year}`, { anchor: 'end', as: 'title' }),
      rule(12, 285, 52, 285, INK.ink, 2.4), soft(58, 289, '400 m'),
      ...(year > 0 ? key(114, 289, 'where it began', INK.ink, { dash: true }) : []),
      ink(388, 289, `sinuosity ${sin.toFixed(1)}`, { anchor: 'end' }),
    );
    if (!open()) return;
    const cut = lakes.length;
    f.readout.textContent = BANKS[bank].rate === 0
      ? 'With riprap on every bank, nothing moves however long you wait. The bends stay as they started, and the river spends its energy scouring its bed along the rock instead.'
      : cut > 0
        ? 'A neck cutoff: a loop grew until the river broke through the neck of land at its base. The old loop is left as an oxbow lake, greener as it fills, and the channel is shorter.'
        : year === 0
          ? 'A nearly straight river with small wiggles. Play the years and watch which bank of each bend moves.'
          : `The outside of each bend is eaten away and the inside builds out as point bars (the pale lines are where the channel ran). The loops grow, lean and creep downstream${bank === 0 ? ', slowly, because roots hold the banks' : ''}.`;
    if (cut > 0 && t.goal === 'cutoff') t.done();
  };
  const ys = slider('Years', 0, YEARS, 1, year, (v) => `${v}`, (v) => { year = v; paint(); }, 'soft');
  const play = player(ys, ctx, { seconds: 14 });
  const bp = pick(BANKS.map((b) => b.name), bank, (i) => { bank = i; paint(); });
  f.controls.append(bp.node, play.node, ys.node);
  const open = guessFirst(t, f, {
    ask: 'As the loops grow, which way do they travel along the valley?',
    options: ['Downstream', 'Upstream', 'They stay put'],
    answer: 0,
    sliders: [ys],
    buttons: [...bp.buttons],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Braided or meandering ------------------------------------------------------------------------

/** The bankfull discharge the figure assumes, cubic metres a second. */
export const BRAID_Q = 300;

/** Leopold and Wolman's (1957) dividing slope for a bankfull discharge `q` (m³/s): steeper braids. */
export const braidSlope = (q: number) => 0.012 * Math.pow(q, -0.44);

/**
 * How far into braiding a river is: the log of its slope over the dividing
 * slope, plus a rough share for its sediment supply (1 is ordinary). Below
 * −0.2 it meanders, above 0.2 it braids, between it wanders.
 */
export function braidIndex(slope: number, supply: number, q = BRAID_Q): number {
  return Math.log10(slope / braidSlope(q)) + 0.7 * Math.log10(supply);
}

export const pattern = (i: number) => (i < -0.2 ? 'meandering' : i > 0.2 ? 'braided' : 'wandering');

const SLOPES = [0.0002, 0.0003, 0.0005, 0.0007, 0.001, 0.0015, 0.002, 0.003, 0.005, 0.007, 0.01, 0.015, 0.02];
const SUPPLIES = [0.25, 0.35, 0.5, 0.7, 1, 1.4, 2, 2.8, 4];

/** Specks of gravel over the bars. */
const GRAVEL = (cy: number, wide: number) => {
  const rng = makeRng(3);
  return Array.from({ length: 170 }, () => `M${(rng() * W).toFixed(1)},${(cy + (rng() - 0.5) * (wide + 6)).toFixed(1)}h1.6v1.6h-1.6Z`).join('');
};

export const braidFigure = figure(['both'], (_ctx, t) => {
  const f = LOOK.frame(W, 330, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let slope = 0.001;
  let supply = 1;
  let sawBraid = false;
  let sawMeander = false;
  const paint = () => {
    const bi = braidIndex(slope, supply);
    const kind = pattern(bi);
    const parts: SVGElement[] = [];
    // The river from above.
    const [top, h] = [30, 118];
    const cy = top + h / 2;
    const k = Math.max(0, Math.min(1, (bi + 0.6) / 1.4));
    const bedW = 26 + 78 * k;
    const rng = makeRng(5);
    const threads: { pts: Pt[]; w: number }[] = [];
    if (kind === 'meandering') {
      // A sine-generated curve, the shape real bends take: the gentler the slope, the tighter the loops.
      const turn = 1.15 + 0.7 * Math.min(1, (-0.2 - bi) / 0.8);
      let [x, y] = [-60, cy];
      const pts: Pt[] = [];
      for (let u = 0; x < W + 20 && u < 4000; u += 2) { const a = turn * Math.cos((2 * Math.PI * u) / 190); x += 2 * Math.cos(a); y += 2 * Math.sin(a); pts.push([x, y]); }
      const mid = (Math.max(...pts.map((p) => p[1])) + Math.min(...pts.map((p) => p[1]))) / 2;
      threads.push({ pts: pts.map(([a, b]) => [a, b - mid + cy]), w: 9 });
    } else {
      const n = kind === 'wandering' ? 2 : 3 + Math.round(3 * Math.min(1, (bi - 0.2) / 0.8));
      for (let i = 0; i < n; i++) {
        const [off, phase, wave] = [(i - (n - 1) / 2) * (bedW / n) * 0.8, rng() * 6, 80 + 50 * rng()];
        threads.push({ pts: Array.from({ length: 101 }, (_, j) => [j * 4, cy + off + (bedW / (n + 1)) * Math.sin((2 * Math.PI * j * 4) / wave + phase)] as Pt), w: kind === 'wandering' ? 7 : 5 });
      }
    }
    const wa = deep(COL.water);
    const se = deep(COL.sediment);
    parts.push(
      box(0, top, W, h, '#dfe6d6'),
      ...(kind === 'meandering' ? [] : [box(0, cy - bedW / 2 - 5, W, bedW + 10, '#e3cfa6'), svg('path', { d: GRAVEL(cy, bedW), fill: se, opacity: 0.55 })]),
      ...threads.map((c) => run(c.pts, wa, c.w + 3)), ...threads.map((c) => run(c.pts, '#8dbbd9', c.w)),
      rule(0, top, W, top), rule(0, top + h, W, top + h),
      ink(12, 20, kind === 'braided' ? 'Braided' : kind === 'wandering' ? 'Wandering, between the two' : 'Meandering', { as: 'title' }),
      arrow(330, 15, 388, 15, deep(COL.flow), 2.4),
    );
    // The chart: slope against sediment supply, by equal ratios, with the zone between the two kinds of river.
    const a = axes(LOOK, { x: 56, y: 184, w: 328, h: 104, across: { from: 0.25, to: 4, log: true, marks: [[0.25, 'little'], [1, 'ordinary'], [4, '']], name: 'sand and gravel supplied' }, up: { from: 0.2, to: 20, log: true, marks: [0.2, 1, 5, 20], name: 'slope, meters down in a kilometer' } });
    const edge = (i: number) => Array.from({ length: 21 }, (_, j) => { const sup = 0.25 * 16 ** (j / 20); return [sup, Math.max(0.2, Math.min(20, 1000 * braidSlope(BRAID_Q) * 10 ** (i - 0.7 * Math.log10(sup))))] as const; });
    const all = (v: number) => [[0.25, v], [4, v]] as const;
    parts.push(
      a.between(all(20), edge(0.2), COL.sediment, 0.3), a.between(edge(-0.2), all(0.2), COL.water, 0.26),
      ...a.ground.slice(1),
      a.curve(edge(0.2), se, 1.6, '5 3'), a.curve(edge(-0.2), wa, 1.6, '5 3'),
      ink(a.X(3.7), 202, 'braided', { anchor: 'end', color: se }), ink(64, 281, 'meandering', { color: wa }),
      soft(a.X(0.3), a.Y(1000 * braidSlope(BRAID_Q) * 10 ** (-0.7 * Math.log10(0.39))) + 4, 'wandering'),
      soft(384, 306, 'a glacier’s worth', { anchor: 'end' }),
      a.dot(supply, slope * 1000, COL.flow, 7),
    );
    redraw(g, ...parts);
    if (kind === 'braided') sawBraid = true;
    if (kind === 'meandering') sawMeander = true;
    const drop = slope * 1000;
    f.readout.textContent = kind === 'braided'
      ? `A drop of ${drop < 1 ? drop.toFixed(1) : Math.round(drop)} m in every kilometre, with ${supply >= 2 ? 'a heavy load of gravel' : 'its load'}: more than one channel can carry. Bars build in mid-channel and the river splits around them, like the White below Rainier.`
      : kind === 'wandering'
        ? 'Between the two: a main channel with a side channel or two around gravel islands, shifting in big floods. Many Puget Sound rivers are like this where they leave the mountains.'
        : `A drop of ${drop < 1 ? drop.toFixed(1) : Math.round(drop)} m in every kilometre and a load one channel can carry: a single channel that winds in loops, like the Snoqualmie below Fall City.`;
    if (sawBraid && sawMeander && t.goal === 'both') t.done();
  };
  const ss = slider('Slope', { steps: SLOPES, value: slope, show: (v) => `${v * 1000 < 1 ? (v * 1000).toFixed(1) : Math.round(v * 1000)} m per km`, onInput: (v) => { slope = v; paint(); }, color: 'land' });
  const sp = slider('Sand and gravel supplied', { steps: SUPPLIES, value: supply, show: (v) => (v < 0.6 ? 'little' : v < 1.6 ? 'ordinary' : v < 3 ? 'a lot' : 'a glacier’s worth'), onInput: (v) => { supply = v; paint(); }, color: 'sediment' });
  f.controls.append(ss.node, sp.node);
  paint();
  return f.node;
});

export const figures: Record<string, FigureFactory> = {
  'meanders-teacup': teacupFigure,
  'meanders-pushes': pushesStill,
  'meanders-section': sectionStill,
  'meanders-migrate': migrateFigure,
  'meanders-braid': braidFigure,
  'meanders-avulsion': avulsionStill,
};

