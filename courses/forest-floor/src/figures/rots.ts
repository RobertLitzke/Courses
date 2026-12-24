// Lesson 1, What the rots leave behind: a wooden post in garden soil, rotting
// where its wood is both wet and aired, and a still of the three rots side by
// side with what each leaves.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { mix, wander } from '../../../../models/diagram-art/src/paint';
import { COL, figure, guessFirst, pick, slider } from './kit';
import { EARTH, grit, LOOK, torn } from './look';

const W = 400;

/** The soils a post can stand in: how deep air gets into each (cm). */
export const SOILS = [
  { name: 'Sandy', air: 45, wick: 2 },
  { name: 'Loam', air: 25, wick: 3 },
  { name: 'Clay', air: 10, wick: 4 },
] as const;

/**
 * Water in the wood, as a share of its dry weight, at `z` cm from the soil
 * line (up is positive). Above ground the post dries between rains except
 * where it wicks water up from the soil; below ground it is as wet as the soil.
 */
export function moisture(z: number, soil: number): number {
  const dry = 0.16;
  const wet = 0.7;
  if (z >= 0) return dry + (wet - dry) * Math.exp(-z / SOILS[soil].wick);
  return wet;
}

/** Oxygen in the soil at `z` cm (negative is down), as a share of the air's, with the water table `table` cm down. */
export function oxygen(z: number, soil: number, table: number): number {
  if (z >= 0) return 1;
  if (-z >= table) return 0;
  return Math.exp(z / SOILS[soil].air) * Math.min(1, (table + z) / 8);
}

/**
 * How fast the post rots at `z` cm, 0 to 1. Wood-rotting fungi need the wood
 * wetter than about 25 to 30% of its dry weight (the fiber saturation point)
 * and air to breathe.
 */
export function rotRate(z: number, soil: number, table: number): number {
  const m = moisture(z, soil);
  const water = Math.max(0, Math.min(1, (m - 0.26) / 0.3));
  return water * oxygen(z, soil, table);
}

/** The depth (cm, negative is down) where the post rots fastest. */
export function worst(soil: number, table: number): number {
  let best = 0;
  let at = 0;
  for (let z = 60; z >= -80; z -= 1) {
    const r = rotRate(z, soil, table);
    if (r > best) { best = r; at = z; }
  }
  return at;
}

