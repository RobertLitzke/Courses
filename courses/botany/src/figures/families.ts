// Lessons K3 and K4: ten families' signatures, drawn simply (still); and the
// deadly look-alikes side by side (still).

import { svg } from 'didactics/dom';
import { COL } from './kit';
import { GLYPHS } from './family-art';
import { cell, INK, LOOK } from './look';
import { blade, broken, lines, petals, shape, stem } from './plate';
import { many } from './tree';

const W = 400;

export const FAMILIES: { id: keyof typeof GLYPHS; name: string; sign: string }[] = [
  { id: 'rose', name: 'Rose', sign: '5 petals, many stamens; toothed leaves with small flaps at the base' },
  { id: 'pea', name: 'Pea', sign: 'banner, wings and keel; seeds in a pod; often compound leaves' },
  { id: 'mint', name: 'Mint', sign: 'square stems, opposite leaves, two-lipped flowers, a smell when crushed' },
  { id: 'aster', name: 'Aster', sign: 'a head of many tiny flowers that looks like one flower' },
  { id: 'carrot', name: 'Carrot', sign: 'tiny flowers in an umbrella; hollow stems; finely cut leaves' },
  { id: 'mustard', name: 'Mustard', sign: '4 petals in a cross, 6 stamens (4 long, 2 short); thin pods' },
  { id: 'buttercup', name: 'Buttercup', sign: 'many stamens and many separate carpels in a knob at the center' },
  { id: 'heath', name: 'Heath', sign: 'hanging urn- or bell-shaped flowers; woody, often evergreen' },
  { id: 'grass', name: 'Grass', sign: 'hollow, round, jointed stems; tiny green flowers in spikelets' },
  { id: 'lily', name: 'Lily-like', sign: 'parts in threes; parallel veins; many grow from bulbs' },
];

/** What the reader should work out: each family gives itself away by one or two parts, so look at those first. */
export const familiesStill = () => {
  const s = LOOK.still(W, 474);
  FAMILIES.forEach((fam, i) => {
    const [x, y] = [6 + (i % 2) * 197, 6 + Math.floor(i / 2) * 93];
    s.svg.append(
      svg('rect', { x, y, width: 191, height: 87, rx: 7, fill: '#ffffff', opacity: 0.32 }),
      ...GLYPHS[fam.id](x + 34, y + 44),
      LOOK.ink(x + 72, y + 17, fam.name), ...lines(x + 72, y + 32, broken(fam.sign, 18), LOOK.soft, {}, 13.4),
    );
  });
  return { node: s.node };
};

// ---- The deadly look-alikes (still) ------------------------------------------------------------------

/** A camas: a tuft of narrow leaves from a bulb, and a stalk of six-pointed flowers. */
function camas(x: number, ground: number, flowers: SVGElement[]): SVGElement[] {
  return [
    ...many([[-62, 74], [-76, 92], [-104, 92], [-118, 74]].map(([deg, len]) => blade(x, ground + 2, len, 7, deg, 0.4)), COL.leaf, 0.6, 1.1),
    ...stem([[x, ground], [x + 1, ground - 60], [x, ground - 126]], 3.4, 2, COL.leaf, 0.75, 1.1),
    ...flowers,
    ...shape(cell(x, ground + 19, 22, 28, 4, 0.05, 0.03), '#e8d3a0', 0.9, 1.4), svg('path', { d: `M${x - 5},${ground + 32} l-4,10 M${x},${ground + 33} v11 M${x + 5},${ground + 32} l4,10`, stroke: INK, 'stroke-width': 1 }),
  ];
}

/** A head of tiny white flowers on rays from one point, and its stem. */
function umbel(x: number, y: number, ground: number, wide: number): SVGElement[] {
  const n = 9;
  const out: SVGElement[] = [...stem([[x, ground], [x, (y + ground) / 2], [x, y]], 9, 5, COL.leaf, 0.6, 1.3)];
  for (let k = 0; k < n; k++) {
    const a = Math.PI + 0.3 + (k / (n - 1)) * (Math.PI - 0.6);
    const [ex, ey] = [x + Math.cos(a) * wide, y + Math.sin(a) * wide * 0.72];
    out.push(svg('path', { d: `M${x},${y} L${ex.toFixed(1)},${ey.toFixed(1)}`, stroke: INK, 'stroke-width': 1.1 }), ...many([-6, 0, 6].map((d) => cell(ex + d, ey - 3 + Math.abs(d) * 0.3, 8, 7, k + d, 0, 0.1)), '#fbfaf0', 1, 1));
  }
  return out;
}

