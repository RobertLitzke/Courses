// Lesson 14, The foolish seedling: tall and semi-dwarf wheat given more and
// more fertiliser, with a summer storm; and two kinds of dwarf, one that
// makes too little gibberellin and one that can't respond to it.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { pea, wheat } from './crops';
import { COL, figure, guessFirst, slider, toggles } from './kit';
import { INK, LOOK } from './look';
import { plot, soil } from './plate';

const W = 400;

export type Wheat = 'tall' | 'semi';

/**
 * A wheat field given `n` kg of nitrogen fertiliser a hectare: its height
 * (cm), the grain it could make (tonnes a hectare), the share flattened by a
 * summer storm, and the grain harvested. Fertiliser makes heavier heads and
 * taller straw; a tall stalk with a heavy head is a long lever, and falls.
 * Semi-dwarfs put less into straw and more into grain.
 */
export function field(kind: Wheat, n: number, storm: boolean): { height: number; potential: number; lodged: number; grain: number } {
  const grow = 2 + 6 * (1 - Math.exp(-n / 80));
  const potential = kind === 'tall' ? 0.8 * grow : grow;
  const height = kind === 'tall' ? 120 + 0.15 * n : 80 + 0.05 * n;
  const lodged = storm ? Math.min(1, Math.max(0, (height * potential - 700) / 300)) : 0;
  return { height, potential, lodged, grain: potential * (1 - 0.6 * lodged) };
}

