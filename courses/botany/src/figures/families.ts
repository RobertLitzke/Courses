// Lessons K3 and K4: ten families' signatures, drawn simply (still); and the
// deadly look-alikes side by side (still).

import { svg } from 'didactics/dom';
import { label, line, small, still } from 'didactics/draw';
import { COL, wrapped } from './kit';
import { GLYPHS } from './family-art';
import { LOOK } from './look';
import { broken, lines } from './plate';

const W = 400;
const GREEN = '#7fae5c';

const petal = (x: number, y: number, a: number, rx: number, ry: number, fill: string, d = 0) => {
  const px = x + Math.cos(a) * d;
  const py = y + Math.sin(a) * d;
  return svg('ellipse', { cx: px, cy: py, rx, ry, fill, stroke: COL.soft, 'stroke-width': 0.4, transform: `rotate(${(a * 180) / Math.PI} ${px} ${py})` });
};
const ring = (x: number, y: number, n: number, rx: number, ry: number, fill: string, d: number, turn = -Math.PI / 2) =>
  Array.from({ length: n }, (_, k) => petal(x, y, turn + (k / n) * Math.PI * 2, rx, ry, fill, d));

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

export const alikeStill = () => {
  const s = still(W, 390);
  const parts: SVGElement[] = [];
  // Camas and death camas.
  const star = (x: number, y: number, r: number, fill: string) => ring(x, y, 6, r, r * 0.36, fill, r * 0.9);
  const camas = (x: number, flower: string, r: number, n: number) => {
    const out: SVGElement[] = [];
    for (const k of [-2, -1, 1, 2]) out.push(svg('path', { d: `M${x},170 q${k * 6},-30 ${k * 14},-70`, fill: 'none', stroke: GREEN, 'stroke-width': 4, 'stroke-linecap': 'round' }));
    out.push(line(x, 170, x, 70, COL.leaf, 1.4));
    for (let j = 0; j < n; j++) out.push(...star(x + (j % 2 ? 6 : -6), 66 + j * (r * 1.8), r, flower));
    out.push(svg('ellipse', { cx: x, cy: 184, rx: 9, ry: 12, fill: '#efe2c4', stroke: COL.wood }));
    return out;
  };
  parts.push(
    label(10, 18, 'Camas and death camas', { bold: true }),
    ...camas(70, '#5b6fc4', 9, 4),
    small(70, 214, 'Common camas', { anchor: 'middle', bold: true }),
    ...wrapped(10, 228, 'blue to violet stars, 2 to 4 cm across', 19, { soft: true, size: 'note' }, 11),
    ...camas(180, '#f1ead0', 4, 9),
    small(180, 214, 'Death camas', { anchor: 'middle', bold: true, fill: COL.bad }),
    ...wrapped(130, 228, 'many small cream flowers in a dense spike', 19, { soft: true, size: 'note' }, 11),
    ...wrapped(10, 284, 'Out of flower, leaves and bulbs look the same.', 40, { fill: COL.bad, size: 'note' }, 11),
  );
  // The carrot-family trio.
  const trio: [string, string, string, boolean][] = [
    ['Queen Anne’s lace', 'hairy stem, no spots; often one dark floret at the centre', '#7fae5c', false],
    ['Poison hemlock', 'smooth stem with purple blotches; tall; musty smell', '#7fae5c', true],
    ['Water hemlock', 'in wet ground; chambered base; most toxic of all', '#7fae5c', true],
  ];
  parts.push(label(252, 18, 'Carrot family', { bold: true }));
  trio.forEach(([name, says, , bad], i) => {
    const y = 50 + i * 112;
    const x = 268;
    for (let k = 0; k < 7; k++) {
      const a = Math.PI + 0.35 + (k / 6) * (Math.PI - 0.7);
      parts.push(line(x, y + 14, x + Math.cos(a) * 16, y + 14 + Math.sin(a) * 16, COL.leaf, 0.7), svg('circle', { cx: x + Math.cos(a) * 16, cy: y + 13 + Math.sin(a) * 16, r: 3, fill: '#f6f2e6', stroke: COL.soft, 'stroke-width': 0.3 }));
    }
    if (i === 0) parts.push(svg('circle', { cx: x, cy: y + 2, r: 2, fill: '#5a2a4a' }));
    parts.push(line(x, y + 14, x, y + 70, COL.leaf, 2.4));
    if (i === 1) for (const dy of [26, 40, 54]) parts.push(svg('ellipse', { cx: x, cy: y + dy, rx: 2, ry: 3, fill: '#7a3b6e' }));
    if (i === 0) for (const dy of [24, 34, 44, 54, 64]) parts.push(line(x, y + dy, x - 3, y + dy - 2, COL.leaf, 0.6), line(x, y + dy + 4, x + 3, y + dy + 2, COL.leaf, 0.6));
    if (i === 2) {
      parts.push(svg('rect', { x: x - 7, y: y + 66, width: 14, height: 20, rx: 4, fill: '#efe2c4', stroke: COL.wood }));
      for (const dy of [71, 76, 81]) parts.push(line(x - 7, y + dy, x + 7, y + dy, COL.wood, 0.6));
    }
    parts.push(
      small(292, y + 6, name, { bold: true, fill: bad ? COL.bad : undefined }),
      ...wrapped(292, y + 20, says, 17, { soft: true, size: 'note' }, 11),
    );
  });
  parts.push(...wrapped(10, 336, 'Drawn simply. These drawings are for telling the plants apart on a page, not for deciding what to eat.', 44, { soft: true, size: 'note' }, 12));
  s.svg.append(...parts);
  return { node: s.node };
};
