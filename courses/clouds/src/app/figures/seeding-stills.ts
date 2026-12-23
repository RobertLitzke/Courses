// Stills for Seeds of ice: how scarce natural ice is, the trail of a dry ice
// pellet, and the ways seeding is put to work, over mountains, over a runway
// and in the lines a radar saw over Idaho.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { fbm } from '../clouds/noise';
import { flake, radarImage } from './draw';
import { COL, type FigureFactory } from './kit';
import { along, landform, sheetCloud } from './layer-art';
import { INK, LOOK, NIGHT, bands, blend, type Pt } from './look';
import { RADAR_LAND, radarScale } from './radar-art';
import { airplane, droplet } from './seed-art';
import { bend, earth, flow, gust } from './storm-art';

// What the reader should work out: a cloud has water to spare and almost
// nothing to start ice on, and that changes fast as it gets colder.
export const iceShortageDiagram: FigureFactory = () => {
  const [W, H] = [400, 306];
  const d = LOOK.still(W, H);
  const rng = makeRng(9);
  const [lx, ly, ls] = [12, 40, 104];
  const ice = LOOK.deep(COL.ice);
  const box = blend([0, ly, 0, ly + ls], [[0, '#ffffff', 0.95], [1, '#dbe6f7', 0.95]]);
  // How many ice-starting specks a liter, each step across ten times more.
  const X = (perL: number) => 72 + ((Math.log10(perL) + 4) / 4.4) * 210;
  const rows: [string, number, string][] = [['−5 °C', 1 / 5000, 'one in 5,000 liters'], ['−10 °C', 1 / 250, 'one in 250 liters'], ['−15 °C', 1 / 12, 'one in 12 liters'], ['−20 °C', 1.3, 'about 1 a liter']];
  d.svg.append(
    bands(W, H), box.node,
    svg('rect', { x: lx, y: ly, width: ls, height: ls, rx: 3, fill: box.fill, stroke: INK.ink, 'stroke-width': 1.4 }),
    ...Array.from({ length: 420 }, () => svg('circle', { cx: (lx + 4 + rng() * (ls - 8)).toFixed(1), cy: (ly + 4 + rng() * (ls - 8)).toFixed(1), r: 1.4, fill: COL.dew, opacity: 0.6 })),
    LOOK.ink(lx, 18, 'one liter of cloud:'), LOOK.ink(lx, 33, '100,000 droplets', { color: LOOK.deep(COL.dew) }), LOOK.soft(lx, ly + ls + 15, '(420 drawn)'),
    LOOK.ink(144, 18, '250 liters at −10 °C:'), LOOK.ink(144, 33, 'one speck that can start ice', { color: ice }),
    ...Array.from({ length: 250 }, (_, i) => svg('rect', { x: 144 + (i % 25) * 9.8, y: ly + 2 + Math.floor(i / 25) * 10.2, width: 8, height: 8, rx: 1, fill: '#c9bfe0', opacity: i === 163 ? 0 : 0.9 })),
    svg('rect', { x: 144 + 13 * 9.8 - 2, y: ly + 61.2, width: 12, height: 12, rx: 1.5, fill: COL.ice, stroke: '#ffffff', 'stroke-width': 1.4 }),
    svg('circle', { cx: 144 + 13 * 9.8 + 4, cy: ly + 67, r: 13, fill: 'none', stroke: ice, 'stroke-width': 1.6 }),
    LOOK.ink(12, 184, 'ice-starting specks in a liter, colder and colder'),
    ...[-4, -3, -2, -1, 0].map((p) => line(X(10 ** p), 196, X(10 ** p), 280, INK.ink, 0.8, { opacity: 0.2 })),
    ...rows.flatMap(([t, n, says], i) => {
      const y = 206 + i * 21;
      return [LOOK.ink(60, y + 4, t, { anchor: 'end' }), line(72, y, X(n), y, ice, 2, { opacity: 0.5 }), svg('circle', { cx: X(n), cy: y, r: 5.4, fill: COL.ice, stroke: '#ffffff', 'stroke-width': 1.4 }), LOOK.ink(X(n) + 11, y + 4, says)];
    }),
    LOOK.soft(72, 296, 'each line across is ten times more'),
  );
  return { node: d.node };
};

