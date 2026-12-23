// Lesson 5's stills: the two pushes on the water in a stirred cup, a bend seen
// from above and cut across, and a river jumping its channel in three steps.

import { svg } from 'didactics/dom';
import { arrow, curve } from 'didactics/draw';
import { COL } from './kit';
import { hachures, INK, LOOK, type Pt } from './look';
import { box, patch, rule, run, soil } from './pieces';

const W = 400;

// ---- The two pushes in a stirred cup --------------------------------------------------------------

export const pushesStill = () => {
  const s = LOOK.still(W, 268);
  const { ink, soft, deep } = LOOK;
  const [x0, x1, bottom] = [22, 246, 232];
  const surf = (x: number) => 54 + 30 * (1 - ((x - 134) / 112) ** 2);
  const top: Pt[] = Array.from({ length: 41 }, (_, i) => [x0 + ((x1 - x0) * i) / 40, surf(x0 + ((x1 - x0) * i) / 40)]);
  const fl = deep(COL.flow);
  // Near the top and at the bottom: the same push in, and the swirl's push out, strong and then weak.
  const row = (y: number, out: number, lines: string[]) => [
    arrow(150, y - 9, 86, y - 9, INK.ink, 3), arrow(150, y + 9, 150 + out, y + 9, fl, 3),
    svg('circle', { cx: 150, cy: y - 9, r: 3, fill: INK.ink }), svg('circle', { cx: 150, cy: y + 9, r: 3, fill: fl }),
    ...lines.map((t, i) => (i ? soft : ink)(264, y - 12 + i * 15 + (i ? 2 : 0), t, i ? {} : { as: 'title' })),
  ];
  s.svg.append(
    patch([...top, [x1, bottom], [x0, bottom]], COL.water, 0.2),
    ...[104, 154, 204].map((y) => box(x0, y, x1 - x0, bottom - y, COL.water, { opacity: 0.1 })),
    run([[x0 - 4, 34], [x0 - 4, bottom + 4], [x1 + 4, bottom + 4], [x1 + 4, 34]], INK.ink, 4),
    run([[x0 - 4, 34], [x0 - 4, bottom + 4], [x1 + 4, bottom + 4], [x1 + 4, 34]], '#ffffff', 1.4),
    run(top, COL.water),
    rule(134, 40, 134, bottom, INK.ink, 1, { 'stroke-dasharray': '2 4', opacity: 0.6 }), soft(134, 34, 'middle of the cup', { anchor: 'middle' }),
    ...row(122, 88, ['Near the top', 'the outward push', 'wins, so water', 'moves out']),
    ...row(204, 20, ['At the bottom', 'the cup slows the', 'swirl, the inward push', 'wins: water moves in']),
    soft(264, 44, 'the surface stands', {}), soft(264, 59, 'higher at the rim', {}), rule(260, 48, 249, 54, INK.ink, 1),
    ink(30, 102, 'pressed inward'), ink(238, 152, 'the swirl, outward', { anchor: 'end', color: fl }),
    soft(30, 184, 'the same push'),
    ink(22, 257, 'The push inward is the same at both depths.', { as: 'note' }),
  );
  return { node: s.node };
};

// ---- A bend, from above and cut across ------------------------------------------------------------

export const sectionStill = () => {
  const s = LOOK.still(W, 376);
  const { ink, soft, deep } = LOOK;
  const fl = deep(COL.flow);
  const se = deep(COL.sediment);
  // From above: the river comes up from the left, rounds the bend and leaves to the right.
  const mid = [...curve([60, 160], [66, 62], [170, 62], 30), ...curve([170, 62], [260, 62], [400, 122], 30)] as Pt[];
  const off = (d: number): Pt[] => mid.map(([x, y], i) => { const [a, b] = [mid[Math.max(0, i - 1)], mid[Math.min(mid.length - 1, i + 1)]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x + ((b[1] - a[1]) / l) * d, y - ((b[0] - a[0]) / l) * d]; });
  const band = (d: number, w: number, color: string, o = {}) => run(off(d), color, w, { 'stroke-linecap': 'butt', ...o });
  s.svg.append(
    // The bar on the inside, the channel, and its deepest water against the outside bank.
    band(-34, 26, '#e3cfa6'), band(0, 44, '#b5d3e4'), band(8, 27, '#8dbbd9'), band(14, 14, '#5b9ac5'),
    band(22.5, 2, INK.ink), band(-22, 1.2, INK.ink, { opacity: 0.6 }),
    ...[[9, 24], [2, 9]].map(([d, k]) => { const p = off(d).slice(4, 24 + k); const [a, b] = [p[p.length - 2], p[p.length - 1]]; return svg('g', {}, run(p, fl, 2.4), arrow(a[0], a[1], b[0] + (b[0] - a[0]) * 1.5, b[1] + (b[1] - a[1]) * 1.5, fl, 2.4)); }),
    rule(76, 46, 130, 118, INK.ink, 1.6, { 'stroke-dasharray': '4 3' }), ink(66, 45, 'A', { anchor: 'end', as: 'title' }), ink(134, 131, 'B', { as: 'title' }),
    ink(12, 22, 'From above', { as: 'title' }),
    ink(196, 34, 'outside bank, cut away'),
    ink(150, 134, 'point bar, built up', { color: se }),
    ink(388, 58, 'downstream', { anchor: 'end', color: fl }),
  );
  // Cut across from A to B, looking downstream.
  const [x0, x1, top] = [64, 384, 236];
  const bed = (x: number) => top + 4 + 104 * Math.max(0, 1 - (x - x0) / (x1 - x0)) ** 1.55;
  const sur = (x: number) => top - 5 + (8 * (x - x0)) / (x1 - x0);
  const floor: Pt[] = Array.from({ length: 41 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / 40; return [x, Math.max(sur(x), bed(x))]; });
  const id = 'bend-water';
  s.svg.append(
    rule(0, 172, W, 172, INK.ink, 0.8, { opacity: 0.3 }),
    ink(12, 194, 'Cut from A to B, looking downstream', { as: 'title' }),
    svg('clipPath', { id }, svg('path', { d: `M${x0},${sur(x0)}L${floor.map((p) => p.join(',')).join('L')}L${x1},${sur(x1)}Z` })),
    svg('g', { 'clip-path': `url(#${id})` }, box(0, 200, W, 160, COL.water, { opacity: 0.3 }), ...[262, 292, 320].map((y) => box(0, y, W, 100, COL.water, { opacity: 0.17 }))),
    patch([...floor, [W, top - 8], [W, 376], [x0, 376]], '#e3cfa6'),
    ...soil((x) => (x < x0 - 4 ? 212 : 212 + (x - x0 + 4) * 34), 0, x0, 376, { hatch: false }),
    hachures(() => 212, 4, x0 - 8, { every: 7 }),
    run(floor, INK.ink, 1.2), rule(x0, sur(x0), x1, sur(x1), COL.water, 2.4),
    // The loop: out along the surface, down the cut bank, back along the bed, up over the bar.
    arrow(306, 247, 92, 243, fl, 2.8), arrow(76, 252, 76, 322, fl, 2.8),
    arrow(94, 320, 196, 276, fl, 2.8), arrow(208, 270, 286, 252, fl, 2.8),
    ink(4, 232, 'cut bank'), soft(98, 262, 'fast water', { edge: '#b9d3df' }),
    ink(112, 346, 'deep pool'), rule(108, 341, 84, 330, INK.ink, 1),
    ink(262, 296, 'point bar', { color: se }), soft(262, 311, 'sand and gravel ride', {}), soft(262, 326, 'the bed flow inward', {}),
    soft(388, 218, 'surface higher at the outside', { anchor: 'end' }),
  );
  return { node: s.node };
};

