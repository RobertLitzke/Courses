// Lesson 11, The plant with no green: the two kinds of root fungus, the
// trade of sugar for phosphorus as soil phosphorus changes, and Björkman's
// tracer running from a spruce through a fungus into pinesap (painted in
// pale-art.ts).

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { span, words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, player, slider, toggles } from './kit';
import { PACE } from '../../../../models/diagram-art/src/traffic';
import { cell, INK, LOOK } from './look';
import { H, HOT, paintTracer, TRENCH } from './pale-art';
import { bar, leaf, shape, soil, stem } from './plate';

const W = 400;

// ---- Two kinds of partnership (still) --------------------------------------------------------------

/** What the reader should work out: in one kind the fungus stays outside the root's cells, in the other it goes in and branches there. */
export const kindsStill = () => {
  const s = LOOK.still(W, 316, LOOK.dusk);
  const { cream, pale, color } = LOOK;
  const FUNGUS = '#f1e3bb';
  const ROOT = '#a9966a';
  const thread = (d: string, w = 1.6, o = 0.95) => svg('path', { d, fill: 'none', stroke: FUNGUS, 'stroke-width': w, 'stroke-linecap': 'round', opacity: o });
  const wall = (x: number, y: number, w: number, h: number, i: number) => shape(cell(x, y, w, h, i, 0.75, 0.025), ROOT, 0.42, 1.2, '#e2d3a4');
  const out: SVGElement[] = [];
  // Left: a root tip cut lengthwise. Cells in columns, narrowing to the tip.
  const cx = 104;
  const half = (y: number) => (y < 168 ? 33 : 33 * Math.sqrt(Math.max(0, 1 - ((y - 168) / 46) ** 2)));
  const edge: P[] = [];
  for (let y = 62; y <= 214; y += 8) edge.push([cx - half(y) - 7, y]);
  for (let y = 214; y >= 62; y -= 8) edge.push([cx + half(y) + 7, y]);
  out.push(svg('path', { d: `M${edge.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' L')}`, fill: 'none', stroke: FUNGUS, 'stroke-width': 13, 'stroke-linejoin': 'round', opacity: 0.4 }));
  // The felt: short threads tangled along the outside.
  edge.forEach(([x, y], i) => { if (i % edge.length) for (const k of [0, 1, 2]) out.push(thread(`M${x - 5 + k * 4},${y - 7} q${k % 2 ? 7 : -6},6 ${(i % 3) - 1},14`, 1, 0.8)); });
  for (let r = 0; r < 8; r++) for (let k = 0; k < 4; k++) {
    const y = 71 + r * 18.6;
    const w = (half(y + 5) * 2) / 4;
    if (w > 5) out.push(...wall(cx - half(y + 5) + (k + 0.5) * w, y, w - 1.6, 17, r * 5 + k));
  }
  // Threads between the outer cells, never into them.
  for (const d of [-1, 1]) {
    out.push(thread(`M${cx + d * 17},64 V186`, 2.2));
    for (const y of [80, 98.8, 117.4, 136, 154.6, 173]) out.push(thread(`M${cx + d * 17},${y} H${cx + d * 36}`, 2));
  }
  for (const [y, dx, dy] of [[86, -62, -14], [118, -66, 8], [150, -64, 30], [190, -44, 44], [92, 58, -20], [130, 56, 6], [160, 54, 32], [200, 34, 40], [216, 6, 32]]) {
    const x = dy === 32 && dx === 6 ? cx : cx + Math.sign(dx) * (half(y) + 12);
    out.push(thread(`M${x},${y} q${dx * 0.4},${dy * 0.1 - 8} ${dx * 0.7},${dy * 0.7} t${dx * 0.3},${dy * 0.3}`, 1.3, 0.85));
  }
  // Right: a stretch of root, its threads going into the cells and branching.
  const [x0, y0, cw, ch] = [236, 66, 43, 49];
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) out.push(...wall(x0 + (k + 0.5) * cw, y0 + (r + 0.5) * ch, cw - 2, ch - 2, 60 + r * 4 + k));
  const tree = (x: number, y: number, deg: number, len: number, deep: number) => {
    const a = (deg * Math.PI) / 180;
    const [ex, ey] = [x + Math.cos(a) * len, y + Math.sin(a) * len];
    out.push(thread(`M${x.toFixed(1)},${y.toFixed(1)} L${ex.toFixed(1)},${ey.toFixed(1)}`, 0.7 + deep * 0.55));
    if (deep) for (const d of [-34, 4, 38]) tree(ex, ey, deg + d, len * 0.66, deep - 1);
  };
  for (const [r, k] of [[0, 0], [1, 1], [2, 0], [0, 2], [2, 2]]) {
    const [x, y] = [x0 + k * cw + cw / 2, y0 + (r + 1) * ch - 1];
    tree(x, y, -90, 15, 3);
  }
  for (const r of [1, 2, 3]) out.push(thread(`M${x0 - 34},${y0 + r * ch + (r === 2 ? 14 : -10)} Q${x0 - 14},${y0 + r * ch - 6} ${x0},${y0 + r * ch - 1} H${x0 + cw * 3} q18,2 32,${r * 7 - 16}`, 2));
  s.svg.append(
    cream(cx, 22, 'Ectomycorrhiza', { anchor: 'middle' }), pale(cx, 38, 'pines, firs, oaks, birches', { anchor: 'middle' }),
    cream(300, 22, 'Arbuscular mycorrhiza', { anchor: 'middle' }), pale(300, 38, 'about 7 plant species in 10', { anchor: 'middle' }),
    svg('path', { d: 'M200,14 V304', stroke: color.pale, opacity: 0.3 }),
    ...out,
    cream(cx, 272, 'stays outside the cells', { anchor: 'middle', color: FUNGUS }), pale(cx, 288, 'a felt round the root tip,', { anchor: 'middle' }), pale(cx, 303, 'threads running far out', { anchor: 'middle' }),
    cream(300, 272, 'goes inside the cells', { anchor: 'middle', color: FUNGUS }), pale(300, 288, 'little trees in them, where', { anchor: 'middle' }), pale(300, 303, 'the trade is made', { anchor: 'middle' }),
  );
  return { node: s.node };
};