/** What the reader should work out: which sign parts each safe-looking plant from its deadly likeness, and that out of flower there may be none. */
export const alikeStill = () => {
  const s = LOOK.still(W, 556);
  const { ink, soft, deep } = LOOK;
  const bad = { color: deep(COL.bad) };
  const at = (x: number, y: number, name: string, says: string, chars: number, poison: boolean) => [ink(x, y, name, poison ? bad : {}), ...(poison ? [soft(x, y + 15, 'deadly', bad)] : []), ...lines(x, y + (poison ? 30 : 15), broken(says, chars), soft)];
  const [g1, g2] = [172, 418];
  s.svg.append(
    ink(12, 22, 'Camas and death camas'), svg('line', { x1: 12, x2: 388, y1: 242, y2: 242, stroke: INK, 'stroke-width': 0.8, opacity: 0.35 }),
    svg('rect', { x: 8, y: g1, width: 384, height: 46, fill: COL.soil, opacity: 0.22 }), svg('line', { x1: 8, x2: 392, y1: g1, y2: g1, stroke: INK, 'stroke-width': 1.3 }),
    ...camas(52, g1, [[-9, 54], [10, 72], [-8, 92], [8, 111], [0, 130]].flatMap(([dx, up], i) => petals(52 + dx, g1 - up, 6, 13 - i, 5, '#5b6fc4', { turn: i * 20, alpha: 0.7, w: 1 }).concat(svg('circle', { cx: 52 + dx, cy: g1 - up, r: 2.2, fill: '#f0c330', stroke: INK, 'stroke-width': 0.6 })))),
    ...at(98, 62, 'Common camas', 'blue to violet stars, 2 to 4 cm across', 15, false),
    ...camas(246, g1, Array.from({ length: 22 }, (_, i) => petals(246 + ((i * 7) % 5 - 2) * 4.6, g1 - 74 - i * 2.9, 6, 6, 3.2, '#f7eec2', { turn: i * 25, alpha: 0.95, w: 0.8 })).flat()),
    ...at(292, 62, 'Death camas', 'many small cream flowers in a dense spike', 13, true),
    soft(200, 235, 'Out of flower, leaves and bulbs look the same.', { anchor: 'middle', ...bad }),
    ink(12, 264, 'The carrot family'),
    svg('rect', { x: 8, y: g2, width: 384, height: 16, fill: COL.soil, opacity: 0.22 }), svg('rect', { x: 268, y: g2 - 5, width: 124, height: 21, fill: COL.water, opacity: 0.45 }), svg('line', { x1: 8, x2: 268, y1: g2, y2: g2, stroke: INK, 'stroke-width': 1.3 }),
    // Hairs and one dark floret; purple blotches; a swollen base cut open to its chambers.
    ...umbel(66, 318, g2, 40), svg('path', { d: Array.from({ length: 13 }, (_, i) => `M${61.5 - i * 0.02},${328 + i * 7} l-6,-3 M${70.5},${331 + i * 7} l6,-3`).join(' '), stroke: INK, 'stroke-width': 0.9 }), svg('circle', { cx: 66, cy: 287, r: 4.4, fill: '#5a1f4a', stroke: INK, 'stroke-width': 1 }),
    ...umbel(200, 318, g2, 40), ...many([[198, 334, 5, 9], [202, 349, 4, 7], [198, 364, 5, 10], [203, 380, 5, 7], [198, 394, 6, 9], [202, 408, 4, 7]].map(([x, y, w, h], i) => cell(x, y, w, h, i, 0.1, 0.12)), '#7a2f6e', 0.95, 0.6),
    ...umbel(332, 318, g2 - 22, 40), ...shape(cell(332, g2 - 8, 26, 44, 6, 0.35, 0.02), '#d9d3a0', 0.95, 1.5), ...[0, 1, 2, 3].map((i) => svg('rect', { x: 323, y: g2 - 25 + i * 9, width: 18, height: 6, rx: 3, fill: '#5e6b46', stroke: INK, 'stroke-width': 0.8 })),
    ...at(12, 452, 'Queen Anne’s lace', 'hairy stem, no spots; often one dark floret at the center', 21, false),
    ...at(150, 452, 'Poison hemlock', 'smooth stem, purple blotches; tall; musty smell', 18, true),
    ...at(272, 452, 'Water hemlock', 'in wet ground; base in chambers; most toxic of all', 19, true),
    ...lines(12, 534, ['Drawn simply, for telling the plants apart on a page.', 'Not for deciding what to eat.'], ink),
  );
  return { node: s.node };
};
