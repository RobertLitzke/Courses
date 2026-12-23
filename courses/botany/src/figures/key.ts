// Lesson K2, Using a key: a drawn specimen named by walking an either-or key,
// wrong turns and all; and a key you can enter anywhere, ticking features
// until one plant is left. The drawn plants are reused in later K lessons.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { button, COL, figure, pick } from './kit';
import { INK, LOOK } from './look';
import { blade, broken, leaf, lines, petals, shape, soil, stem } from './plate';

const W = 400;

export type Specimen = {
  id: string;
  name: string;
  leaves: 'opposite' | 'alternate' | 'basal';
  leaf: 'simple' | 'pinnate' | 'palmate' | 'grass';
  petals: number;
  lipped: boolean;
  color: string;
};

/** Eight common plants of the Pacific Northwest, drawn simply. */
export const PLANTS: Specimen[] = [
  { id: 'rose', name: 'Nootka rose', leaves: 'alternate', leaf: 'pinnate', petals: 5, lipped: false, color: '#e58aa6' },
  { id: 'fireweed', name: 'Fireweed', leaves: 'alternate', leaf: 'simple', petals: 4, lipped: false, color: '#c94f9a' },
  { id: 'selfheal', name: 'Self-heal', leaves: 'opposite', leaf: 'simple', petals: 5, lipped: true, color: '#8e6cc0' },
  { id: 'camas', name: 'Common camas', leaves: 'basal', leaf: 'grass', petals: 6, lipped: false, color: '#5b6fc4' },
  { id: 'lupine', name: 'Bigleaf lupine', leaves: 'alternate', leaf: 'palmate', petals: 5, lipped: true, color: '#6f6fd0' },
  { id: 'snowberry', name: 'Snowberry', leaves: 'opposite', leaf: 'simple', petals: 5, lipped: false, color: '#f0c4cc' },
  { id: 'elderberry', name: 'Red elderberry', leaves: 'opposite', leaf: 'pinnate', petals: 5, lipped: false, color: '#efe6c4' },
  { id: 'currant', name: 'Flowering currant', leaves: 'alternate', leaf: 'simple', petals: 5, lipped: false, color: '#d65a7a' },
];

export const plant = (id: string) => PLANTS.find((p) => p.id === id)!;

type Lead = { text: string; to: number | string };
export type Couplet = { n: number; a: Lead; b: Lead; test: (p: Specimen) => 'a' | 'b' };

/** An either-or key to the eight plants. A lead goes to another couplet's number, or names a plant by id. */
export const KEY: Couplet[] = [
  { n: 1, a: { text: 'Leaves narrow, parallel-veined, all from the base', to: 'camas' }, b: { text: 'Leaves net-veined, on a leafy stem', to: 2 }, test: (p) => (p.leaves === 'basal' ? 'a' : 'b') },
  { n: 2, a: { text: 'Leaves opposite, in pairs', to: 3 }, b: { text: 'Leaves alternate, one at each node', to: 5 }, test: (p) => (p.leaves === 'opposite' ? 'a' : 'b') },
  { n: 3, a: { text: 'Leaves compound, of several leaflets', to: 'elderberry' }, b: { text: 'Leaves simple, in one piece', to: 4 }, test: (p) => (p.leaf !== 'simple' ? 'a' : 'b') },
  { n: 4, a: { text: 'Flower two-lipped', to: 'selfheal' }, b: { text: 'Flower the same all round', to: 'snowberry' }, test: (p) => (p.lipped ? 'a' : 'b') },
  { n: 5, a: { text: 'Leaves compound', to: 6 }, b: { text: 'Leaves simple', to: 7 }, test: (p) => (p.leaf !== 'simple' ? 'a' : 'b') },
  { n: 6, a: { text: 'Leaflets spread from one point, like fingers', to: 'lupine' }, b: { text: 'Leaflets in two rows along a stalk', to: 'rose' }, test: (p) => (p.leaf === 'palmate' ? 'a' : 'b') },
  { n: 7, a: { text: 'Four petals', to: 'fireweed' }, b: { text: 'Five petals', to: 'currant' }, test: (p) => (p.petals === 4 ? 'a' : 'b') },
];

