// Lesson 3, Do wood chips steal nitrogen?: a carbon and nitrogen ledger for a
// layer of mulch, month by month, and what it leaves for plants in the top
// 2 cm of soil and in the root zone below; and a still of fungi carrying
// nitrogen up into the mulch and carbon down into the soil.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { mix } from '../../../../models/diagram-art/src/paint';
import { COL, figure, guessFirst, pick, player, slider } from './kit';
import { branching, chip, EARTH, grit, LOOK, PALE_THREAD as PALE, thread, torn, YOU } from './look';

const W = 400;

/** A fungus's own body: about 10 parts carbon to 1 of nitrogen. */
export const BODY_CN = 10;
/** The share of the carbon it digests that a fungus builds into its body; it breathes out the rest. */
export const KEEP = 0.35;
/** Below this C:N, food gives a fungus more nitrogen than it needs, and it lets the rest go. */
export const THRESHOLD = BODY_CN / KEEP;

/** The mulches, 5 cm deep over a square meter: carbon in grams, its C:N, and the share of carbon digested each month while it is mixed into moist soil. */
export const MULCHES = [
  { name: 'Fresh wood chips', carbon: 2500, cn: 400, k: 0.03 },
  { name: 'Chips with leaves', carbon: 2500, cn: 120, k: 0.05 },
  { name: 'Sawdust', carbon: 2500, cn: 500, k: 0.06 },
  { name: 'Straw', carbon: 1500, cn: 80, k: 0.1 },
] as const;

/** Nitrogen the soil frees for plants each month, grams per square meter: in the top 2 cm, and in the root zone to 20 cm. */
export const SUPPLY = { top: 0.25, root: 1.5 };

export interface Month {
  month: number;
  /** Carbon and nitrogen left in the mulch, with the fungi in it (g). */
  carbon: number;
  nitrogen: number;
  /** Nitrogen taken from the soil this month (negative: given back). */
  draw: number;
  /** Nitrogen left for plants, as a share of a bare bed's, in each layer. */
  top: number;
  root: number;
}

/**
 * The ledger: each month the fungi digest a share of the mulch's carbon,
 * keep 35% of it as body and breathe out the rest. Their bodies need one
 * gram of nitrogen for every 10 of carbon. Whatever the digested mulch did
 * not hold, they take from the soil, less of it the more they want, and
 * digest less when short; once the mulch holds more than they need, the
 * surplus goes back. On top, the mulch rots at half the pace and draws on
 * the top 2 cm only; dug in, it draws on the whole root zone, and the top
 * 2 cm is part of it.
 */
export function ledger(mulch: number, onTop: boolean, months: number): Month[] {
  const m = MULCHES[mulch];
  let carbon = m.carbon;
  let nitrogen = m.carbon / m.cn;
  const k = m.k * (onTop ? 0.5 : 1);
  // The more nitrogen the fungi want, the harder it is to get: they take a
  // share of what the soil they reach frees, and digest less when short.
  const cap = onTop ? SUPPLY.top : SUPPLY.root;
  const out: Month[] = [];
  const share = (draw: number, supply: number) => Math.max(0, Math.min(1.3, 1 - draw / supply));
  for (let month = 0; month <= months; month++) {
    let digested = k * carbon;
    const perC = KEEP / BODY_CN - nitrogen / carbon;
    const want = perC * digested;
    if (want > 0) digested *= cap / (want + cap);
    const draw = month === 0 ? 0 : perC * digested;
    if (month > 0) {
      carbon -= (1 - KEEP) * digested;
      nitrogen += draw;
    }
    out.push({
      month, carbon, nitrogen, draw,
      top: share(draw, onTop ? SUPPLY.top : SUPPLY.root),
      root: onTop ? share(Math.min(0, draw), SUPPLY.root) : share(draw, SUPPLY.root),
    });
  }
  return out;
}

