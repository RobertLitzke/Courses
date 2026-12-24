// Lesson 4, Where humus comes from: where the carbon in a kilogram of leaves,
// wood chips or roots ends up after years in soil with more or less clay and
// silt; and a still of a boreal island's forest floor, with the source of its
// carbon by depth (after Clemmensen and others, 2013).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, pick, player, slider } from './kit';
import { branching, grit, LOOK, PALE_THREAD, thread, torn, YOU } from './look';

const W = 400;

/**
 * Each input as two pools: fast (sugars, proteins, cellulose that is easy to
 * reach) and slow (cellulose wrapped in lignin, and lignin), with yearly
 * decay rates, and the share of what microbes digest from each that they
 * keep as body. Roots and their fungi die inside the soil, already against
 * the minerals, so more of their products are caught (`contact`).
 */
export const INPUTS = [
  { name: 'Leaves', fast: 0.6, kFast: 2, kSlow: 0.3, contact: 1 },
  { name: 'Wood chips', fast: 0.1, kFast: 1, kSlow: 0.08, contact: 1 },
  { name: 'Roots', fast: 0.5, kFast: 1.5, kSlow: 0.25, contact: 1.3 },
] as const;

/** The share of microbial bodies kept from digested fast and slow material. */
export const KEEP = { fast: 0.5, slow: 0.2 };
/** Yearly decay of matter bound to minerals: a mean life of about 140 years. */
export const K_MINERAL = 0.007;

/** The share of new microbial remains that bind to minerals, for soil with `fine` percent clay and silt. */
export const capture = (fine: number) => (0.5 * fine) / (fine + 20);

export interface Fate {
  /** Shares of the kilogram: breathed out, still as fragments, bound to minerals. */
  air: number;
  fragments: number;
  mineral: number;
}

/** Where a kilogram of carbon added as `input` is after `years`, in soil with `fine` percent clay and silt. */
export function fate(input: number, fine: number, years: number): Fate {
  const p = INPUTS[input];
  let fast = p.fast;
  let slow = 1 - p.fast;
  let mineral = 0;
  const steps = Math.round(years * 12);
  const c = Math.min(1, capture(fine) * p.contact);
  for (let s = 0; s < steps; s++) {
    const dFast = fast * (1 - Math.exp(-p.kFast / 12));
    const dSlow = slow * (1 - Math.exp(-p.kSlow / 12));
    fast -= dFast;
    slow -= dSlow;
    mineral = mineral * Math.exp(-K_MINERAL / 12) + c * (KEEP.fast * dFast + KEEP.slow * dSlow);
  }
  const fragments = fast + slow;
  return { air: 1 - fragments - mineral, fragments, mineral };
}

