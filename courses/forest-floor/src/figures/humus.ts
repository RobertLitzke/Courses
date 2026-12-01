// Lesson 4, Where humus comes from: where the carbon in a kilogram of leaves,
// wood chips or roots ends up after years in soil with more or less clay and
// silt; and a still of a boreal island's forest floor, with the source of its
// carbon by depth (after Clemmensen and others, 2013).

import { svg } from 'didactics/dom';
import { line, redraw, small, still } from 'didactics/draw';
import { axes, COL, figure, frame, guessFirst, legend, pick, player, slider, wrapped } from './kit';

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

/** The share of new microbial remains that bind to minerals, for soil with `fine` per cent clay and silt. */
export const capture = (fine: number) => (0.5 * fine) / (fine + 20);

export interface Fate {
  /** Shares of the kilogram: breathed out, still as fragments, bound to minerals. */
  air: number;
  fragments: number;
  mineral: number;
}

/** Where a kilogram of carbon added as `input` is after `years`, in soil with `fine` per cent clay and silt. */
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

export const fateFigure = figure(['lasting'], (ctx, t) => {
  const f = frame(W, 250, 3);
  const g = svg('g');
  f.svg.append(g);
  let input = 0;
  let fine = 30;
  let years = 10;
  const tried = new Set<number>();
  const C_AIR = '#c9c2b4';
  const C_FRAG = COL.wood;
  const C_MIN = COL.carbon;
  const paint = () => {
    // Until the reader has guessed, only the empty axes are drawn.
    const shown = open();
    const ax = axes({ x: 40, y: 20, w: 200, h: 150, xmin: 0, xmax: 50, ymin: 0, ymax: 1, xticks: [0, 10, 25, 50], yticks: [0, 0.5, 1], yfmt: (v) => `${Math.round(v * 100)}%`, xlabel: 'years', ink: COL.ink, grid: COL.grid });
    // Stacked areas over 50 years: bound to minerals at the bottom, fragments above, air on top.
    const xs = Array.from({ length: 51 }, (_, i) => i);
    const fs = xs.map((y) => fate(input, fine, y));
    const band = (lo: (v: Fate) => number, hi: (v: Fate) => number, fill: string) => svg('path', {
      d: `M${xs.map((y, i) => `${ax.X(y)},${ax.Y(hi(fs[i]))}`).join(' L')} L${[...xs].reverse().map((y) => `${ax.X(y)},${ax.Y(lo(fs[y]))}`).join(' L')} Z`,
      fill, opacity: 0.85,
    });
    const now = fate(input, fine, years);
    redraw(g,
      ...(shown ? [
        band(() => 0, (v) => v.mineral, C_MIN),
        band((v) => v.mineral, (v) => v.mineral + v.fragments, C_FRAG),
        band((v) => v.mineral + v.fragments, () => 1, C_AIR),
        line(ax.X(years), 20, ax.X(years), 170, COL.ink, 1.2),
        small(256, 30, `${INPUTS[input].name}, year ${years}`, { bold: true }),
        small(256, 52, `breathed out: ${Math.round(now.air * 100)}%`),
        small(256, 70, `fragments: ${Math.round(now.fragments * 100)}%`),
        small(256, 88, `bound to minerals: ${Math.round(now.mineral * 100)}%`, { bold: true }),
      ] : []),
      ...ax.parts,
      small(256, 112, `soil: ${fine}% clay and silt`, { soft: true }),
      ...legend(40, 214, [{ text: 'breathed out', color: C_AIR }, { text: 'fragments', color: C_FRAG }, { text: 'bound to minerals', color: C_MIN }]),
      ...wrapped(40, 232, 'A kilogram of carbon added once. A model; the shares are illustrative.', 60, { soft: true }),
    );
    if (!shown) return;
    tried.add(input);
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

export const islandStill = () => {
  const s = still(W, 210);
  const parts: SVGElement[] = [];
  let y = 24;
  parts.push(small(10, 14, 'layer', { bold: true }), small(150, 14, 'carbon from', { bold: true }));
  for (const l of LAYERS) {
    const shade = Math.round(150 - (y - 24) * 0.7);
    parts.push(svg('rect', { x: 10, y, width: 120, height: l.h, fill: `rgb(${shade}, ${Math.round(shade * 0.78)}, ${Math.round(shade * 0.55)})` }));
    parts.push(small(16, y + 14, l.name, { fill: '#fffaf0', bold: true }), small(16, y + 27 > y + l.h - 2 ? y + 14 : y + 27, l.h > 30 ? l.age : '', { fill: '#fffaf0' }));
    const bw = 230;
    parts.push(svg('rect', { x: 150, y: y + 4, width: bw * (1 - l.fromBelow), height: l.h - 8, fill: '#c98a2e', opacity: 0.8 }));
    parts.push(svg('rect', { x: 150 + bw * (1 - l.fromBelow), y: y + 4, width: bw * l.fromBelow, height: l.h - 8, fill: COL.hypha, opacity: 0.95 }));
    y += l.h;
  }
  parts.push(line(10, y, 130, y, COL.ink, 1), small(10, y + 14, 'mineral soil', { soft: true }));
  parts.push(
    svg('rect', { x: 150, y: y + 4, width: 11, height: 11, fill: '#c98a2e' }), small(166, y + 14, 'needles and leaves from above'),
    svg('rect', { x: 150, y: y + 22, width: 11, height: 11, fill: COL.hypha }), small(166, y + 32, 'roots and root fungi from below'),
  );
  s.svg.append(...parts);
  return { node: s.node };
};
