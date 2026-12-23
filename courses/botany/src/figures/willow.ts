// Lesson 1, The willow in the tub: van Helmont's five years, a dry log taken
// apart by where each part came from, and a plant in a sealed bell jar.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, guessFirst, player, slider, toggles } from './kit';
import { INK, inked, LOOK } from './look';
import { leaf, lines, plot, shape, stem } from './plate';
import { bell, boxy, tree } from './tree';

const W = 400;

/** Van Helmont's numbers, in pounds: the willow and the dried soil, at the start and after five years. */
export const HELMONT = { willow: [5, 169.2], soil: [200, 199.875] } as const;

/** What a fresh willow is: about half water held in it; the dry half is carbon, oxygen and hydrogen, with a pinch of minerals. */
export const FRESH = [
  { what: 'water held in the wood and leaves', share: 0.5, from: 'water', color: COL.water },
  { what: 'carbon and oxygen, from carbon dioxide', share: 0.465, from: 'air', color: COL.co2 },
  { what: 'hydrogen, from water', share: 0.03, from: 'water', color: COL.water },
  { what: 'minerals', share: 0.005, from: 'soil', color: COL.soil },
] as const;

const lb = (v: number) => `${v.toFixed(v < 10 ? 1 : 0)} lb`;

/** What the reader should work out: the tree gains 164 pounds and the soil loses two ounces, so the solid part must have come from the air. */
export const tubFigure = figure(['split'], (ctx, t) => {
  const f = LOOK.frame(W, 300, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let year = 0;
  let dried = false;
  const bx = 188;
  // One unit a pound.
  const rail = (y: number) => [0, 50, 100, 150, 200].map((v) => svg('line', { x1: bx + v, x2: bx + v, y1: y - 3, y2: y + 19, stroke: INK, 'stroke-width': 0.8, opacity: 0.2 }));
  const block = (x: number, y: number, w: number, color: string, alpha = 0.72) => svg('rect', { x: x.toFixed(1), y, width: w.toFixed(1), height: 16, fill: color, 'fill-opacity': alpha });
  const paint = () => {
    const k = year / 5;
    const willow = HELMONT.willow[0] + (HELMONT.willow[1] - HELMONT.willow[0]) * k ** 1.6;
    const soil = HELMONT.soil[0] - (HELMONT.soil[0] - HELMONT.soil[1]) * k;
    const size = Math.sqrt(willow / HELMONT.willow[1]);
    const apart = dried && year === 5;
    let x = bx;
    redraw(g,
      words(12, 25, `Year ${year}`, { as: 'title', color: INK, edge: 'none' }),
      ...(year ? [svg('path', { d: [22, 48, 128, 152, 36, 140].map((rx, i) => `M${rx},${[44, 60, 42, 64, 92, 98][i]} l-3,11`).join(' '), stroke: COL.water, 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: 0.75 })] : []),
      ...tree(88, 212, { h: 40 + 106 * size, spread: 18 + 48 * size, trunk: 3.5 + 7.5 * size, branches: Math.round(4 + 10 * size), leaves: Math.round(4 + 6 * size), leaf: [11 + 8 * size, 4 + 1.4 * size], droop: 0.5, bare: 0.34, seed: 5 }),
      ...shape(boxy([22, 206], [154, 206], [142, 272], [34, 272]), COL.wood, 0.55, 1.6),
      ...[62, 88, 114].map((sx) => svg('line', { x1: sx, y1: 216, x2: 88 + (sx - 88) * 0.82, y2: 270, stroke: INK, 'stroke-width': 0.7, opacity: 0.5 })),
      ...shape(boxy([18, 201], [158, 201], [157, 212], [19, 212]), COL.soil, 0.8, 1.4),
      soft(88, 290, 'only rainwater added', { anchor: 'middle', color: deep(COL.water) }),
      // Both weights, on one scale.
      ink(bx, 30, 'Willow'), ink(388, 30, lb(willow), { anchor: 'end' }), ...rail(38),
      ...(apart ? FRESH.map((p) => { const w = Math.max(1.5, willow * p.share); x += w; return block(x - w, 38, w, p.color, p.from === 'water' && p.share < 0.1 ? 0.45 : 0.85); }) : [block(bx, 38, willow, COL.leaf)]),
      svg('line', { x1: bx, x2: bx, y1: 34, y2: 58, stroke: INK, 'stroke-width': 1.3 }),
      ink(bx, 82, 'Soil, dried'), ink(388, 82, lb(soil), { anchor: 'end' }), ...rail(90), block(bx, 90, soil, COL.soil), svg('line', { x1: bx, x2: bx, y1: 86, y2: 110, stroke: INK, 'stroke-width': 1.3 }),
      ...[0, 100, 200].map((v) => soft(bx + v, 124, v === 200 ? '200 lb' : `${v}`, { anchor: v === 200 ? 'end' : v ? 'middle' : 'start' })),
      ...(apart ? [soft(bx, 143, `the soil has lost ${Math.round((HELMONT.soil[0] - soil) * 160) / 10} oz`)] : year ? [
        words(bx, 186, `${lb(willow - 5)} more tree`, { as: 'title', color: deep(COL.leaf), edge: 'none' }), words(bx, 210, `${Math.round((HELMONT.soil[0] - soil) * 160) / 10} oz less soil`, { as: 'title', color: deep(COL.soil), edge: 'none' }), soft(bx, 230, 'since the start'),
      ] : []),
      ...(apart ? FRESH.flatMap((p, i) => {
        const y = 170 + i * 32;
        const [what, from] = p.what.includes(', ') ? p.what.split(', ') : [p.what, ''];
        return [svg('rect', { x: bx, y: y - 10, width: 11, height: 11, fill: p.color, 'fill-opacity': p.from === 'water' && p.share < 0.1 ? 0.45 : 0.85, stroke: INK, 'stroke-width': 0.8 }), ink(bx + 17, y, `${Math.round(p.share * 1000) / 10}% ${['water', 'carbon and oxygen', what, what][i]}`), soft(bx + 17, y + 14, ['held in the wood and leaves', 'from carbon dioxide in the air', from, 'from the soil'][i])];
      }) : []),
    );
    if (!open()) return;
    f.readout.textContent = year < 5
      ? `Year ${year}: the willow weighs ${lb(willow)}; the soil has hardly changed. Only rainwater has been added.`
      : dried
        ? 'Half of the fresh willow is water held in it. Nearly all the rest, the dry wood and leaves, is carbon and oxygen taken from carbon dioxide in the air. The soil gave about two ounces.'
        : `Five years: the willow weighs ${lb(willow)}, a gain of ${lb(willow - 5)}. The soil lost about two ounces. Now take the willow apart.`;
    if (year === 5 && dried) t.done();
  };
  const years = slider('Year', 0, 5, 1, 0, (v) => `${v}`, (v) => { year = v; paint(); }, 'leaf');
  const play = player(years, ctx, { seconds: 6 });
  const sw = toggles(['Take the willow apart'], [false], (on) => { dried = on[0]; if (dried) years.set(5); else paint(); });
  f.controls.append(play.node, years.node, sw.node);
  const open = guessFirst(t, f, {
    ask: 'Dry the five-year willow in an oven, so only solid wood and leaf are left. Where did most of that dry matter come from?',
    options: ['The soil', 'The rainwater', 'The air', 'Sunlight'],
    answer: 2,
    reveal: 'done',
    sliders: [years],
    buttons: sw.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- A dry log ---------------------------------------------------------------------------------

/** What the reader should work out: 93 parts in 100 of dry wood came out of the air as carbon dioxide. */
export const logStill = () => {
  const s = LOOK.still(W, 236);
  const { ink, soft, deep } = LOOK;
  const parts = [
    { name: 'Carbon', share: 0.5, color: COL.ink, alpha: 0.72 },
    { name: 'Oxygen', share: 0.43, color: COL.co2, alpha: 0.42 },
    { name: 'Hydrogen', share: 0.06, color: COL.water, alpha: 0.75 },
    { name: 'Minerals', share: 0.01, color: COL.soil, alpha: 1 },
  ];
  const [x0, w, top, h] = [20, 340, 88, 62];
  let x = x0;
  const bands = parts.map((p) => {
    const at = x;
    x += w * p.share;
    return svg('rect', { x: at, y: top, width: w * p.share, height: h, fill: p.color, 'fill-opacity': p.alpha });
  });
  const end = x0 + w;
  const bracket = (a: number, b: number, color: string) => svg('path', { d: `M${a},80 V74 H${b} V80`, fill: 'none', stroke: color, 'stroke-width': 1.8 });
  s.svg.append(
    ink(x0, 24, 'One kilogram of dry wood, by the atoms in it'),
    bracket(x0, x0 + w * 0.93 - 1, deep(COL.co2)), ink(x0, 64, '93% from carbon dioxide in the air', { color: deep(COL.co2) }),
    bracket(x0 + w * 0.93 + 1, end - w * 0.01, deep(COL.water)), ink(end + 16, 64, '6% from water', { anchor: 'end', color: deep(COL.water) }),
    ...bands,
    // The log's bark and its cut end.
    ...[0.18, 0.4, 0.62, 0.84].map((k, i) => inked(Array.from({ length: 9 }, (_, j): P => [x0 + 12 + j * 36 + (i % 2) * 9, top + h * k + Math.sin(j * 1.9 + i) * 1.6]), INK, 0.8)),
    inked([[x0, top], [x0 + w / 2, top - 1], [end, top]], INK, 2), inked([[x0, top + h], [x0 + w / 2, top + h + 1], [end, top + h]], INK, 2),
    svg('path', { d: `M${x0},${top} q-9,${h / 2} 0,${h}`, fill: 'none', stroke: INK, 'stroke-width': 1.7 }),
    ...[1, 0.72, 0.46, 0.2].map((k, i) => svg('ellipse', { cx: end, cy: top + h / 2, rx: 13 * k, ry: (h / 2) * k, fill: i ? 'none' : '#ecd3a4', stroke: i ? COL.wood : INK, 'stroke-width': i ? 1 : 1.7 })),
    words(x0 + w * 0.25, top + 37, 'Carbon 50%', { anchor: 'middle', edge: INK }),
    words(x0 + w * 0.715, top + 37, 'Oxygen 43%', { anchor: 'middle', color: INK, edge: '#cdd3c4' }),
    svg('path', { d: `M${x0 + w * 0.96},${top + h + 3} v10 M${end - 1.6},${top + h + 3} v26`, stroke: INK, 'stroke-width': 1.2 }),
    ink(x0 + w * 0.96 - 4, top + h + 17, 'Hydrogen 6%', { anchor: 'end', color: deep(COL.water) }),
    ink(end - 6, top + h + 34, 'Minerals about 1%, from the soil', { anchor: 'end', color: deep(COL.soil) }),
    ...lines(x0, 206, ['Burn it, and the first three go back to the air as carbon', 'dioxide and water vapor. The minerals stay behind as ash.'], soft),
  );
  return { node: s.node };
};

// ---- A plant in a sealed jar ---------------------------------------------------------------------

/** Carbon dioxide in the jar (parts per million) and the plant's growth (grams), day by day, sealed or open. */
export function jar(sealed: boolean, days: number, openAfter = Infinity): { co2: number; grown: number }[] {
  let co2 = 420;
  let grown = 0;
  const out = [{ co2, grown }];
  for (let d = 1; d <= days; d++) {
    const shut = sealed && d <= openAfter;
    // Uptake slows as the gas thins, and stops near 50 ppm, where the leaf's own breathing gives back as much as it takes.
    const gain = Math.max(0, 0.6 * (co2 - 50) / 370);
    grown += gain;
    co2 = shut ? Math.max(50, co2 - gain * 210) : 420;
    out.push({ co2, grown });
  }
  return out;
}

/** What the reader should work out: with light, water and soil to spare, a sealed plant still stops, when the carbon dioxide runs out. */
export const bellJarFigure = figure(['stall'], (ctx, t) => {
  const f = LOOK.frame(W, 296, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let sealed = false;
  let day = 0;
  const DAYS = 20;
  /** How many days of each run the reader has seen. */
  const seen = { sealed: 0, open: 0 };
  const across = { from: 0, to: DAYS, marks: [0, 10, 20] };
  const gas = axes(LOOK, { x: 214, y: 44, w: 170, h: 92, across: { ...across, marks: [] }, up: { from: 0, to: 450, marks: [0, 200, 400] } });
  const made = axes(LOOK, { x: 214, y: 178, w: 170, h: 70, across: { ...across, name: 'days' }, up: { from: 0, to: 12, marks: [0, 6, 12] } });
  const paint = () => {
    const run = jar(sealed, DAYS);
    const now = run[day];
    const [me, other] = sealed ? (['sealed', 'open'] as const) : (['open', 'sealed'] as const);
    seen[me] = Math.max(seen[me], day);
    const past = jar(!sealed, DAYS).slice(0, seen[other] + 1);
    const tall = 32 + now.grown * 7;
    const pairs = 1 + Math.floor(now.grown / 2.2);
    const lift = sealed ? 0 : 30;
    redraw(g,
      ink(12, 20, sealed ? 'Sealed' : 'Open to the room'),
      ...shape(boxy([10, 252], [166, 250], [166, 264], [10, 265]), COL.wood, 0.7, 1.5),
      ...shape(boxy([66, 222], [110, 222], [105, 251], [71, 251]), COL.autumn, 0.45, 1.3), ...shape(boxy([64, 217], [112, 217], [111, 225], [65, 225]), COL.soil, 0.85, 1.2),
      ...stem([[88, 219], [87, 219 - tall / 2], [88, 219 - tall]], 4, 2.6, COL.leaf, 0.75),
      ...Array.from({ length: pairs }, (_, i) => 219 - tall * ((i + 0.7) / (pairs - 0.1 + 0.3))).flatMap((y, i) => [-28, -152].flatMap((deg) => leaf(88, y, 25 - i * 1.4, 12 - i * 0.6, deg, { alpha: 0.7, veins: 2 }))),
      ...leaf(88, 221 - tall, 14, 7, -90, { alpha: 0.7 }),
      ...bell(88, 250 - lift, 128, 170),
      ...(sealed ? [] : [svg('path', { d: 'M12,240 h26 m-6,-4 l6,4 l-6,4 M164,240 h-26 m6,-4 l-6,4 l6,4', stroke: deep(COL.co2), 'stroke-width': 1.8, fill: 'none' })]),
      soft(88, 284, sealed ? 'no new air gets in' : 'room air flows in under it', { anchor: 'middle' }),
      ink(186, 22, 'CO₂ round the plant, ppm', { color: deep(COL.co2) }), ink(386, 38, `${Math.round(now.co2)}`, { anchor: 'end' }),
      ink(186, 166, 'the plant’s gain, grams', { color: deep(COL.leaf) }), ink(386, 166, now.grown.toFixed(1), { anchor: 'end' }),
      ...gas.ground, ...made.ground,
      gas.curve([[0, 50], [DAYS, 50]], deep(COL.heat), 1.5, '5 4'), ...['takes in =', 'gives out'].map((w, i) => soft(gas.X(DAYS) - 3, gas.Y(50) - 21 + i * 15, w, { anchor: 'end', color: deep(COL.heat) })),
      ...(past.length > 1 ? [gas.curve(past.map((r, i) => [i, r.co2] as const), INK, 1.4, '2 4'), made.curve(past.map((r, i) => [i, r.grown] as const), INK, 1.4, '2 4'), soft(made.X((past.length - 1) * (sealed ? 0.55 : 1)) - 5, made.Y(past[Math.floor((past.length - 1) * (sealed ? 0.55 : 1))].grown) - 7, other, { anchor: 'end' })] : []),
      ...(day ? [...plot(gas, run.slice(0, day + 1).map((r, i) => [i, r.co2] as const), COL.co2), ...plot(made, run.slice(0, day + 1).map((r, i) => [i, r.grown] as const), COL.leaf)] : []),
      gas.dot(day, now.co2, COL.co2, 5), made.dot(day, now.grown, COL.leaf, 5),
    );
    const stalled = sealed && now.co2 < 70;
    f.readout.textContent = day === 0
      ? `A seedling ${sealed ? 'under a sealed glass jar' : 'in the open'}. Press Play.`
      : stalled
        ? `Day ${day}: the plant has used up nearly all the carbon dioxide it can reach. Growth has stopped, though it has light, water and soil.`
        : `Day ${day}: carbon dioxide at ${Math.round(now.co2)} parts per million; the plant has put on ${now.grown.toFixed(1)} g.`;
    if (stalled) t.done();
  };
  const days = slider('Day', 0, DAYS, 1, 0, (v) => `${v}`, (v) => { day = v; paint(); }, 'leaf');
  const play = player(days, ctx, { seconds: 6 });
  const sw = toggles(['Seal the jar'], [false], (on) => { sealed = on[0]; days.set(0); });
  f.controls.append(sw.node, play.node, days.node);
  paint();
  return f.node;
});