/** The first month the mulch gives nitrogen back, or undefined within `months`. */
export function payback(mulch: number, onTop: boolean, months = 240): number | undefined {
  return ledger(mulch, onTop, months).find((r) => r.month > 0 && r.draw < 0)?.month;
}

const C_TOP = '#b0561f';

/** What the reader should work out: chips on top rob only the top 2 cm, chips dug in rob the whole root zone, and both pay it back. The blue dots are the nitrogen left for plants, so a layer that runs short empties. */
export const borrowFigure = figure(['depth'], (ctx, t) => {
  const H = 306;
  const f = LOOK.frame(W, H, 4);
  const { ink, soft, deep } = LOOK;
  let mulch = 0;
  let onTop = true;
  let month = 3;
  const seen = new Set<string>();
  // The bed, 6 units a centimeter: 5 cm of mulch, the top 2 cm, and the root zone down to 20.
  const [bx, bw, line, top] = [10, 150, 82, 12];
  const face = [
    svg('path', { d: torn(bx, line + 4, bw + 2, 122, 3, 2), fill: EARTH.dark, opacity: 0.5 }),
    svg('path', { d: torn(bx, line, bw, 120, 3, 2), fill: EARTH.mid }),
    svg('path', { d: `M${bx},${line}h${bw}v${top}h-${bw}z`, fill: '#6d5238' }),
    grit(bx, line, bw, 120, 0.25, 0.4, 8),
  ];
  const g = svg('g');
  f.svg.append(...face, g);
  const plot = axes(LOOK, { x: 226, y: 40, w: 160, h: 132, across: { from: 0, to: 36, marks: [0, 12, 24, 36] }, up: { from: 0, to: 1.3, marks: [[0, '0'], [0.5, ''], [1, '100%']] } });
  const rng = makeRng(12);
  const bits = Array.from({ length: 34 }, () => [rng(), rng(), rng()] as const);
  const dotsTop = Array.from({ length: 14 }, (_, i) => [bx + 8 + i * 10.4, line + 4.5 + (i % 2) * 4] as const);
  const dotsRoot = Array.from({ length: 48 }, (_, i) => [bx + 9 + (i % 8) * 18.6 + rng() * 6, line + 23 + Math.floor(i / 8) * 16 + rng() * 6] as const);
  // The dots go out in a scattered order, not from one side.
  const order = (n: number, step: number) => Array.from({ length: n }, (_, i) => (i * step) % n);
  const [goTop, goRoot] = [order(14, 5), order(48, 19)];
  const bit = (x: number, y: number, turn: number): SVGElement => mulch === 2
    ? svg('path', { d: `M${x - 3},${y}l3,-2.4l3.4,1.6l-1,3z`, fill: '#d3a56a', stroke: '#5a3a20', 'stroke-width': 0.6 })
    : mulch === 3 ? svg('path', { d: `M${x - 13},${y - Math.sin(turn) * 5}L${x + 13},${y + Math.sin(turn) * 5}`, stroke: '#5a3a20', 'stroke-width': 3.4, 'stroke-linecap': 'round' })
      : chip(x, y, 19, 7, turn * 14);
  const over = (x: number, y: number, turn: number, i: number): SVGElement[] => mulch === 3
    ? [svg('path', { d: `M${x - 13},${y - Math.sin(turn) * 5}L${x + 13},${y + Math.sin(turn) * 5}`, stroke: '#e6c874', 'stroke-width': 2, 'stroke-linecap': 'round' })]
    : mulch === 1 && i % 3 === 0 ? [svg('path', { d: `M${x - 8},${y}Q${x},${y - 6} ${x + 8},${y}Q${x},${y + 6} ${x - 8},${y}Z`, fill: COL.leaf, stroke: '#27481d', 'stroke-width': 0.7 })] : [];

  /** A plant whose leaves pale as its nitrogen falls short: `share` 1 is full. */
  const plant = (x: number, y: number, h: number, share: number, root: string) => {
    const green = mix('#d9c04a', COL.leaf, Math.max(0, Math.min(1, (share - 0.35) / 0.6)));
    const size = h * (0.72 + 0.28 * Math.min(1, share));
    const leaf = (k: number, s: number) => `M${x},${y - size * k}q${s * size * 0.2},${-size * 0.32} ${s * size * 0.48},${-size * 0.3}q${-s * size * 0.12},${size * 0.28} ${-s * size * 0.48},${size * 0.3}`;
    return [svg('path', { d: root, fill: 'none', stroke: '#f6e7c4', 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
      svg('path', { d: `M${x},${y}v${-size}`, stroke: '#35571f', 'stroke-width': 2, 'stroke-linecap': 'round' }),
      ...[[0.3, 1], [0.45, -1], [0.7, 1], [0.8, -1]].map(([k, s]) => svg('path', { d: leaf(k, s), fill: green, stroke: '#35571f', 'stroke-width': 0.9 }))];
  };

  const paint = () => {
    // Until the reader has guessed, every layer keeps its nitrogen and the lines are not shown.
    const shown = open();
    const rows = ledger(mulch, onTop, 36);
    const now = rows[month];
    const [atTop, atRoot] = shown ? [now.top, now.root] : [1, 1];
    const cn = now.carbon / now.nitrogen;
    const word = (v: number) => (shown ? `${Math.round(v * 100)}%` : '');
    const dot = ([x, y]: readonly [number, number]) => svg('circle', { cx: x, cy: y, r: 2.9, fill: '#5f8bff', stroke: '#0f2350', 'stroke-width': 1 });
    // C:N on a scale by ratio, 10 to 500.
    const X = (v: number) => 24 + (Math.log(v / 10) / Math.log(50)) * 352;
    // Dug in, both layers run short alike: the top layer's line is dashed over the other's.
    const topLine = plot.curve(rows.map((r) => [r.month, r.top]), C_TOP, 3);
    if (!onTop) topLine.setAttribute('stroke-dasharray', '7 7');
    redraw(g,
      ...(onTop ? [] : bits.slice(0, 24).flatMap(([a, b, c], i) => { const [x, y] = [bx + 14 + a * (bw - 28), line + 20 + b * 92]; return [bit(x, y, c * 6), ...over(x, y, c * 6, i)]; })),
      ...plant(46, onTop ? line - 26 : line, 30, atTop, `M46,${onTop ? line - 26 : line}V${line + 4}M46,${line + 3}l-7,6M46,${line + 3}l7,6`),
      ...plant(122, onTop ? line - 26 : line, 46, atRoot, `M122,${onTop ? line - 26 : line}V${line + 62}M122,${line + 22}q-18,8 -24,32M122,${line + 30}q14,12 22,40M122,${line + 48}q-10,16 -12,40M122,${line + 60}q6,16 4,36`),
      ...(onTop ? bits.flatMap(([, b, c], i) => { const [x, y] = [bx + 9 + (i / 33) * (bw - 18), line - 4 - ((i * 7) % 4) * 6.4 - b * 2]; return [bit(x, y, c * 2 - 1), ...over(x, y, c * 2 - 1, i)]; }) : []),
      svg('path', { d: `M${bx},${line + top}h${bw + 4}`, stroke: LOOK.color.cream, 'stroke-width': 1.2, 'stroke-dasharray': '4 3' }),
      ...goTop.slice(0, Math.round(Math.min(1, atTop) * 14)).map((i) => dot(dotsTop[i])),
      ...goRoot.slice(0, Math.round(Math.min(1, atRoot) * 48)).map((i) => dot(dotsRoot[i])),
      ink(168, line + 7, 'top', { color: C_TOP }), ink(168, line + 21, '2 cm', { color: C_TOP }), ...(shown ? [ink(168, line + 36, word(atTop), { color: C_TOP })] : []),
      ink(168, line + 74, 'root', { color: deep(COL.nitrogen) }), ink(168, line + 88, 'zone', { color: deep(COL.nitrogen) }), ...(shown ? [ink(168, line + 103, word(atRoot), { color: deep(COL.nitrogen) })] : []),
      svg('circle', { cx: 17, cy: 215, r: 2.9, fill: '#5f8bff', stroke: '#0f2350', 'stroke-width': 1 }), soft(25, 219, 'nitrogen left for plants'),
      ink(388, 18, 'Nitrogen, against a bare bed’s', { anchor: 'end' }),
      ...plot.ground,
      soft(386, 203, 'months', { anchor: 'end' }),
      ...(shown ? [
        plot.curve(rows.map((r) => [r.month, r.root]), COL.nitrogen, 3), topLine,
        svg('path', { d: `M${plot.X(month)},40V172`, stroke: COL.ink, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }),
        plot.dot(month, atRoot, COL.nitrogen), plot.dot(month, atTop, C_TOP),
      ] : []),
      // The mulch's own carbon to nitrogen, on its way down to where it pays back.
      svg('path', { d: `M${X(10)},262H${X(THRESHOLD)}`, stroke: COL.nitrogen, 'stroke-width': 9 }), svg('path', { d: `M${X(THRESHOLD)},262H${X(500)}`, stroke: COL.wood, 'stroke-width': 9, opacity: 0.55 }),
      ink(24, 247, 'gives nitrogen back', { color: deep(COL.nitrogen) }), ink(376, 247, 'takes nitrogen', { anchor: 'end', color: deep(COL.wood) }),
      svg('path', { d: `M${X(THRESHOLD)},254v17`, stroke: COL.ink, 'stroke-width': 1.6 }), soft(X(THRESHOLD), 285, `${Math.round(THRESHOLD)}`, { anchor: 'middle' }), soft(X(100), 285, '100', { anchor: 'middle' }), soft(X(500), 285, '500', { anchor: 'end' }), soft(X(10), 285, '10'),
      svg('circle', { cx: X(Math.min(500, cn)), cy: 262, r: 7, fill: YOU, stroke: COL.ink, 'stroke-width': 1.6 }),
      ink(200, 301, `carbon to nitrogen in the mulch, now ${Math.round(cn)} to 1`, { anchor: 'middle' }),
    );
    if (!shown) return;
    seen.add(onTop ? 'top' : 'in');
    const back = payback(mulch, onTop);
    const name = MULCHES[mulch].name.toLowerCase();
    const one = mulch >= 2; // sawdust and straw are one thing, chips are many
    const [They, take, give] = one ? ['It', 'takes', 'gives'] : ['They', 'take', 'give'];
    f.readout.textContent = now.draw <= 0 && month > 0
      ? `The ${name} now ${one ? 'holds more nitrogen than its' : 'hold more nitrogen than their'} fungi need, so ${They.toLowerCase()} ${give} some back to the soil.`
      : onTop
        ? `On top, the ${name} ${take} nitrogen from the top 2 cm of soil; the root zone below barely notices. ${back && back <= 36 ? `${They} ${give} it back after about ${back} months.` : `${They} ${one ? 'is' : 'are'} still borrowing at three years, and ${one ? 'pays' : 'pay'} back far later than if dug in.`}`
        : `Dug in, the ${name} ${take} nitrogen from the whole root zone, where every plant feels it. ${back && back <= 36 ? `${They} ${give} it back after about ${back} months.` : `${They} ${one ? 'is' : 'are'} still borrowing at three years.`}`;
    if (seen.size === 2 && month >= 12) t.done();
  };
  const mp = pick(MULCHES.map((m) => m.name), mulch, (i) => { mulch = i; paint(); });
  const pp = pick(['On top', 'Dug in'], 0, (i) => { onTop = i === 0; paint(); });
  const ms = slider('Month', 0, 36, 1, month, (v) => `${v}`, (v) => { month = v; paint(); }, 'wood');
  const play = player(ms, ctx, { seconds: 8 });
  f.controls.append(mp.node, pp.node, play.node, ms.node);
  const open = guessFirst(t, f, {
    ask: 'Fresh wood chips are spread 5 cm deep on a bed. Where do plants run short of nitrogen?',
    options: ['In the top centimeter or two of soil', 'All through the root zone', 'Nowhere: the chips add nitrogen'],
    answer: 0,
    sliders: [ms],
    buttons: [...mp.buttons, ...pp.buttons],
    hidden: [play.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Fungi across the interface (still) --------------------------------------------------------------

/** What the reader should see: threads run from the chips a centimeter or two into the soil, and carry both ways, nitrogen up and carbon down. */
export const interfaceStill = () => {
  const [H, line] = [286, 122];
  const s = LOOK.still(W, H, LOOK.dusk);
  const { cream, pale, lit } = LOOK;
  const rng = makeRng(6);
  const N = mix(lit(COL.nitrogen), '#ffffff', 0.35);
  const edge = '#33231a';
  s.svg.append(
    svg('path', { d: torn(-6, line, W + 12, H - line + 8, 7, 3), fill: '#5b4431' }),
    grit(0, line, W, H - line, 0.22, 0.3, 5),
    ...Array.from({ length: 46 }, (_, i) => chip(8 + (i * 61.8) % 388, line - 8 - Math.floor(i / 12) * 17 - rng() * 6, 40, 13, (rng() - 0.5) * 34, ['#a67c4e', '#8f6439', '#b98e5c'][i % 3])),
  );
  // Fine threads through the chips and just under them; four cords cross from one to the other.
  for (let i = 0; i < 16; i++) s.svg.append(thread(branching(14 + i * 25, line - 34 + (i % 3) * 9, 0.5 + rng() * 2.1, 34, 40 + i), 1, PALE));
  const cords = [52, 142, 252, 344].map((x, i) => ({ x, bend: i % 2 ? -9 : 9 }));
  for (const [i, { x, bend }] of cords.entries()) {
    s.svg.append(thread(branching(x, line + 42, Math.PI / 2 - 0.7, 34, 70 + i), 1.1, PALE), thread(branching(x, line + 42, Math.PI / 2 + 0.7, 34, 90 + i), 1.1, PALE),
      thread(`M${x},${line - 48}C${x + bend},${line - 20} ${x - bend},${line + 14} ${x},${line + 44}`, 5));
  }
  // What each pair carries.
  const beads = (x: number, up: boolean, color: string) => [
    ...[-40, -24, -8, 8, 24, 40].map((d) => svg('circle', { cx: x, cy: line + d, r: 4.6, fill: color, stroke: '#1d1016', 'stroke-width': 1.3 })),
    svg('path', { d: up ? `M${x - 8},${line - 49}l8,-12l8,12z` : `M${x - 8},${line + 49}l8,12l8,-12z`, fill: color, stroke: '#1d1016', 'stroke-width': 1.3 }),
  ];
  const C = '#ffd08a';
  s.svg.append(...beads(80, true, N), ...beads(280, false, C),
    cream(94, line + 70, 'nitrogen up', { color: N, edge }), cream(294, line + 70, 'carbon down', { color: C, edge }),
    cream(12, 24, 'Straw or wood chips', { as: 'title' }), pale(12, 41, 'much carbon, little nitrogen'),
    // How deep the feeding threads go.
    svg('path', { d: `M390,${line + 4}h-8v80h8`, fill: 'none', stroke: LOOK.color.cream, 'stroke-width': 1.5 }),
    cream(376, line + 104, 'a centimeter or two', { anchor: 'end', edge }),
    cream(12, H - 30, 'Soil', { as: 'title', edge }), pale(12, H - 13, 'fungal threads reach only into its top', { edge }),
  );
  return { node: s.node };
};
