// Lesson 10, Peas in sterile sand: Hellriegel and Wilfarth's pots, a plant
// grown short of one element, and Liebig's barrel.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { words } from '../../../../models/diagram-art/src/type';
import { pea } from './crops';
import { COL, figure, guessFirst, pick } from './kit';
import { INK, inked, LOOK } from './look';
import { blade, broken, leaf, lines, ribbon, shape, stem } from './plate';
import { boxy, many } from './tree';

const W = 400;

export type Crop = 'peas' | 'oats';
export type Pot = 'bare' | 'wash' | 'nitrate';

/** Growth after eight weeks in sterilised sand (1 = a well-fed plant), and whether the roots carry nodules. */
export function pot(crop: Crop, treatment: Pot): { growth: number; nodules: boolean } {
  if (treatment === 'nitrate') return { growth: 1, nodules: false };
  if (crop === 'peas' && treatment === 'wash') return { growth: 0.95, nodules: true };
  return { growth: 0.15, nodules: false };
}

const POTS: { id: Pot; name: string }[] = [
  { id: 'bare', name: 'Sterile sand, no nitrogen' },
  { id: 'wash', name: '+ a spoonful of soil wash' },
  { id: 'nitrate', name: '+ nitrate fertiliser' },
];

/** Peas or oats standing at (x, y), with their roots below. */
function plantIn(x: number, y: number, growth: number, crop: Crop, nodules: boolean): SVGElement[] {
  const h = 26 + growth * 104;
  const green = growth > 0.5 ? COL.leaf : '#c3bd4e';
  const out: SVGElement[] = [];
  const deep = 26 + growth * 34;
  const roots = [-1, -0.45, 0.1, 0.6, 1].map((k, i): P[] => [[x, y], [x + k * 10, y + deep * 0.4], [x + k * 25, y + deep * (1 - Math.abs(k) * 0.3 + (i % 2) * 0.08)]]);
  out.push(...many(roots.map((r) => ribbon(r, 3.2, 1)), '#efe0b4', 1, 0.9));
  if (nodules) for (const [dx, dy] of [[-5, 10], [6, 15], [-14, 24], [15, 27], [2, 30], [-8, 38], [20, 40], [-20, 35], [7, 46]]) out.push(svg('circle', { cx: x + dx, cy: y + dy * 0.86, r: 4, fill: '#e58a9c', stroke: '#7a2f42', 'stroke-width': 1.1 }));
  if (crop === 'oats') {
    const stalks = growth > 0.5 ? [-12, -4, 5, 13] : [-5, 5];
    for (const dx of stalks) {
      const top: P = [x + dx * 1.7, y - h * (1 - Math.abs(dx) * 0.012)];
      out.push(...stem([[x + dx * 0.4, y], [x + dx * 0.9, y - h * 0.5], top], 3, 1.6, green, 0.75, 1), ...many([blade(x + dx * 0.6, y - h * 0.28, h * 0.42, 5, -90 + dx * 4.5, 0.4)], green, 0.6, 0.9));
      // Drooping spikelets.
      if (growth > 0.5) out.push(...many([0, 1, 2, 3, 4].map((i) => blade(top[0] + (i % 2 ? 3 : -3), top[1] + i * 6, 10, 4.4, i % 2 ? 62 : 118, 0.4)), '#d8c56a', 0.75, 0.9));
    }
    return out;
  }
  out.push(...pea(x, y, h, { green, grown: growth > 0.5 }));
  return out;
}