/** What the reader should work out: over 50 years most of the carbon is breathed out, and food that microbes eat fast leaves more bound to the minerals than wood that lingers. Inputs already tried stay in the lower strip, to compare. */
export const fateFigure = figure(['lasting'], (ctx, t) => {
  const f = LOOK.frame(W, 314, 5);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let input = 0;
  let fine = 30;
  let years = 10;
  const tried = new Set<number>();
  const [C_AIR, C_FRAG, C_MIN] = ['#fbfbf0', '#a5763f', COL.carbon];
  const plot = axes(LOOK, { x: 46, y: 30, w: 216, h: 158, across: { from: 0, to: 50, marks: [0, 10, 20, 30, 40, 50] }, up: { from: 0, to: 1, marks: [[0, '0'], [0.5, '50%'], [1, '100%']] } });
  const xs = Array.from({ length: 101 }, (_, i) => i / 2);
  const paint = () => {
    // Until the reader has guessed, only the empty axes are drawn.
    const shown = open();
    if (shown) tried.add(input);
    const run = xs.map((y) => fate(input, fine, y));
    const under = (v: (r: Fate) => number, fill: string) => svg('path', { d: `M${plot.X(0)},${plot.Y(0)}L${xs.map((y, i) => `${plot.X(y).toFixed(1)},${plot.Y(v(run[i])).toFixed(1)}`).join('L')}L${plot.X(50)},${plot.Y(0)}Z`, fill });
    const now = fate(input, fine, years);
    // The year the line stands on, as one tall column with its three shares.
    const [cx, cw] = [280, 26];
    const part = (from: number, share: number, fill: string) => svg('rect', { x: cx, y: plot.Y(from + share), width: cw, height: Math.max(0, plot.Y(from) - plot.Y(from + share)), fill, stroke: COL.ink, 'stroke-width': 1 });
    const named = (y: number, share: number, name: string, more: string, color: string) => [ink(320, y, `${Math.round(share * 100)}%`, { color }), soft(320, y + 14, name), ...(more ? [soft(320, y + 27, more)] : [])];
    // From the middle of a share of the column to its number.
    const lead = (from: number, share: number, y: number) => svg('path', { d: `M${cx + cw},${plot.Y(from + share / 2).toFixed(1)}L${cx + cw + 11},${y - 4}`, stroke: LOOK.color.soft, 'stroke-width': 1 });
    redraw(g,
      ink(46, 18, shown ? `${INPUTS[input].name}, year ${years}` : 'A kilogram of carbon'),
      ...plot.ground,
      ...(shown ? [
        svg('rect', { x: plot.X(0), y: plot.Y(1), width: plot.X(50) - plot.X(0), height: plot.Y(0) - plot.Y(1), fill: C_AIR }),
        under((r) => r.mineral + r.fragments, C_FRAG), under((r) => r.mineral, C_MIN),
      ] : []),
      soft(262, 219, 'years', { anchor: 'end' }),
      ...(shown ? [
        svg('path', { d: `M${plot.X(years)},${plot.Y(1)}V${plot.Y(0)}`, stroke: YOU, 'stroke-width': 2.6 }),
        part(0, now.mineral, C_MIN), part(now.mineral, now.fragments, C_FRAG), part(now.mineral + now.fragments, now.air, C_AIR),
        lead(now.mineral + now.fragments, now.air, 44), lead(now.mineral, now.fragments, 102), lead(0, now.mineral, 160),
        ...named(44, now.air, 'breathed out', '', COL.ink), ...named(102, now.fragments, 'fragments', '', deep(C_FRAG)), ...named(160, now.mineral, 'bound to', 'minerals', C_MIN),
      ] : []),
      // Every input tried, side by side: what is bound in the same soil at the same year.
      ink(12, 242, 'Bound to minerals'), soft(388, 242, `year ${years}, ${fine}% clay and silt`, { anchor: 'end' }),
      ...INPUTS.flatMap((p, i) => {
        const y = 252 + i * 20;
        const v = fate(i, fine, years).mineral;
        return [svg('rect', { x: 96, y, width: 250, height: 12, fill: COL.ink, opacity: 0.08 }), (i === input && shown ? ink : soft)(12, y + 10, p.name),
          ...(shown && tried.has(i) ? [svg('rect', { x: 96, y, width: (250 * Math.min(0.25, v)) / 0.25, height: 12, fill: C_MIN, opacity: i === input ? 1 : 0.55 }), ink(388, y + 10, `${(v * 100).toFixed(0)}%`, { anchor: 'end' })] : [soft(102, y + 10, 'not tried')])];
      }),
    );
    if (!shown) return;
    f.readout.textContent = input === 1
      ? 'Wood chips stay as fragments for a decade or two, the brown sponge of lesson 1, but few microbial bodies are made from them, so little ends up bound to minerals.'
      : input === 0
        ? 'Leaves are mostly breathed out within a few years, but microbes build bodies efficiently from their easy carbon, and some of those remains bind to the minerals and stay.'
        : 'Roots and their fungi die inside the soil, against the minerals, so more of the remains are caught. This is the source Clemmensen found in the island soils.';
    if (fine < 15) f.readout.textContent += ' With little clay and silt, there is little surface to bind to.';
    if (tried.size >= 2 && years >= 25) t.done();
  };
  const ip = pick(INPUTS.map((i) => i.name), input, (i) => { input = i; paint(); });
  const fs = slider('Clay and silt', 5, 70, 5, fine, (v) => `${v}%`, (v) => { fine = v; paint(); }, 'soil');
  const ys = slider('Years', 0, 50, 1, years, (v) => `${v}`, (v) => { years = v; paint(); }, 'wood');
  const play = player(ys, ctx, { seconds: 8 });
  f.controls.append(ip.node, fs.node, play.node, ys.node);
  const open = guessFirst(t, f, {
    ask: 'A kilogram of carbon goes into a bed as leaves, or as wood chips. After 50 years, which has left more carbon bound to the soil’s minerals?',
    options: ['The leaves', 'The wood chips', 'Both the same'],
    answer: 0,
    sliders: [fs, ys],
    buttons: ip.buttons,
    hidden: [play.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- The island forest floor (still) -----------------------------------------------------------------

/** Layers of a boreal forest floor from the top, with a rough age and the share of their carbon from roots and root fungi. */
export const LAYERS = [
  { name: 'fresh litter', age: 'this year', fromBelow: 0.1, h: 20 },
  { name: 'rotting litter', age: 'a few years', fromBelow: 0.35, h: 26 },
  { name: 'upper humus', age: 'decades', fromBelow: 0.65, h: 40 },
  { name: 'deep humus', age: 'centuries', fromBelow: 0.75, h: 56 },
] as const;

/** What the reader should see: the deeper and older the layer, the more of its carbon came from roots and their fungi, not from fallen needles. */
export const islandStill = () => {
  const s = LOOK.still(W, 326, LOOK.dusk);
  const { cream, pale } = LOOK;
  const rng = makeRng(30);
  const [FALL, x0, w, first] = ['#e6a043', 12, 178, 62];
  const shades = ['#94703f', '#7a5531', '#56371f', '#392213'];
  const heights = [32, 42, 58, 76];
  const needle = (x: number, y: number, a: number) => `M${x.toFixed(1)},${y.toFixed(1)}l${(Math.cos(a) * 13).toFixed(1)},${(Math.sin(a) * 13).toFixed(1)}`;
  let y = first;
  s.svg.append(cream(x0, 22, 'Falls from above', { color: FALL }), svg('path', { d: Array.from({ length: 9 }, (_, i) => needle(20 + i * 19, 32 + rng() * 14, 0.6 + rng())).join(''), stroke: FALL, 'stroke-width': 2, 'stroke-linecap': 'round' }),
    cream(214, 22, 'Where each layer’s'), cream(214, 37, 'carbon came from'));
  const foot = first + heights.reduce((a, b) => a + b, 0);
  s.svg.append(svg('path', { d: torn(x0, foot - 2, w, 34, 44, 2), fill: '#8f8478' }), grit(x0, foot, w, 30, 0.7, 0.2, 9));
  LAYERS.forEach((l, i) => {
    const h = heights[i];
    s.svg.append(svg('path', { d: torn(x0, y, w, h + 3, 50 + i, 2), fill: shades[i] }));
    // Needles in it as fallen matter, threads as what came from below, each by its share.
    s.svg.append(svg('path', { d: Array.from({ length: Math.round((1 - l.fromBelow) * h * 0.9) }, () => needle(x0 + 8 + rng() * (w - 26), y + 5 + rng() * (h - 12), rng() * 6.3)).join(''), stroke: FALL, 'stroke-width': 1.7, 'stroke-linecap': 'round', opacity: 0.85 }));
    for (let k = 0; k < Math.round(l.fromBelow * h * 0.2); k++) s.svg.append(thread(branching(x0 + 26 + rng() * (w - 52), y + h * (0.3 + rng() * 0.4), rng() * 6.3, 18, 300 + i * 20 + k, 2), 1, PALE_THREAD));
    const [bx, bw] = [214, 174];
    const cut = bw * (1 - l.fromBelow);
    s.svg.append(
      svg('rect', { x: bx, y: y + 20, width: cut, height: h - 25, fill: FALL }), svg('rect', { x: bx + cut, y: y + 20, width: bw - cut, height: h - 25, fill: PALE_THREAD }),
      cream(bx, y + 14, l.name), pale(bx + bw, y + 14, l.age, { anchor: 'end' }),
    );
    y += h;
  });
  // The root of a living tree, and the threads of its fungi going up into the humus.
  const root = `M${x0 + w - 6},${foot + 22}C140,${foot + 6} 120,${foot - 12} 84,${foot - 20}S40,${foot - 44} 26,${foot - 62}`;
  s.svg.append(svg('path', { d: root, fill: 'none', stroke: '#24140b', 'stroke-width': 9, 'stroke-linecap': 'round' }), svg('path', { d: root, fill: 'none', stroke: '#b98a5c', 'stroke-width': 6, 'stroke-linecap': 'round' }),
    ...[[120, -13], [84, -20], [56, -34]].map(([x, dy], i) => thread(branching(x, foot + dy, -Math.PI / 2 + 0.3 - i * 0.2, 56, 400 + i), 1.6, PALE_THREAD)),
    cream(x0 + 8, foot + 24, 'mineral soil', { edge: '#3a2a22' }),
    cream(x0, 312, 'Roots and root fungi, from below', { color: PALE_THREAD }));
  return { node: s.node };
};