// What the reader should work out: the pellet itself is not the seed. Its cold
// trail freezes the droplets it passes, and those crystals spread and grow.
export const dryIceDiagram: FigureFactory = () => {
  const [W, H, PX, PY] = [400, 300, 104, 252];
  const d = LOOK.still(W, H, LOOK.dusk);
  const rng = makeRng(3);
  // The oldest part of the trail, highest up, has spread the most.
  const half = (y: number) => 5 + ((PY - y) / (PY - 20)) * 24;
  const left = along(12, PY - 6, (y) => PX - half(y)).map(([y, x]): Pt => [x, y]);
  const right = left.map(([x, y]): Pt => [2 * PX - x, y]);
  const cold = blend([0, 12, 0, PY], [[0, '#8fb4ee', 0.28], [1, '#e8f2ff', 0.75]]);
  const edge = (pts: readonly Pt[]) => svg('polyline', { points: pts.map((p) => p.join(',')).join(' '), fill: 'none', stroke: '#cfe2ff', 'stroke-width': 1.3, 'stroke-dasharray': '4 4' });
  const say = (y: number, lines: string[], color: string) => lines.map((s, i) => LOOK.cream(226, y + i * 15, s, { color }));
  d.svg.append(
    cold.node,
    ...Array.from({ length: 130 }, () => [6 + rng() * 206, 10 + rng() * 280] as const).filter(([x, y]) => y > PY + 12 || Math.abs(x - PX) > half(y) + 9).map(([x, y]) => droplet(x, y, 2.6)),
    svg('path', { d: `M${left.map((p) => p.join(',')).join('L')}L${[...right].reverse().map((p) => p.join(',')).join('L')}Z`, fill: cold.fill }), edge(left), edge(right),
    ...Array.from({ length: 58 }, (_, i) => { const y = 16 + i * 3.9; return flake(PX + (rng() - 0.5) * 1.8 * half(y), y, 1.5 + ((PY - y) / PY) * 2.6, '#ffffff', 1.2); }),
    ...Array.from({ length: 12 }, (_, i) => { const y = 18 + i * 11; const side = i % 2 ? 1 : -1; return flake(PX + side * (half(y) + 9 + rng() * 14), y, 5, NIGHT.rain, 1.7); }),
    svg('rect', { x: PX - 8, y: PY - 7, width: 16, height: 14, rx: 2, fill: '#ffffff', stroke: '#8fb4ee', 'stroke-width': 1.6 }),
    gust(PX - 26, PY - 26, PX - 26, PY + 16, INK.cream, 6, INK.ink),
    ...say(38, ['crystals drift out and', 'grow: hundreds of billions', 'from each gram of dry ice'], NIGHT.rain), line(PX + half(46) + 20, 42, 220, 42, NIGHT.rain, 1.2),
    ...say(118, ['inside the dashed lines,', 'colder than −40 °C:', 'droplets freeze by', 'themselves, and vapor', 'turns straight to ice'], '#ffffff'), line(PX + half(134) - 3, 134, 220, 128, '#ffffff', 1.2),
    ...say(212, ['all around: supercooled', 'droplets at −10 °C'], NIGHT.dew), line(190, 218, 220, 214, NIGHT.dew, 1.2),
    ...say(PY + 4, ['the pellet of dry ice,', '−78 °C'], INK.cream), line(PX + 11, PY, 220, PY, INK.cream, 1.2),
  );
  return { node: d.node };
};