/** What the reader should work out: soil wash feeds peas but not oats, and the peas it feeds are the ones with nodules, so something living there gets them nitrogen from the air. */
export const potsFigure = figure(['nodules'], (_ctx, t) => {
  const f = LOOK.frame(W, 306, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let crop: Crop = 'peas';
  const seen = new Set<Crop>();
  const paint = () => {
    const shown = open();
    const top = 180;
    redraw(g,
      words(12, 25, crop === 'peas' ? 'Peas' : 'Oats', { as: 'title', color: INK, edge: 'none' }), soft(388, 25, shown ? 'after eight weeks' : 'just sprouted', { anchor: 'end' }),
      ...POTS.flatMap((p, i) => {
        const x = 68 + i * 132;
        const r = shown ? pot(crop, p.id) : { growth: 0, nodules: false };
        return [
          // Each pot is cut open to show its roots in the sand.
          ...shape(boxy([x - 48, top - 6], [x + 48, top - 6], [x + 37, top + 74], [x - 37, top + 74]), '#c06a3c', 0.62, 1.6),
          svg('path', { d: `M${x - 40},${top + 2} H${x + 40} L${x + 31},${top + 67} H${x - 31} Z`, fill: '#efe4c0', stroke: INK, 'stroke-width': 1 }),
          ...plantIn(x, top + 3, r.growth, crop, r.nodules),
          ...(r.nodules ? [ink(x, top + 63, 'nodules', { anchor: 'middle', color: '#8c2f48', edge: '#efe4c0' })] : []),
          ink(x, 272, ['No nitrogen', '+ soil wash', '+ nitrate'][i], { anchor: 'middle', ...(i ? { color: deep(i === 1 ? COL.soil : COL.nitrogen) } : {}) }),
          soft(x, 288, ['sterile sand', 'a spoonful, no nitrogen', 'fertilizer'][i], { anchor: 'middle' }),
        ];
      }),
    );
    if (!shown) return;
    seen.add(crop);
    f.readout.textContent = crop === 'peas'
      ? 'Peas grow with nitrate, and also with a spoonful of soil wash and no nitrogen at all: their roots carry pink nodules. Something in the soil let them take nitrogen from the air.'
      : 'Oats grow only when given nitrate. The soil wash does nothing for them: whatever it carries works only with peas.';
    if (seen.size === 2) t.done();
  };
  const which = pick(['Peas', 'Oats'], 0, (i) => { crop = i ? 'oats' : 'peas'; paint(); });
  f.controls.append(which.node);
  const open = guessFirst(t, f, {
    ask: 'Peas and oats in sterilised sand with no nitrogen both starve. Add a spoonful of water shaken up with field soil, and no fertiliser. Which grows?',
    options: ['Both', 'Only the peas', 'Neither'],
    answer: 1,
    reveal: 'done',
    sliders: [],
    buttons: which.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- One element short -----------------------------------------------------------------------------

export const ELEMENTS = ['None', 'N', 'P', 'K', 'Mg', 'Fe', 'Ca'] as const;
export type Missing = (typeof ELEMENTS)[number];

/** The plant moves these out of old leaves into new ones when short, so the old leaves show it first. */
export const MOBILE = new Set<Missing>(['N', 'P', 'K', 'Mg']);

const SIGNS: Record<Missing, { name: string; says: string }> = {
  None: { name: 'Nothing missing', says: 'A full solution: dark green, upright, growing well.' },
  N: { name: 'No nitrogen', says: 'Small, and the oldest leaves turn yellow all over: the plant strips their nitrogen to build new ones.' },
  P: { name: 'No phosphorus', says: 'Stunted and dark, the older leaves tinged purple.' },
  K: { name: 'No potassium', says: 'Older leaves scorched brown along their edges.' },
  Mg: { name: 'No magnesium', says: 'Older leaves yellow between green veins: magnesium sits at the center of every chlorophyll molecule.' },
  Fe: { name: 'No iron', says: 'The youngest leaves yellow between green veins. Iron can’t be moved out of old leaves, so the new ones go short.' },
  Ca: { name: 'No calcium', says: 'The growing tip is stunted and dies back; the old leaves look fine. Calcium can’t be moved either.' },
};

/** A leaf with its shortage showing: color, veins, a scorched edge. */
function sign(missing: Missing, age: number): { fill: string; vein: string; edge: string } {
  let [fill, vein, edge] = [COL.leaf as string, INK, ''];
  if (missing === 'N' && age > 0.4) fill = age > 0.75 ? '#ecd23c' : '#bcc452';
  if (missing === 'P') fill = age > 0.5 ? '#6d4585' : '#2b5a2c';
  if (missing === 'K' && age > 0.5) edge = '#8a4a1c';
  if (missing === 'Mg' && age > 0.5) [fill, vein] = ['#ecd23c', '#2f7a33'];
  if (missing === 'Fe' && age < 0.4) [fill, vein] = ['#f2e06a', '#2f7a33'];
  if (missing === 'Ca' && age < 0.2) fill = '#8a6d4c';
  return { fill, vein, edge };
}

/** What the reader should work out: some shortages show on the oldest leaves and some on the youngest, which tells whether the plant can move that element about. */
export const knopFigure = figure(['mobile'], (_ctx, t) => {
  const f = LOOK.frame(W, 312, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let missing: Missing = 'None';
  const seen = new Set<Missing>();
  const paint = () => {
    const [cx, base, full] = [112, 226, 186];
    const h = full * (missing === 'N' || missing === 'P' ? 0.75 : 1);
    const n = 8;
    const leaves = Array.from({ length: n }, (_, i) => {
      const age = 1 - i / (n - 1); // 1 = oldest, at the bottom
      const y = base - 16 - (i / (n - 1)) * (h - 26);
      const side = i % 2 ? 1 : -1;
      const len = (34 + age * 24) * (missing === 'Ca' && age < 0.2 ? 0.5 : 1);
      const wide = len * 0.44;
      const look = sign(missing, age);
      const deg = side > 0 ? -16 : 196;
      const pts = blade(cx, y, len, wide, deg, 0.46);
      const a = (deg * Math.PI) / 180;
      const on = (s: number, k: number) => `${(cx + Math.cos(a) * s * len - Math.sin(a) * k * wide).toFixed(1)},${(y + Math.sin(a) * s * len + Math.cos(a) * k * wide).toFixed(1)}`;
      const veins = [0.2, 0.38, 0.56, 0.72].flatMap((s) => [-1, 1].map((k) => `M${on(s, 0)} L${on(s + 0.12, k * 0.32)}`)).join(' ');
      return [
        ...shape(pts, look.fill, 0.75, 1.3), svg('path', { d: `M${on(0, 0)} L${on(0.94, 0)} ${veins}`, stroke: look.vein, 'stroke-width': look.vein === INK ? 0.9 : 2.2, opacity: look.vein === INK ? 0.65 : 1, fill: 'none' }),
        ...(look.edge ? [inked(pts.slice(3, -3), look.edge, 5)] : []),
      ];
    }).flat();
    const where = missing === 'None' ? null : MOBILE.has(missing) ? 'old' : 'young';
    redraw(g,
      // The healthy height, for comparison.
      svg('path', { d: `M34,${base - full} H154`, stroke: INK, 'stroke-width': 1, 'stroke-dasharray': '4 4', opacity: 0.6 }), ...(h < full ? [soft(96, base - full - 5, 'height when fully fed', { anchor: 'middle' })] : []),
      // Roots hang in a jar of water with minerals in it.
      svg('path', { d: `M76,${base + 6} V${base + 62} Q76,${base + 76} 90,${base + 76} H134 Q148,${base + 76} 148,${base + 62} V${base + 6}`, fill: COL.water, 'fill-opacity': 0.26, stroke: INK, 'stroke-width': 1.7 }),
      ...many([-24, -12, 0, 11, 23].map((dx, i) => ribbon([[cx, base], [cx + dx * 0.5, base + 26], [cx + dx, base + 50 + (i % 2) * 14]], 2.8, 1)), '#efe0b4', 1, 0.9),
      ...shape(boxy([70, base - 3], [154, base - 3], [152, base + 9], [72, base + 9]), COL.wood, 0.7, 1.4),
      ...stem([[cx, base], [cx + 1, base - h * 0.5], [cx, base - h + 6]], 5, 3, missing === 'Ca' ? '#9a8a4c' : COL.leaf, 0.75),
      ...leaves,
      ...leaf(cx, base - h + 12, missing === 'Ca' ? 9 : 20, missing === 'Ca' ? 5 : 9, -90, { color: sign(missing, 0).fill, alpha: 0.75 }),
      (where === 'young' ? ink : soft)(...(h < full ? [cx - 16, base - h + 5] as const : [cx + 50, base - h + 5] as const), missing === 'Ca' ? 'dead tip' : 'youngest', { ...(where === 'young' ? { color: deep(COL.bad) } : {}), ...(h < full ? { anchor: 'end' as const } : {}) }),
      (where === 'old' ? ink : soft)(166, base - 4, 'oldest', where === 'old' ? { color: deep(COL.bad) } : {}),
      words(224, 60, SIGNS[missing].name, { as: 'title', color: INK, edge: 'none' }), ...lines(224, 80, broken(SIGNS[missing].says, 25), soft),
      ...lines(224, 236, ['Grown in water with every', 'mineral but one, as Sachs', 'and Knop did around 1860.', 'A sketch of the signs.'], soft),
    );
    if (missing !== 'None') seen.add(missing);
    f.readout.textContent = missing === 'None'
      ? 'Leave one element out of the solution and see where the plant shows it.'
      : MOBILE.has(missing)
        ? 'Old leaves first: when this element runs short, the plant moves it out of its old leaves to feed the new growth.'
        : 'Young growth first: this element is locked into the cells where it was first put, so the newest parts go without.';
    if ([...seen].some((m) => MOBILE.has(m)) && [...seen].some((m) => !MOBILE.has(m))) t.done();
  };
  const p = pick(ELEMENTS.map((e) => (e === 'None' ? 'Full' : `No ${e}`)), 0, (i) => { missing = ELEMENTS[i]; paint(); });
  f.controls.append(p.node);
  paint();
  return f.node;
});

// ---- Liebig's barrel -------------------------------------------------------------------------------------

/** What the reader should work out: growth is held to the level of whatever is scarcest, and more of anything else runs out over it. */
export const barrelStill = () => {
  const s = LOOK.still(W, 262);
  const { ink, soft, deep } = LOOK;
  const staves = [['H₂O', 0.9], ['light', 0.95], ['P', 0.8], ['N', 0.45], ['K', 0.85], ['Ca', 0.9], ['Mg', 0.75], ['S', 0.88]] as const;
  const [cx, bottom, tall, R] = [124, 226, 176, 106];
  // Eight staves round the front of a barrel, narrower toward its sides.
  const edge = (i: number) => cx - Math.cos((i / 8) * Math.PI) * R;
  const bulge = (x: number, y: number) => { const k = (bottom - y) / tall; return cx + (x - cx) * (0.86 + 0.14 * Math.sin(Math.PI * Math.min(1, k))); };
  const floor = (x: number) => bottom + 12 * Math.sqrt(Math.max(0, 1 - ((x - cx) / R) ** 2));
  const level = bottom - tall * 0.45;
  const side = (x: number, y0: number, y1: number): P[] => Array.from({ length: 5 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / 4; return [bulge(x, y), y]; });
  const hoop = (y: number) => inked(Array.from({ length: 13 }, (_, i): P => { const x = cx - R + (i * R) / 6; return [bulge(x, y), y + 12 * Math.sqrt(Math.max(0, 1 - ((x - cx) / R) ** 2))]; }), '#4d5a55', 7);
  s.svg.append(
    ...staves.flatMap(([, h], i) => {
      const [a, b] = [edge(i) + 0.6, edge(i + 1) - 0.6];
      const top = bottom - tall * h;
      const pts = [...side(a, floor(a), top), ...side(b, floor(b), top).reverse()];
      return shape([pts[0], ...pts.slice(0, 5), pts[4], pts[5], ...pts.slice(5), pts[9]], i === 3 ? '#c98246' : COL.wood, i === 3 ? 0.85 : 0.5, 1.4);
    }),
    // What the barrel holds, seen through the staves.
    svg('path', { d: `M${bulge(cx - R, level)},${level} H${bulge(cx + R, level)} ${side(cx + R, level, floor(cx + R)).map((p) => `L${p}`).join(' ')} Q${cx},${bottom + 26} ${bulge(cx - R, bottom)},${bottom} Z`, fill: COL.water, opacity: 0.42 }),
    svg('path', { d: `M${bulge(cx - R, level)},${level} H${bulge(cx + R, level)}`, stroke: deep(COL.water), 'stroke-width': 2.6 }),
    hoop(bottom - tall * 0.1), hoop(bottom - tall * 0.33),
    // Water spilling over the short stave.
    svg('path', { d: `M${edge(3) + 7},${level} q2,3 1,18 q-1,16 1,30 q1,10 -3,22 h22 q-4,-12 -2,-26 q2,-14 0,-28 q-1,-12 2,-16 Z`, fill: '#8cc4e2', stroke: deep(COL.water), 'stroke-width': 1.3 }),
    ...staves.map(([name, h], i) => { const [a, b] = [bulge(edge(i), bottom - tall * h), bulge(edge(i + 1), bottom - tall * h)]; const x = (a + b) / 2 + [-9, 3, 0, 0, 0, 0, 0, 5][i]; return (i === 3 ? ink : soft)(x, bottom - tall * h - 7, name, { anchor: 'middle', ...(i === 3 ? { color: deep(COL.nitrogen) } : {}) }); }),
    ink(cx + 40, level + 24, 'growth', { anchor: 'middle', edge: '#c4ccb4', color: deep(COL.water) }),
    words(252, 44, 'Liebig’s barrel', { as: 'title', color: INK, edge: 'none' }),
    ...lines(252, 68, ['The barrel holds only as', 'much as its shortest', 'stave lets it.'], soft),
    ...lines(252, 126, ['Growth is set by what', 'is scarcest, here'], soft), ink(252, 156, 'nitrogen', { color: deep(COL.nitrogen) }), soft(308, 156, '(N).'),
    ...lines(252, 184, ['Making any other stave', 'longer does nothing.'], soft),
  );
  return { node: s.node };
};
