// Lesson 3, Do wood chips steal nitrogen?: a carbon and nitrogen ledger for a
// layer of mulch, month by month, and what it leaves for plants in the top
// 2 cm of soil and in the root zone below; and a still of fungi carrying
// nitrogen up into the mulch and carbon down into the soil.

import { svg } from 'didactics/dom';
import { line, redraw, small, still } from 'didactics/draw';
import { axes, COL, figure, frame, guessFirst, legend, pick, player, slider, wrapped } from './kit';

const W = 400;

/** A fungus's own body: about 10 parts carbon to 1 of nitrogen. */
export const BODY_CN = 10;
/** The share of the carbon it digests that a fungus builds into its body; it breathes out the rest. */
export const KEEP = 0.35;
/** Below this C:N, food gives a fungus more nitrogen than it needs, and it lets the rest go. */
export const THRESHOLD = BODY_CN / KEEP;

/** The mulches, 5 cm deep over a square metre: carbon in grams, its C:N, and the share of carbon digested each month while it is mixed into moist soil. */
export const MULCHES = [
  { name: 'Fresh wood chips', carbon: 2500, cn: 400, k: 0.03 },
  { name: 'Chips with leaves', carbon: 2500, cn: 120, k: 0.05 },
  { name: 'Sawdust', carbon: 2500, cn: 500, k: 0.06 },
  { name: 'Straw', carbon: 1500, cn: 80, k: 0.1 },
] as const;

/** Nitrogen the soil frees for plants each month, grams per square metre: in the top 2 cm, and in the root zone to 20 cm. */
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