/** Where the key takes a plant if every question is answered right: the leads chosen, ending at its name. */
export function walk(p: Specimen): { path: string[]; name: string } {
  let at: number | string = 1;
  const path: string[] = [];
  while (typeof at === 'number') {
    const c = KEY.find((k) => k.n === at)!;
    const side = c.test(p);
    path.push(`${c.n}${side}`);
    at = c[side].to;
  }
  return { path, name: at };
}

/** A drawn plant standing on `base`, centered on `cx`, `s` times full size (full is about 150 high). */
export function drawPlant(p: Specimen, cx: number, base: number, s = 1): SVGElement[] {
  const out: SVGElement[] = [];
  const top = base - 150 * s;
  const w = 0.6 + 0.7 * s;
  const leafAt = (x: number, y: number, dir: number) => {
    const deg = dir > 0 ? -22 : -158;
    if (p.leaf === 'simple') out.push(...leaf(x, y, 40 * s, 17 * s, deg, { w, veins: s > 0.8 ? 4 : 0 }));
    else if (p.leaf === 'pinnate') {
      const at = (k: number): P => [x + dir * 44 * s * k, y - 15 * s * k];
      out.push(svg('path', { d: `M${x},${y} L${at(1).map((v) => v.toFixed(1)).join(',')}`, stroke: INK, 'stroke-width': w }));
      for (const k of [0.38, 0.72]) for (const side of [-1, 1]) out.push(...leaf(...at(k), 15 * s, 8 * s, deg + side * 62, { w: w * 0.8 }));
      out.push(...leaf(...at(1), 17 * s, 9 * s, deg, { w: w * 0.8 }));
    } else if (p.leaf === 'palmate') {
      const [hx, hy] = [x + dir * 24 * s, y - 11 * s];
      out.push(svg('path', { d: `M${x},${y} L${hx},${hy}`, stroke: INK, 'stroke-width': w }));
      for (let k = 0; k < 7; k++) out.push(...leaf(hx, hy, 19 * s, 6 * s, -90 + (k - 3) * 36, { w: w * 0.8, full: 0.6 }));
    }
  };
  const flower = (x: number, y: number, r: number) => {
    if (p.lipped) out.push(...shape(blade(x, y + r, 15 * r, 12 * r, -90, 0.6, true), p.color, 0.6, w), ...[-34, 0, 34].flatMap((d) => shape(blade(x, y, 14 * r, 8 * r, 90 + d, 0.66, true), p.color, 0.6, w)));
    else out.push(...petals(x, y, p.petals, 15 * r, (p.petals > 5 ? 8.5 : 13) * r, p.color, { from: 1.5 * r, w, alpha: 0.6 }), svg('circle', { cx: x, cy: y, r: 3 * r, fill: COL.light, stroke: INK, 'stroke-width': w * 0.6 }));
  };
  if (p.leaves === 'basal') {
    for (const k of [-2, -1, 1, 2, 0]) {
      const mid = Array.from({ length: 7 }, (_, i): P => { const u = i / 6; return [cx + k * 24 * s * u ** 1.4, base - (84 - Math.abs(k) * 13) * s * u + Math.abs(k) * 9 * s * u ** 3]; });
      out.push(...stem(mid, 5.5 * s + 0.6, 1.4, COL.leaf, 0.55, w * 0.9));
    }
    out.push(...stem([[cx, base], [cx + 1, base - 75 * s], [cx, top]], 3 * s + 0.6, 2.2 * s + 0.4, COL.leaf, 0.6, w * 0.9));
    flower(cx - 12 * s, top + 44 * s, s * 0.95);
    flower(cx + 12 * s, top + 24 * s, s * 0.95);
    flower(cx, top + 2, s);
    return out;
  }
  out.push(...stem([[cx, base], [cx + 1.2 * s, base - 70 * s], [cx, top + 8 * s]], 4.2 * s + 0.6, 2.4 * s + 0.4, COL.leaf, 0.6, w));
  [0.24, 0.45, 0.66].forEach((q, i) => {
    const y = base - 150 * s * q;
    if (p.leaves === 'opposite') {
      leafAt(cx, y, -1);
      leafAt(cx, y, 1);
    } else leafAt(cx, y, i % 2 ? -1 : 1);
  });
  flower(cx, top + 2, s * 1.2);
  return out;
}

// ---- Walking the key ---------------------------------------------------------------------------------