// ---- An avulsion ------------------------------------------------------------------------------------

export const avulsionStill = () => {
  const s = LOOK.still(W, 342);
  const { ink, soft, deep } = LOOK;
  const wa = deep(COL.water);
  const RC = 122;
  const NEW = 306;
  const strip = (y0: number, title: string, stage: number): SVGElement[] => {
    const ridge = (x: number) => y0 + 66 + (x / W) * 12 - 24 * Math.exp(-(((x - RC) / 46) ** 2));
    const cut = (x: number, c: number, deepest: number) => Math.max(0, deepest * (1 - ((x - c) / 17) ** 2));
    const ground = (x: number) => ridge(x) + cut(x, RC, stage === 2 ? 9 : 15) + (stage === 2 ? cut(x, NEW, 15) : 0);
    const water = (c: number, d: number, color: string) => { const xs = Array.from({ length: 21 }, (_, i) => c - 17 + i * 1.7); const y = ridge(c) + d; return patch([...xs.filter((x) => ground(x) > y).map((x) => [x, ground(x)] as Pt)], color); };
    const bed = ridge(RC) + 15;
    return [
      ...soil(ground, 0, W, y0 + 104, { every: 8 }),
      // What the river has laid down: gravel under it, sand on its banks.
      patch([...Array.from({ length: 23 }, (_, i) => [RC - 66 + i * 6, ground(RC - 66 + i * 6)] as Pt), [RC + 66, y0 + 71], [RC - 66, y0 + 69]], '#d9b67c', 0.75),
      run(Array.from({ length: 101 }, (_, i) => [i * 4, ground(i * 4)] as Pt), INK.ink, 1.3),
      ink(10, y0 + 19, title, { as: 'title' }),
      ...(stage === 0 ? [
        water(RC, 2, COL.water),
        rule(RC + 18, bed, 372, bed, INK.ink, 1.2, { 'stroke-dasharray': '5 3' }),
        arrow(352, bed, 352, ridge(352) - 1, deep(COL.flow), 2.2),
        ink(388, bed - 7, 'the riverbed is higher than the land', { anchor: 'end' }),
        soft(RC, y0 + 88, 'gravel and sand', { anchor: 'middle' }),
      ] : []),
      ...(stage === 1 ? [
        water(RC, -1, COL.water),
        ...[[-13, 8, 13, -8], [-14, -6, 12, 9], [-4, -11, 9, 11], [-15, 1, 15, 2]].map(([a, b, c, d]) => rule(RC + a, ridge(RC) + b, RC + c, ridge(RC) + d, '#5e4130', 3.6, { 'stroke-linecap': 'round' })),
        run(Array.from({ length: 46 }, (_, i) => [RC + 18 + i * 5.6, ridge(RC + 18 + i * 5.6) - 2.5] as Pt).filter(([x]) => x < 370), COL.water, 5),
        arrow(RC + 58, ridge(RC + 58) - 13, 306, ridge(306) - 12, deep(COL.flow), 2.8),
        ink(RC - 24, y0 + 38, 'logs jam', { anchor: 'end' }), ink(388, y0 + 46, 'water spills to the low ground', { anchor: 'end', color: wa }),
      ] : []),
      ...(stage === 2 ? [
        water(NEW, 2, COL.water),
        ink(NEW, y0 + 52, 'new channel', { anchor: 'middle', color: wa }), soft(RC, y0 + 35, 'old channel, left dry', { anchor: 'middle' }),
      ] : []),
    ];
  };
  s.svg.append(...strip(0, '1. The river builds up its bed', 0), ...strip(114, '2. A flood and a jam', 1), ...strip(228, '3. Avulsion', 2));
  return { node: s.node };
};