export const borrowFigure = figure(['depth'], (ctx, t) => {
  const f = frame(W, 256, 3);
  const g = svg('g');
  f.svg.append(g);
  let mulch = 0;
  let onTop = true;
  let month = 3;
  const seen = new Set<string>();
  const paint = () => {
    // Until the reader has guessed, the bed and the lines are not shown.
    const shown = open();
    const rows = ledger(mulch, onTop, 36);
    const now = rows[month];
    const shade = (v: number) => (!shown ? COL.soil : v < 0.5 ? COL.bad : v < 0.9 ? '#d9a441' : COL.nitrogen);
    const parts: SVGElement[] = [];
    // The bed: mulch on top or mixed in, the top 2 cm and the root zone.
    const x0 = 14;
    const bw = 92;
    if (onTop) parts.push(svg('rect', { x: x0, y: 24, width: bw, height: 22, fill: COL.wood, opacity: 0.8 }), small(x0 + bw / 2, 18, 'mulch', { anchor: 'middle' }));
    parts.push(svg('rect', { x: x0, y: 46, width: bw, height: 12, fill: shade(now.top), opacity: 0.55 }));
    parts.push(svg('rect', { x: x0, y: 58, width: bw, height: 110, fill: shade(now.root), opacity: 0.35 }));
    if (!onTop) for (let i = 0; i < 26; i++) parts.push(svg('rect', { x: x0 + 6 + ((i * 37) % 80), y: 62 + ((i * 53) % 100), width: 8, height: 3, fill: COL.wood }));
    parts.push(
      svg('rect', { x: x0, y: 46, width: bw, height: 122, fill: 'none', stroke: COL.ink }),
      small(x0 + bw + 4, 56, shown ? `top 2 cm: ${Math.round(now.top * 100)}%` : 'top 2 cm', { bold: true }),
      small(x0 + bw + 4, 110, shown ? `root zone: ${Math.round(now.root * 100)}%` : 'root zone', { bold: true }),
    );
    // Nitrogen for plants over three years, in both layers.
    const ax = axes({ x: 246, y: 24, w: 140, h: 120, xmin: 0, xmax: 36, ymin: 0, ymax: 1.3, xticks: [0, 12, 24, 36], yticks: [0, 1], yfmt: (v) => (v ? 'bare' : '0'), xlabel: 'months', ink: COL.ink, grid: COL.grid });
    parts.push(
      ...ax.parts,
      ...(shown ? [
        ax.path(rows.map((r) => [r.month, r.top] as [number, number]), COL.cap, 2),
        ax.path(rows.map((r) => [r.month, r.root] as [number, number]), COL.nitrogen, 2, { 'stroke-dasharray': '5 3' }),
      ] : []),
      line(ax.X(month), 24, ax.X(month), 144, COL.ink, 1, { opacity: 0.4 }),
      ...legend(246, 186, [{ text: 'top 2 cm', color: COL.cap }, { text: 'root zone', color: COL.nitrogen, dash: true }]),
      small(14, 206, `Mulch C:N now ${Math.round(now.carbon / now.nitrogen)} to 1; gives back below about ${Math.round(THRESHOLD)}.`, { bold: true }),
      ...wrapped(14, 224, 'Nitrogen left for plants, as a share of a bare bed. A model with typical rates.', 64, { soft: true }),
    );
    redraw(g, ...parts);
    if (!shown) return;
    seen.add(onTop ? 'top' : 'in');
    const back = payback(mulch, onTop);
    const name = MULCHES[mulch].name.toLowerCase();
    f.readout.textContent = now.draw <= 0 && month > 0
      ? `The ${name} now hold more nitrogen than their fungi need, so they give some back to the soil.`
      : onTop
        ? `On top, the ${name} take nitrogen from the top 2 cm of soil; the root zone below barely notices. They give it back ${back ? `after about ${back < 24 ? `${back} months` : `${Math.round(back / 12)} years`}` : 'only after many years'}.`
        : `Dug in, the ${name} take nitrogen from the whole root zone, where every plant feels it. ${back && back <= 36 ? `They give it back after about ${back} months.` : 'They are still borrowing at three years.'}`;
    if (seen.size === 2 && month >= 12) t.done();
  };
  const mp = pick(MULCHES.map((m) => m.name), mulch, (i) => { mulch = i; paint(); });
  const pp = pick(['On top', 'Dug in'], 0, (i) => { onTop = i === 0; paint(); });
  const ms = slider('Month', 0, 36, 1, month, (v) => `${v}`, (v) => { month = v; paint(); }, 'wood');
  const play = player(ms, ctx, { seconds: 8 });
  f.controls.append(mp.node, pp.node, play.node, ms.node);
  const open = guessFirst(t, f, {
    ask: 'Fresh wood chips are spread 5 cm deep on a bed. Where do plants run short of nitrogen?',
    options: ['In the top centimetre or two of soil', 'All through the root zone', 'Nowhere: the chips add nitrogen'],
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

export const interfaceStill = () => {
  const s = still(W, 200);
  const parts: SVGElement[] = [
    svg('rect', { x: 0, y: 20, width: W, height: 70, fill: COL.wood, opacity: 0.25 }),
    svg('rect', { x: 0, y: 90, width: W, height: 110, fill: COL.soil, opacity: 0.35 }),
    line(0, 90, W, 90, COL.ink, 1.2),
    small(8, 36, 'straw or wood chips on the surface', { bold: true }),
    small(8, 108, 'soil', { bold: true }),
  ];
  // Chips.
  for (let i = 0; i < 12; i++) parts.push(svg('rect', { x: 20 + i * 32, y: 48 + (i % 3) * 10, width: 22, height: 8, rx: 2, fill: COL.wood, transform: `rotate(${(i % 4) * 9 - 12} ${31 + i * 32} ${52 + (i % 3) * 10})` }));
  // Hyphae spanning the interface.
  const hy = (x: number) => svg('path', { d: `M${x},60 C${x + 10},80 ${x - 12},110 ${x + 6},150`, fill: 'none', stroke: COL.hypha, 'stroke-width': 2.2 });
  for (const x of [70, 150, 230, 310]) parts.push(hy(x));
  // Arrows: nitrogen up, carbon down.
  const arrow = (x: number, y1: number, y2: number, col: string) => [
    line(x, y1, x, y2, col, 2.4),
    svg('path', { d: `M${x - 5},${y2 + (y2 < y1 ? 6 : -6)} L${x},${y2} L${x + 5},${y2 + (y2 < y1 ? 6 : -6)}`, fill: 'none', stroke: col, 'stroke-width': 2.4 }),
  ];
  parts.push(...arrow(110, 150, 70, COL.nitrogen), small(118, 140, 'nitrogen up', { fill: COL.nitrogen, bold: true }));
  parts.push(...arrow(270, 70, 150, COL.carbon), small(278, 140, 'carbon down', { fill: COL.carbon, bold: true }));
  parts.push(...wrapped(8, 192, 'Fungal threads reach from the residue into the soil.', 60, { soft: true }));
  s.svg.append(...parts);
  return { node: s.node };
};