/** Where each couplet and each name stands in the drawing of the key: across in eighths, down in steps. */
const PLACE: Record<string, P> = { 1: [2.2, 0], camas: [0, 1], 2: [4.2, 1], 3: [2.1, 2], 5: [5.6, 2], elderberry: [1, 3], 4: [2.6, 3], 6: [4.6, 3], 7: [6.6, 3], selfheal: [2, 4], snowberry: [3, 4], lupine: [4, 4], rose: [5, 4], fireweed: [6, 4], currant: [7, 4] };

/** What the reader should work out: one either-or question after another about what can be seen brings any of eight plants to its name in a few steps. */
export const keyFigure = figure(['keyed'], (_ctx, t) => {
  const f = LOOK.frame(W, 258, 3);
  const g = svg('g');
  f.svg.append(g);
  const order = ['rose', 'selfheal', 'fireweed', 'elderberry', 'lupine', 'camas', 'currant', 'snowberry'];
  let which = 0;
  let at: number | string = 1;
  let path: string[] = [];
  const named = new Set<string>();
  const a = button('', () => choose('a'), false);
  const b = button('', () => choose('b'), false);
  const again = button('Start again', () => { at = 1; path = []; paint(); });
  const next = button('Another plant', () => { which = (which + 1) % order.length; at = 1; path = []; paint(); });
  // A long lead wraps inside its button.
  for (const lead of [a, b]) lead.style.cssText = 'white-space:normal;text-align:left;max-width:100%;box-sizing:border-box;font-size:0.86rem';
  const choose = (side: 'a' | 'b') => {
    if (typeof at !== 'number') return;
    const c = KEY.find((k) => k.n === at)!;
    path.push(`${c.n}${side}`);
    at = c[side].to;
    paint();
  };
  const paint = () => {
    const p = plant(order[which]);
    const { ink, soft, deep } = LOOK;
    const spot = (id: number | string): P => [204 + PLACE[id][0] * 25.4, 62 + PLACE[id][1] * 33];
    const good = walk(p).path;
    // The first lead that does not fit the plant, once the key has given its wrong name.
    const slip = typeof at === 'string' && at !== p.id ? path.findIndex((x, i) => x !== good[i]) : -1;
    const parts: SVGElement[] = [
      ...drawPlant(p, 92, 236, 1.24), ...soil(20, 236, 144, 7),
      ink(388, 20, 'The key, as a path', { anchor: 'end' }),
      ...KEY.flatMap((c) => (['a', 'b'] as const).flatMap((side) => {
        const [[x1, y1], [x2, y2]] = [spot(c.n), spot(c[side].to)];
        const step = path.indexOf(`${c.n}${side}`);
        const taken = step >= 0;
        const wrong = slip >= 0 && step >= slip;
        const d = `M${x1.toFixed(1)},${y1} L${x2.toFixed(1)},${y2}`;
        return [svg('path', { d, stroke: INK, 'stroke-width': taken ? 5.4 : 1.1, opacity: taken ? 1 : 0.45 }), ...(taken ? [svg('path', { d, stroke: wrong ? COL.bad : COL.leaf, 'stroke-width': 3.4, ...(wrong ? { 'stroke-dasharray': '5 3' } : {}) })] : [])];
      })),
      ...KEY.flatMap((c) => { const [x, y] = spot(c.n); const now = at === c.n; return [svg('circle', { cx: x, cy: y, r: 10.5, fill: now ? COL.light : '#f6f8ea', stroke: INK, 'stroke-width': now ? 2.4 : 1.2 }), ink(x, y + 4.5, `${c.n}`, { anchor: 'middle' })]; }),
      ...PLANTS.map((q) => { const [x, y] = spot(q.id); const here = at === q.id; return svg('rect', { x: x - 6, y: y - 6, width: 12, height: 12, rx: 2.5, fill: here ? (slip >= 0 ? COL.bad : COL.good) : named.has(q.id) ? '#bcd6a4' : '#f6f8ea', stroke: INK, 'stroke-width': here ? 2.2 : 1.1 }); }),
      typeof at === 'number' ? ink(388, 226, `Couplet ${at}: which fits the plant?`, { anchor: 'end' }) : ink(388, 226, `The key says: ${plant(at).name}`, { anchor: 'end', color: deep(slip >= 0 ? COL.bad : COL.good) }),
      soft(388, 243, path.length ? `leads taken: ${path.join(', ')}` : 'squares: the eight names', { anchor: 'end' }),
    ];
    if (typeof at === 'number') {
      const c = KEY.find((k) => k.n === at)!;
      a.textContent = c.a.text;
      b.textContent = c.b.text;
      a.disabled = b.disabled = false;
      f.readout.textContent = 'Answer each question about the plant on the left. Each answer leads to another couplet, or to a name.';
    } else {
      const name = plant(at).name;
      const right = at === p.id;
      a.disabled = b.disabled = true;
      if (right) {
        named.add(p.id);
        f.readout.textContent = `${name}, keyed in ${path.length} steps. ${named.size >= 2 ? 'A key never needs a picture of every plant, only the right questions in the right order.' : 'Try another plant.'}`;
      } else {
        f.readout.textContent = `A wrong turn at couplet ${path[slip].slice(0, -1)}: look again at the plant and compare ${path[slip].slice(0, -1)}a with ${path[slip].slice(0, -1)}b. A key can only be as right as each answer. Start again.`;
      }
    }
    redraw(g, ...parts);
    if (named.size >= 2) t.done();
  };
  const row = document.createElement('div');
  row.className = 'chips';
  row.append(again, next);
  f.controls.append(a, b, row);
  paint();
  return f.node;
});