// What the reader should work out: seeding works where the mountain is already
// lifting a supercooled cloud, and only on water that would have blown over.
export const mountainSeedDiagram: FigureFactory = () => {
  const [W, H, SEA] = [400, 292, 246];
  const d = LOOK.still(W, H);
  const ridge = (x: number) => (x < 50 ? SEA - 6 : x < 224 ? SEA - 6 - 128 * (0.5 - 0.5 * Math.cos((Math.PI * (x - 50)) / 174)) : x < 320 ? SEA - 134 + 84 * (0.5 - 0.5 * Math.cos((Math.PI * (x - 224)) / 96)) : SEA - 50);
  const rough = (x: number) => ridge(x) - (fbm(x / 11, 3, 2) - 0.5) * (ridge(x) < SEA - 30 ? 9 : 2);
  const [red, warm] = [LOOK.deep(COL.red), LOOK.deep(COL.parcel)];
  const cloud = sheetCloud(along(104, 292, (x) => Math.min(ridge(x) + 4, 176 - 96 * Math.max(0, Math.sin((Math.PI * (x - 104)) / 188)) ** 0.8 + Math.sin(x / 9) * 2.4)), along(104, 292, (x) => Math.min(178, ridge(x) + 6)), 0.12);
  const smoke = Array.from({ length: 15 }, (_, i) => { const k = i / 14; const x = 98 + k * 86; return svg('circle', { cx: x, cy: ridge(x) - 12 - k * 20, r: 3.4 + k * 8, fill: '#c98f4e', opacity: 0.55 - k * 0.3 }); });
  d.svg.append(
    bands(W, H), cloud,
    ...Array.from({ length: 15 }, (_, i) => { const x = 152 + i * 5; return flake(x, ridge(x) - 8 - ((i * 13) % 22), 3.4, LOOK.deep(COL.ice), 1.3); }),
    landform(along(0, W, rough, 3), H, { high: '#a08cb8', low: '#43366b' }),
    svg('path', { d: `M${along(168, 262, (x) => rough(x) - 0.6, 3).map((p) => p.join(',')).join('L')}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 3.4, 'stroke-linecap': 'round' }),
    ...smoke, svg('path', { d: `M92,${ridge(96) + 2}v-13h9v13Z`, fill: INK.ink }),
    LOOK.ink(12, 196, 'silver iodide'), LOOK.ink(12, 211, 'burner'), line(58, 208, 89, ridge(96) - 5, INK.ink, 1.2),
    airplane('translate(118 50)'), svg('path', { d: 'M100,56Q128,66 150,86T176,104', fill: 'none', stroke: '#c98f4e', 'stroke-width': 3, 'stroke-dasharray': '2 6', 'stroke-linecap': 'round' }),
    LOOK.ink(146, 46, 'or an airplane, from above'),
    flow(bend([4, 176], [60, 176], [96, 146]), COL.parcel, 8), LOOK.ink(12, 142, 'wind: moist', { color: warm }), LOOK.ink(12, 157, 'Pacific air', { color: warm }),
    LOOK.ink(214, 74, 'supercooled cloud', { anchor: 'middle' }),
    LOOK.cream(148, 224, 'seeded: more of its water'), LOOK.cream(148, 239, 'falls as snow on the slopes'),
    flow(bend([262, 112], [312, 116], [338, 166]), COL.red, 7), LOOK.ink(290, 92, 'unseeded water', { color: red }), LOOK.ink(290, 107, 'crosses the crest', { color: red }), LOOK.ink(334, 126, 'and dries', { color: red }),
    LOOK.cream(388, 262, 'the dry side:', { anchor: 'end' }), LOOK.cream(388, 277, 'Columbia Basin', { anchor: 'end' }), LOOK.pale(12, 277, 'west'),
  );
  return { node: d.node };
};

// What the reader should work out: fog below freezing can be snowed out in one
// place, and only for a while; warm fog cannot.
export const fogHoleDiagram: FigureFactory = () => {
  const [W, H, GROUND] = [400, 252, 200];
  const d = LOOK.still(W, H);
  const lump = (x: number) => Math.sin(x / 15) * 3 + Math.sin(x / 7.3) * 1.6;
  const bank = (x0: number, x1: number, open: number) => sheetCloud(along(x0, x1, (x) => { const k = Math.min(1, Math.abs(x - open) / 34); return GROUND - 6 - 76 * Math.sqrt(Math.max(0, 1 - (1 - k) ** 2)) + lump(x) * k; }, 4), along(x0, x1, () => GROUND + 6), 0.3, 0.96);
  d.svg.append(
    bands(W, GROUND), earth(W, GROUND, H),
    svg('path', { d: `M118,${GROUND + 24}L140,${GROUND + 5}H272L294,${GROUND + 24}Z`, fill: '#2a2350' }),
    line(138, GROUND + 14, 276, GROUND + 14, INK.cream, 2.4, { 'stroke-dasharray': '13 11' }),
    ...[0, 1, 2, 3].map((i) => svg('path', { d: `M${134 + i * 5},${GROUND + 22}l3,-4`, stroke: INK.cream, 'stroke-width': 1.6 })),
    bank(-6, 138, 138), bank(272, 408, 272),
    ...Array.from({ length: 24 }, (_, i) => flake(152 + (i % 8) * 15 + ((i * 7) % 6), 132 + Math.floor(i / 8) * 21 + ((i * 5) % 9), 3.4, LOOK.deep(COL.ice), 1.3)),
    airplane('translate(292 66)'), line(134, 68, 264, 68, INK.ink, 1.4, { 'stroke-dasharray': '4 4' }),
    ...Array.from({ length: 9 }, (_, i) => svg('rect', { x: 134 + i * 15, y: 98 - i * 2.4 + ((i * 7) % 8), width: 4, height: 4, fill: '#ffffff', stroke: INK.ink, 'stroke-width': 0.8 })),
    LOOK.ink(134, 46, 'dry ice dropped along the runway'),
    LOOK.ink(12, 152, 'supercooled'), LOOK.ink(12, 167, 'fog, −7 °C'),
    LOOK.ink(212, 118, 'a clear hole for an hour or so', { anchor: 'middle' }),
    LOOK.ink(306, 160, 'fog', {}), LOOK.cream(206, GROUND + 43, 'the runway', { anchor: 'middle' }),
    LOOK.ink(12, 20, 'Fog warmer than 0 °C: no effect at all.'),
  );
  return { node: d.node };
};

// What the reader should work out: natural snow does not fall in straight
// lines. The lines are the airplane's legs, carried downwind one after another.
export const seedLinesDiagram: FigureFactory = () => {
  const [W, H, MAPH, LEG] = [400, 284, 228, 44];
  const d = LOOK.still(W, H);
  const lines = [{ x: 330, w: 9 }, { x: 246, w: 7 }, { x: 162, w: 5 }];
  const echo = (x: number, y: number) => {
    const n = fbm(x / 26 + 20, y / 26, 3);
    let v = n > 0.56 ? 6 + (n - 0.56) * 40 : -Infinity;
    for (const l of lines) {
      const cx = l.x + (fbm(3, y / 40 + l.x) - 0.5) * 24;
      const k = Math.exp(-(((x - cx) / l.w) ** 2));
      if (y > 30 && y < MAPH - 34 && k > 0.2) v = Math.max(v, 16 + 14 * k + (fbm(x / 5, y / 5) - 0.5) * 6);
    }
    return v;
  };
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: W, height: MAPH, fill: RADAR_LAND }), radarImage(0, 0, W, MAPH, 3, echo),
    line(LEG, 44, LEG, MAPH - 30, INK.ink, 1.8, { 'stroke-dasharray': '6 5' }), airplane(`translate(${LEG} 100) rotate(-90) scale(.8)`),
    LOOK.ink(8, 17, 'the airplane’s'), LOOK.ink(8, 32, 'seeding line'),
    gust(LEG + 24, 128, LEG + 92, 128, LOOK.deep(COL.env), 8), LOOK.ink(LEG + 26, 116, 'wind', { color: LOOK.deep(COL.env) }),
    ...lines.map((l, k) => LOOK.ink(l.x, 22, ['first leg', 'second', 'third'][k], { anchor: 'middle' })),
    LOOK.ink(246, MAPH - 12, 'lines of snow, carried downwind', { anchor: 'middle' }),
    earth(W, MAPH, H), radarScale(12, MAPH + 21, 376),
  );
  return { node: d.node };
};