/** What the reader should work out: fertilizer makes tall straw longer and top-heavy, so past a point a storm takes more grain than the fertilizer gave; short straw stands. */
export const lodgingFigure = figure(['lodge'], (_ctx, t) => {
  const f = LOOK.frame(W, 340, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let n = 40;
  let storm = true;
  let sawTallDown = false;
  let sawSemiHigh = false;
  /** The fertilizer levels tried so far: the curves are drawn as far as the reader has been. */
  const tried = { from: 40, to: 40 };
  const a = axes(LOOK, { x: 44, y: 224, w: 262, h: 72, across: { from: 0, to: 200, marks: [0, 50, 100, 150, [200, '200 kg']] }, up: { from: 0, to: 8, marks: [0, 4, 8] } });
  const paint = () => {
    const shown = open();
    if (shown) Object.assign(tried, { from: Math.min(tried.from, n), to: Math.max(tried.to, n) });
    const ground = 178;
    const rows = Array.from({ length: Math.round((tried.to - tried.from) / 5) + 1 }, (_, i) => tried.from + i * 5);
    const now = { tall: field('tall', n, storm), semi: field('semi', n, storm) };
    redraw(g,
      ...soil(4, ground, 392, 14),
      ...(['tall', 'semi'] as const).flatMap((kind, i) => {
        const r = shown ? now[kind] : field(kind, 0, false);
        const x0 = 12 + i * 212;
        return [
          ink(x0, 20, kind === 'tall' ? 'Tall wheat' : 'Semi-dwarf wheat', { color: deep(kind === 'tall' ? COL.autumn : COL.leaf) }),
          ...(shown ? [soft(x0, 36, `${Math.round(r.height)} cm, ${Math.round(r.lodged * 100)}% flattened`), ink(x0, 52, `${r.grain.toFixed(1)} tonnes a hectare`)] : [soft(x0, 36, 'before any fertilizer')]),
          ...wheat(Array.from({ length: 10 }, (_, k) => ({ x: x0 + 6 + k * (i ? 15.5 : 14), y: ground + 1, h: r.height * 0.66, head: 0.6 + r.potential * 0.1, lean: 3, down: ((k * 7) % 10) / 10 < r.lodged }))),
        ];
      }),
      svg('path', { d: `M215,60 V${ground}`, stroke: INK, 'stroke-width': 0.8, opacity: 0.25 }),
      ink(12, 212, 'Grain, tonnes a hectare'), soft(388, 212, shown && storm ? 'after a summer storm' : '', { anchor: 'end' }),
      ...a.ground, soft(306, 330, 'nitrogen fertilizer a hectare', { anchor: 'end' }),
      ...(shown ? [
        ...(['tall', 'semi'] as const).flatMap((kind) => [...(rows.length > 1 ? plot(a, rows.map((v) => [v, field(kind, v, storm).grain] as const), kind === 'tall' ? COL.autumn : COL.leaf) : []), a.dot(n, now[kind].grain, kind === 'tall' ? COL.autumn : COL.leaf, 5)]),
        ink(314, a.Y(now.semi.grain) + 4, 'semi-dwarf', { color: deep(COL.leaf) }), ink(314, a.Y(now.tall.grain) + (now.semi.grain - now.tall.grain < 1.4 ? 14 : 4), 'tall', { color: deep(COL.autumn) }),
      ] : [soft(175, 264, 'guess first', { anchor: 'middle' })]),
    );
    if (!shown) return;
    const tall = field('tall', n, storm);
    const semi = field('semi', n, storm);
    if (storm && tall.lodged > 0.3) sawTallDown = true;
    if (storm && n >= 150 && semi.lodged < 0.05) sawSemiHigh = true;
    f.readout.textContent = !storm
      ? `No storm, nothing falls. The semi-dwarf still gives more grain, ${semi.grain.toFixed(1)} t against ${tall.grain.toFixed(1)} t, because less of what it makes goes into straw.`
      : tall.lodged > 0.3
        ? `More fertilizer made taller straw and heavier heads, and the storm laid ${Math.round(tall.lodged * 100)}% of the tall wheat flat, where its grain rots or can’t be harvested. The short straw holds its heads up: ${semi.grain.toFixed(1)} t against ${tall.grain.toFixed(1)} t.`
        : `At this much fertilizer the tall wheat still stands. Add more and see what the storm does.`;
    if (sawTallDown && sawSemiHigh) t.done();
  };
  const ns = slider('Nitrogen fertiliser', 0, 200, 10, n, (v) => `${v} kg/ha`, (v) => { n = v; paint(); }, 'nitrogen');
  const st = toggles(['Summer storm'], [true], (on) => { storm = on[0]; paint(); });
  f.controls.append(ns.node, st.node);
  const open = guessFirst(t, f, {
    ask: 'Two wheat fields, one tall and one semi-dwarf, are given lots of fertiliser, and a summer storm comes. Which gives more grain?',
    options: ['The tall wheat', 'The semi-dwarf', 'About the same'],
    answer: 1,
    reveal: 'done',
    sliders: [ns],
    buttons: st.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Two kinds of dwarf ----------------------------------------------------------------------------------

export type Plant = 'pea' | 'dwarfPea' | 'dwarfWheat';

/** Height (as a share of a normal plant's) with and without gibberellin sprayed on. */
export function sprayed(p: Plant, ga: boolean): number {
  if (p === 'pea') return ga ? 1.2 : 1;
  if (p === 'dwarfPea') return ga ? 1.15 : 0.35;
  return 0.65; // Norin 10's gene: the plant can't respond to the hormone, so spraying does nothing.
}

const PLANTS: { id: Plant; name: string; why: string }[] = [
  { id: 'pea', name: 'Tall pea', why: 'makes gibberellin' },
  { id: 'dwarfPea', name: 'Mendel’s short pea', why: 'makes too little' },
  { id: 'dwarfWheat', name: 'Semi-dwarf wheat', why: 'can’t respond to it' },
];

/** What the reader should work out: the same short height can have two causes, and spraying tells them apart: one plant lacks the signal, the other is deaf to it. */
export const dwarfsFigure = figure(['spray'], (_ctx, t) => {
  const f = LOOK.frame(W, 326, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let ga = false;
  /** How far the plants have grown since the spray, 0 to 1. */
  let k = 1;
  const paint = () => {
    const [ground, full] = [232, 152];
    const hormone = deep(COL.hormone);
    redraw(g,
      ink(12, 21, ga ? 'Sprayed with gibberellin' : 'Three plants, not yet sprayed', ga ? { color: hormone } : {}), ...(ga ? [soft(388, 21, 'dashed: height before', { anchor: 'end' })] : []),
      ...soil(4, ground, 392, 14),
      ...PLANTS.flatMap((p, i) => {
        const x = 68 + i * 132;
        const [was, will] = [sprayed(p.id, false), sprayed(p.id, true)];
        const share = ga ? was + (will - was) * k : was;
        const h = full * share;
        return [
          ...(p.id === 'dwarfWheat' ? wheat([-16, -6, 5, 15].map((dx, j) => ({ x: x + dx, y: ground, h: h - 8 - (j % 2) * 5, head: 1.15, lean: dx * 0.25 }))) : pea(x, ground, h, { nodes: 6, size: 11 + share * 6, grown: share > 0.6 })),
          ...(ga ? [
            svg('path', { d: `M${x - 48},${ground - was * full} h96`, stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }),
            ...[-34, -20, 24, 38].map((dx, j) => svg('path', { d: `M${x + dx},${52 + (j % 2) * 12} q-4,6 0,8 q4,-2 0,-8 Z`, fill: COL.hormone, stroke: INK, 'stroke-width': 0.8 })),
          ] : []),
          ink(x, 264, p.name.replace('Mendel’s short pea', 'Mendel’s pea').replace('Semi-dwarf', 'Dwarf'), { anchor: 'middle' }),
          soft(x, 280, ['makes gibberellin', 'makes too little', 'makes plenty'][i], { anchor: 'middle', ...(i === 1 ? { color: hormone } : {}) }), soft(x, 295, ['its cells answer it', 'its cells answer it', 'its cells ignore it'][i], { anchor: 'middle', ...(i === 2 ? { color: hormone } : {}) }),
          ink(x, 316, `${Math.round(share * 100)}% of normal`, { anchor: 'middle' }),
        ];
      }),
    );
    f.readout.textContent = ga
      ? 'The short pea shoots up to full height: it was only short of the hormone. The wheat stays short: its stems get the signal but its cells don’t act on it.'
      : 'Two dwarfs, both short because of one changed gene. Spray them with gibberellin.';
    if (ga) t.done();
  };
  const grow = glide((x) => { k = x; paint(); }, 0.9);
  const sp = toggles(['Spray with gibberellin'], [false], (on) => { ga = on[0]; grow(); });
  f.controls.append(sp.node);
  paint();
  return f.node;
});