// ---- A key you can enter anywhere --------------------------------------------------------------------

export type Ticks = { leaves: 'any' | Specimen['leaves']; leaf: 'any' | 'simple' | 'compound'; flower: 'any' | 'round' | 'lipped'; petals: 'any' | 4 | 5 | 6 };

/** The plants that fit every ticked feature. */
export function fits(t: Ticks): Specimen[] {
  return PLANTS.filter((p) =>
    (t.leaves === 'any' || p.leaves === t.leaves)
    && (t.leaf === 'any' || (t.leaf === 'simple' ? p.leaf === 'simple' : p.leaf === 'pinnate' || p.leaf === 'palmate'))
    && (t.flower === 'any' || (t.flower === 'lipped') === p.lipped)
    && (t.petals === 'any' || p.petals === t.petals));
}

/** What the reader should work out: any features the reader can see, in any order, cross plants off until one is left. */
export const multiFigure = figure(['one'], (_ctx, t) => {
  const f = LOOK.frame(W, 304, 2);
  const g = svg('g');
  f.svg.append(g);
  const ticks: Ticks = { leaves: 'any', leaf: 'any', flower: 'any', petals: 'any' };
  const paint = () => {
    const left = new Set(fits(ticks).map((p) => p.id));
    const parts: SVGElement[] = [];
    PLANTS.forEach((p, i) => {
      const cx = 50 + (i % 4) * 100;
      const base = 126 + Math.floor(i / 4) * 150;
      const on = left.has(p.id);
      const grp = svg('g', { opacity: on ? 1 : 0.16 });
      grp.append(...drawPlant(p, cx, base - 10, 0.66));
      if (on) parts.push(svg('rect', { x: cx - 47, y: base - 122, width: 94, height: 145, rx: 6, fill: '#ffffff', opacity: 0.36 }));
      parts.push(grp, ...lines(cx, base + 5, broken(p.name, 11), on ? LOOK.ink : LOOK.soft, { anchor: 'middle' }, 13));
    });
    redraw(g, ...parts);
    f.readout.textContent = left.size === 1
      ? `Only ${PLANTS.find((p) => left.has(p.id))!.name} fits. You could have ticked the features in any order.`
      : left.size === 0
        ? 'Nothing fits: one of the ticks is wrong for every plant here.'
        : `${left.size} plants fit. Tick what you can see, in any order.`;
    if (left.size === 1) t.done();
  };
  const rows = [
    pick(['Leaves: any', 'opposite', 'alternate', 'from the base'], 0, (i) => { ticks.leaves = (['any', 'opposite', 'alternate', 'basal'] as const)[i]; paint(); }),
    pick(['Leaf: any', 'simple', 'compound'], 0, (i) => { ticks.leaf = (['any', 'simple', 'compound'] as const)[i]; paint(); }),
    pick(['Flower: any', 'round', 'two-lipped'], 0, (i) => { ticks.flower = (['any', 'round', 'lipped'] as const)[i]; paint(); }),
    pick(['Petals: any', '4', '5', '6'], 0, (i) => { ticks.petals = (['any', 4, 5, 6] as const)[i]; paint(); }),
  ];
  f.controls.append(...rows.map((r) => r.node));
  paint();
  return f.node;
});