// ---- The trade --------------------------------------------------------------------------------------

/**
 * A plant's growth (1 = never short of anything) with soil phosphorus `p`
 * (0 to 1, 1 = plenty), on its own or trading with a fungus. Growth is held
 * back by whichever runs short: the sugar it keeps, or the phosphorus it gets.
 * Sending a share `s` of its sugar to the fungus gives it phosphorus from
 * 1 + 10 s times as much soil; the plant sends the share that grows it most,
 * never more than a quarter.
 */
export function trade(p: number): { alone: number; partnered: number; share: number } {
  const alone = Math.min(1, p);
  // Best share: where the sugar kept (1 - s) meets the phosphorus got p (1 + 10 s).
  const share = p >= 1 ? 0 : Math.min(0.25, Math.max(0, (1 - p) / (1 + 10 * p)));
  const partnered = Math.min(1 - share, p * (1 + 10 * share));
  return { alone, partnered, share };
}

/** What the reader should work out: a fungus is worth its price in sugar only when there is too little phosphate within the roots' own reach. */
export const tradeFigure = figure(['trade'], (_ctx, t) => {
  const f = LOOK.frame(W, 312, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let p = 0.5;
  let sawLow = false;
  let sawHigh = false;
  const GROUND = 112;
  const LOW = 218;
  // One run of places for phosphate, the same under both plants.
  const spots = Array.from({ length: 70 }, (_, i): P => [6 + ((i * 74.6) % 180), GROUND + 12 + ((i * 41.3) % (LOW - GROUND - 20))]);
  /** A plant with its roots, grown to `size`, reaching `reach` to each side of its root. */
  const plantIn = (x: number, size: number, reach: number, fungus: boolean): SVGElement[] => {
    const [cx, h] = [x + 96, 10 + 58 * size];
    const n = 1 + Math.round(size * 3);
    return [
      svg('rect', { x: cx - reach, y: GROUND, width: reach * 2, height: LOW - GROUND - 6, rx: 12, fill: COL.mineral, opacity: 0.2 }),
      ...spots.slice(0, Math.round(p * spots.length)).map(([dx, y]) => { const got = Math.abs(x + 4 + dx - cx) <= reach; return svg('circle', { cx: x + 4 + dx, cy: y, r: got ? 3.6 : 2.6, fill: got ? deep(COL.mineral) : COL.mineral, 'fill-opacity': got ? 1 : 0.55 }); }),
      ...(fungus ? Array.from({ length: 16 }, (_, k) => { const d = k % 2 ? 1 : -1; const y = GROUND + 14 + k * 5; return svg('path', { d: `M${cx},${y} q${d * reach * 0.4},${-6 + (k % 5) * 2} ${d * reach * 0.7},${(k % 3) * 5 - 3} t${d * reach * 0.28},${(k % 4) * 3}`, stroke: '#8a7142', 'stroke-width': 1, fill: 'none' }); }) : []),
      ...stem([[cx, GROUND - 2], [cx - 2, GROUND + 30], [cx + 2, GROUND + 60], [cx, LOW - 16]], 7, 2, '#c9a36a', 0.8), ...[-1, 1].flatMap((d) => [26, 46, 66].map((y) => svg('path', { d: `M${cx},${GROUND + y} q${d * 5},4 ${d * 12},12`, stroke: INK, 'stroke-width': 1.1, fill: 'none' }))),
      ...stem([[cx, GROUND], [cx + 1, GROUND - h / 2], [cx, GROUND - h]], 3 + 3 * size, 2.5),
      ...Array.from({ length: n }, (_, k) => [-1, 1].flatMap((d) => leaf(cx, GROUND - h * (0.3 + (0.7 * (k + 1)) / n) + 3, 14 + 22 * size, 7 + 9 * size, d > 0 ? -22 : -158, { w: 1.1 }))).flat(),
    ];
  };
  const paint = () => {
    const r = trade(p);
    const pair = (x: number, name: string, v: number, share: number) => [
      ink(x + 4, 18, name),
      ink(x + 4, 246, 'growth', { color: deep(COL.leaf) }), ...bar(x + 62, 236, 92, v, COL.leaf, 12), ink(x + 192, 246, `${Math.round(v * 100)}%`, { anchor: 'end' }),
      ink(x + 4, 270, 'sugar', { color: deep(COL.sugar) }), ...bar(x + 62, 260, 92, share, COL.sugar, 12), ink(x + 192, 270, `${Math.round(share * 100)}%`, { anchor: 'end' }), soft(x + 4, 285, 'paid to a fungus'),
    ];
    redraw(g,
      ...soil(4, GROUND, 192, LOW - GROUND), ...soil(204, GROUND, 192, LOW - GROUND),
      ...plantIn(4, r.alone, 12, false), ...plantIn(204, r.partnered, 12 * (1 + 10 * r.share), r.share > 0.01),
      ...pair(4, 'On its own', r.alone, 0), ...pair(204, 'With its fungus', r.partnered, r.share),
      svg('circle', { cx: 12, cy: 301, r: 3.6, fill: deep(COL.mineral) }), soft(20, 305, 'phosphate it can reach'),
      svg('circle', { cx: 212, cy: 301, r: 2.8, fill: COL.mineral, 'fill-opacity': 0.55 }), soft(220, 305, 'phosphate out of reach'),
    );
    if (p <= 0.25) sawLow = true;
    if (p >= 0.85) sawHigh = true;
    f.readout.textContent = p >= 0.85
      ? `Plenty of phosphate within the roots’ reach. The fungus has little to sell, so the plant pays it ${Math.round(r.share * 100) ? `only ${Math.round(r.share * 100)}% of its sugar` : 'nothing'} and grows about as well alone.`
      : p <= 0.25
        ? `Little phosphate, and what there is sits far from the root. Alone the plant manages ${Math.round(r.alone * 100)}% of full growth; paying the fungus ${Math.round(r.share * 100)}% of its sugar lifts that to ${Math.round(r.partnered * 100)}%.`
        : `Some phosphate. The plant pays its fungus ${Math.round(r.share * 100)}% of its sugar and grows ${Math.round(r.partnered * 100)}% as well as an unhindered plant, against ${Math.round(r.alone * 100)}% alone.`;
    if (sawLow && sawHigh) t.done();
  };
  const ps = slider('Phosphate in the soil', 0.05, 1, 0.05, p, (v) => (v < 0.3 ? 'scarce' : v < 0.7 ? 'some' : 'plenty'), (v) => { p = v; paint(); }, 'mineral');
  f.controls.append(ps.node);
  paint();
  return f.node;
});

// ---- Björkman's tracer -----------------------------------------------------------------------------

/**
 * Where the tracer is, day by day: in the spruce's needles, its roots, the
 * fungus, and the pinesap (each a share of the dose). Every part uses up or
 * breathes out most of what reaches it, so little gets to the pinesap. The
 * rates are made up; the drawing shows when each part has tracer, not how much.
 */
export function tracer(days: number, trench: boolean) {
  let needles = 1;
  let roots = 0;
  let fungus = 0;
  let pinesap = 0;
  const out = [{ needles, roots, fungus, pinesap }];
  for (let d = 1; d <= days; d++) {
    const down = needles * 0.3;
    const out1 = roots * 0.05;
    const out2 = trench ? 0 : fungus * 0.05;
    needles -= down;
    roots += down - out1 - roots * 0.25;
    fungus += out1 - out2 - fungus * 0.2;
    pinesap += out2;
    out.push({ needles, roots, fungus, pinesap });
  }
  return out;
}

/** Each part's reading against the strongest it reaches in 14 days with the threads whole. */
export function readings(day: number, trench: boolean) {
  const whole = tracer(14, false);
  const now = tracer(14, trench)[day];
  const of = (k: 'needles' | 'roots' | 'fungus' | 'pinesap') => Math.min(1, now[k] / Math.max(...whole.map((d) => d[k])));
  return { needles: of('needles'), roots: of('roots'), fungus: of('fungus'), pinesap: of('pinesap') };
}
const HOW = (v: number) => (v <= 0 ? 'none' : v < 0.15 ? 'trace' : v < 0.5 ? 'weak' : v < 0.85 ? 'strong' : 'strongest');

/** What the reader should work out: the sugar in a plant with no green came out of a tree, through the fungus on both their roots, since cutting the threads stops it. */
export const tracerFigure = figure(['pinesap'], (ctx, t) => {
  let day = 0;
  let trench = false;
  let run = 0;
  let on = 0;
  const art: Stage = stage(W, H, (c) => paintTracer(c, art, readings(day, trench), trench, run, on), 0.4);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const { color, cream, pale } = LOOK;
  const paint = () => {
    const s = readings(day, trench);
    const held: [string, number][] = [['needles', s.needles], ['spruce roots', s.roots], ['fungus', s.fungus], ['pinesap', s.pinesap]];
    redraw(g,
      words(388, 28, `Day ${day}`, { as: 'title', anchor: 'end' }),
      words(166, 42, 'spruce, given', { as: 'note' }), words(166, 57, 'radioactive sugar', { as: 'note' }),
      words(388, 54, 'pinesap', { anchor: 'end' }), words(388, 69, 'no chlorophyll', { as: 'note', anchor: 'end' }),
      ...(trench ? [words(TRENCH + 14, 246, 'trench cuts the threads')] : [words(168, 252, 'fungal threads', { color: '#f1e3bb' })]),
      span(100, 140, 294, 140), words(197, 134, 'a meter', { as: 'note', anchor: 'middle' }),
      // How strong the tracer reads in each part.
      ...held.flatMap(([name, v], i) => {
        const x = 14 + i * 96;
        return [pale(x, 274, name), ...bar(x, 281, 84, v, HOT, 12, color.cream), cream(x, 311, HOW(v), { color: v > 0.05 ? HOT : color.pale })];
      }),
      pale(14, 329, 'each bar: against that part’s own strongest reading'),
    );
    art.paint();
    f.readout.textContent = day === 0
      ? 'Radioactive sugar put into the spruce. Press Play to follow it.'
      : trench
        ? `Day ${day}: the tracer runs to the spruce’s roots and the fungus on them, but the trench cuts the threads, and none reaches the pinesap.`
        : s.pinesap > 0.05
          ? `Day ${day}: down the spruce’s phloem to its roots, out into the fungus, along its threads and into the pinesap. Only a little gets that far, but a plant with no green now holds a tree’s sugar.`
          : `Day ${day}: the tracer runs down the spruce’s phloem to its roots, as lesson 9’s sugar does.`;
    if (!trench && s.pinesap > 0.3) t.done();
  };
  // The parcels move while the days pass, then fade.
  const flow = stir(art.node, ctx, (dt) => { run += dt * PACE; on = day ? Math.max(0, Math.min(1, on + (dt > 0.004 ? dt * 3 : -0.04))) : 0; art.flow(); }, 2.5);
  const days = slider('Days', 0, 14, 1, 0, (v) => `${v}`, (v) => { day = v; paint(); flow.wake(); }, 'heat');
  const play = player(days, ctx, { seconds: 8 });
  const cut = toggles(['Cut a trench between them'], [false], (o) => { trench = o[0]; days.set(0); });
  f.controls.append(play.node, days.node, cut.node);
  paint();
  return f.node;
});