/** What the reader should work out: rot needs water and air together, and the two overlap only near the soil line. The post is thinned by how fast each part rots, so it rots through where both are found. */
export const postFigure = figure(['line'], (_ctx, t) => {
  const [H, ground, PX] = [292, 116, 2]; // PX: drawing units per cm
  const f = LOOK.frame(W, H, 4);
  const { ink, soft, deep } = LOOK;
  let soil = 1;
  let table = 120;
  const tried = new Set<number>();
  const Y = (z: number) => ground - z * PX;
  const [zTop, zFoot] = [40, -80];
  // One face of soil for each kind, drawn once: sand as stones, clay as flecks.
  const faces = [[1, 0.1], [0.4, 0.5], [0.06, 1.1]].map(([sand, fine], i) => svg('g', {},
    svg('path', { d: torn(-6, ground + 4, 168, H - ground + 8, 9, 2.5), fill: EARTH.dark, opacity: 0.5 }),
    svg('path', { d: torn(-6, ground, 166, H - ground + 8, 9, 2.5), fill: [EARTH.pale, EARTH.mid, '#8d6047'][i] }),
    grit(0, ground, 158, H - ground, sand, fine, 21 + i)));
  const g = svg('g');
  f.svg.append(...faces, g);
  const [X0, WP] = [212, 150];
  const depths = (from: number, to: number) => Array.from({ length: Math.round((from - to) / 1) + 1 }, (_, i) => from - i);
  const wave = wander(4, 9);

  const paint = () => {
    // Until the reader has guessed, the post is drawn whole and the lines are left out.
    const shown = open();
    faces.forEach((n, i) => n.setAttribute('display', i === soil ? '' : 'none'));
    const rate = (z: number) => rotRate(z, soil, table);
    // The post, eaten away in proportion to how fast it rots there.
    const half = (z: number, side: number) => 20 * (1 - (shown ? 0.74 * rate(z) : 0)) + (shown ? wave(z * 2 + side * 300) * 2.2 * rate(z) : 0);
    const zs = depths(zTop, zFoot);
    const [cx, wt] = [82, Y(-table)];
    const outline = `M${zs.map((z) => `${(cx - half(z, 0)).toFixed(1)},${Y(z)}`).join('L')}L${[...zs].reverse().map((z) => `${(cx + half(z, 1)).toFixed(1)},${Y(z)}`).join('L')}Z`;
    const curve = (fn: (z: number) => number, color: string, fill = 0) => {
      const pts = zs.map((z) => `${(X0 + WP * Math.min(1, fn(z))).toFixed(1)},${Y(z)}`).join('L');
      return svg('g', {}, ...(fill ? [svg('path', { d: `M${X0},${Y(zTop)}L${pts}L${X0},${Y(zFoot)}Z`, fill: color, opacity: fill })] : []), svg('path', { d: `M${pts}`, fill: 'none', stroke: color, 'stroke-width': 2.8, 'stroke-linejoin': 'round' }));
    };
    redraw(g,
      ...(wt < H ? [
        svg('path', { d: `M0,${wt}H160V${H}H0Z`, fill: COL.water, opacity: 0.5 }), svg('path', { d: `M0,${wt}H160M${X0},${wt}H400`, stroke: deep(COL.water), 'stroke-width': 1.6, 'stroke-dasharray': '6 4' }),
      ] : []),
      ...(shown ? [svg('rect', { x: cx - 20, y: Y(zTop), width: 40, height: (zTop - zFoot) * PX, fill: 'none', stroke: COL.ink, 'stroke-width': 1.1, 'stroke-dasharray': '3 3' })] : []),
      svg('path', { d: outline, fill: '#d2a468', stroke: '#4a2f1b', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }),
      // Its grain, and the rotten wood dark along it.
      ...[-0.5, 0, 0.5].map((k) => svg('path', { d: `M${zs.map((z) => `${(cx + k * half(z, 0)).toFixed(1)},${Y(z)}`).join('L')}`, fill: 'none', stroke: '#8a5f34', 'stroke-width': 1, opacity: 0.6 })),
      ...(shown ? depths(zTop, zFoot + 2).filter((z) => z % 2 === 0 && rate(z) > 0.04).map((z) => svg('rect', { x: cx - half(z, 0) + 0.7, y: Y(z), width: half(z, 0) + half(z, 1) - 1.4, height: 2 * PX + 0.4, fill: mix('#7a4522', '#40210f', rate(z)), opacity: (0.85 * rate(z)).toFixed(2) })) : []),
      // Heights and depths, shared by the post and the lines.
      ...[40, 20, 0, -20, -40, -60, -80].flatMap((z) => [
        svg('path', { d: `M${X0},${Y(z)}H${X0 + WP}`, stroke: COL.ink, 'stroke-width': z ? 0.8 : 1.6, opacity: z ? 0.16 : 0.8 }),
        soft(X0 - 6, Y(z) + 4, z ? `${Math.abs(z)} cm` : 'soil line', { anchor: 'end' }),
      ]),
      ...(shown ? [
        curve(rate, COL.cap, 0.55),
        curve((z) => moisture(z, soil) / 0.8, COL.water),
        curve((z) => oxygen(z, soil, table), '#7d8472'),
        ink(X0, 18, 'water in the wood', { color: deep(COL.water) }),
        ink(X0 + WP, 18, 'air', { anchor: 'middle', color: '#5b6152' }),
        ...(rate(-6) > 0.25 ? [ink(X0 + 8, Y(-7), 'rot', { color: '#4a2412' })] : []),
      ] : []),
      ...(wt < H ? [ink(334, wt + 15, 'water table', { anchor: 'end', color: deep(COL.water), edge: LOOK.paper[1] })] : []),
      ink(12, 18, SOILS[soil].name + ' soil'),
      ...(shown ? [soft(85, 18, 'dashed: when new')] : []),
    );
    if (!shown) return;
    tried.add(soil);
    const w = worst(soil, table);
    f.readout.textContent = w >= -2
      ? `The post rots fastest right at the soil line, where it is wet enough for fungi and the soil still holds air. ${soil === 0 ? 'In sand, air reaches deeper, so the rot band runs further down.' : ''}`
      : `The rot band sits about ${-w} cm down, the deepest the soil's air reaches before the wood is too short of oxygen.`;
    if (table < 40) f.readout.textContent = 'With the water table high, the buried wood sits in waterlogged soil with no air. It hardly rots below the water; the band is squeezed up to the soil line.';
    if (tried.size >= 2) t.done();
  };
  const sp = pick(SOILS.map((s) => s.name), soil, (i) => { soil = i; paint(); });
  const ts = slider('Water table', 20, 120, 5, table, (v) => `${v} cm down`, (v) => { table = v; paint(); }, 'water');
  f.controls.append(sp.node, ts.node);
  const open = guessFirst(t, f, {
    ask: 'A wooden post stands in a garden bed for ten years. Where does it rot through first?',
    options: ['At the top, in the rain', 'Just at the soil line', 'At its buried foot'],
    answer: 1,
    sliders: [ts],
    buttons: sp.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- The three rots, side by side (still) ------------------------------------------------------------

/** What each rot leaves, for the still and the text. */
export const ROTS = [
  { name: 'White rot', who: 'club fungi, mostly on broadleaf wood', left: 'pale, stringy fibers, then almost nothing', fill: '#e9dcbc' },
  { name: 'Brown rot', who: 'club fungi, mostly on conifer wood', left: 'brown cubes of altered lignin that last', fill: '#8a5a32' },
  { name: 'Soft rot', who: 'sac fungi, in wood too wet or treated for the others', left: 'a soft skin over sound wood', fill: '#b79a72' },
] as const;

/** What the reader should see: the three rots told apart by what each leaves. A piece of wood for each, broken open. */
export const rotsStill = () => {
  const [row, H] = [94, 296];
  const s = LOOK.still(W, H, LOOK.dusk);
  const { cream, pale } = LOOK;
  const [w, h] = [128, 74];
  // White rot: the wood comes apart in pale strings.
  const strings = () => {
    const wob = wander(5, 8);
    return Array.from({ length: 15 }, (_, k) => {
      const y = 4 + k * 4.7;
      const [a, b] = [wob(k * 40) * 9, wob(k * 40 + 600) * 14];
      const d = `M${8 + a},${y} C${40},${y + wob(k * 17) * 5} ${80},${y + wob(k * 23 + 90) * 7} ${w - 12 + b},${y + wob(k * 31) * 5}`;
      return svg('g', { fill: 'none', 'stroke-linecap': 'round' }, svg('path', { d, stroke: '#8d7a55', 'stroke-width': 4.6 }), svg('path', { d, stroke: k % 3 ? '#ecdfbe' : '#fffaf0', 'stroke-width': 3 }));
    });
  };
  // Brown rot: cubes, cracked apart along and across the grain.
  const cubes = () => Array.from({ length: 15 }, (_, k) => {
    const [i, j] = [k % 5, Math.floor(k / 5)];
    const jig = wander(12, 5);
    const [x, y] = [3 + i * 25 + jig(k * 9) * 1.6 + (i === 4 && j === 0 ? 5 : 0), 2 + j * 24 + jig(k * 13 + 50) * 1.6 - (i === 4 && j === 0 ? 3 : 0)];
    return svg('g', { transform: `rotate(${(jig(k * 7) * 4).toFixed(1)} ${x + 11} ${y + 11})` },
      svg('path', { d: `M${x},${y + 4}l4,-4h18l-3,4z`, fill: '#b67a45' }), svg('path', { d: `M${x + 19},${y + 4}l3,-4v17l-3,4z`, fill: '#4d2c16' }),
      svg('rect', { x, y: y + 4, width: 19, height: 17, fill: '#87532b' }), svg('path', { d: `M${x + 2},${y + 10}h14M${x + 4},${y + 15}h13`, stroke: '#5c3517', 'stroke-width': 1 }));
  });
  // Soft rot: sound wood inside a dark, pitted skin.
  const skin = () => [
    svg('path', { d: torn(0, 0, w, h, 31, 2.4), fill: '#6d6052' }),
    ...Array.from({ length: 46 }, (_, k) => { const p = k / 46; const [x, y] = p < 0.33 ? [6 + p * 3 * 116, 6] : p < 0.5 ? [w - 7, 8 + (p - 0.33) * 350] : p < 0.83 ? [w - 8 - (p - 0.5) * 350, h - 6] : [7, h - 8 - (p - 0.83) * 340]; return svg('ellipse', { cx: x, cy: y + (k % 2) * 2, rx: 2.6, ry: 1.3, fill: '#2f241d' }); }),
    svg('path', { d: torn(13, 13, w - 26, h - 26, 33, 1.6), fill: '#d2a468' }),
    ...[0, 1, 2, 3].map((k) => svg('path', { d: `M18,${22 + k * 10}C50,${19 + k * 10} 80,${26 + k * 10} ${w - 18},${22 + k * 10}`, stroke: '#a06f3c', 'stroke-width': 1.1, fill: 'none' })),
  ];
  const lines = [
    [['club fungi, mostly on', 'broadleaf wood'], ['leaves pale, stringy fibers,', 'then almost nothing']],
    [['club fungi, mostly on', 'conifer wood'], ['leaves brown cubes of', 'altered lignin that last']],
    [['sac fungi, in wood too wet', 'or treated for the others'], ['leaves a soft skin over', 'sound wood']],
  ];
  [strings, cubes, skin].forEach((draw, i) => {
    const y = 14 + i * row;
    s.svg.append(svg('g', { transform: `translate(14 ${y})` }, ...draw()),
      cream(162, y + 14, ROTS[i].name, { as: 'title' }),
      ...lines[i][0].map((l, k) => pale(162, y + 31 + k * 14, l)),
      ...lines[i][1].map((l, k) => cream(162, y + 61 + k * 14, l, { color: ['#fff3d0', '#eab582', '#e3cfa6'][i] })));
  });
  return { node: s.node };
};
