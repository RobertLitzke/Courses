// Lesson 17, Plants without leaves: the life cycles of a moss, a fern and a
// pine, with their two generations drawn to scale; and a moss and a lettuce
// leaf dried out in the sun and then rained on.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { blend } from '../../../../models/diagram-art/src/tone';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, guessFirst, pick, player, slider } from './kit';
import { cell, INK, LOOK } from './look';
import { bar, blade, leaf, lines, plot, shape, soil, stem } from './plate';

const W = 400;

export type Group = 'moss' | 'fern' | 'pine';

/** The two generations of each group: what the reader sees of each, how big, and which lives on which. */
export const CYCLES: Record<Group, { name: string; spore: string; gamete: string; big: 'spore' | 'gamete'; water: boolean; says: string }> = {
  moss: {
    name: 'Moss',
    spore: 'a stalk and capsule, a few cm, living on the green moss',
    gamete: 'the green moss itself, making eggs and swimming sperm',
    big: 'gamete',
    water: true,
    says: 'In a moss the green plant you see is the egg-and-sperm generation. The spore generation is the brown stalk and capsule growing out of it, fed by it. Sperm swim to the eggs through rain or dew.',
  },
  fern: {
    name: 'Fern',
    spore: 'the fern itself, with brown spore dots under its fronds',
    gamete: 'a green heart a few millimeters across, on damp ground',
    big: 'spore',
    water: true,
    says: 'In a fern the plant you see is the spore generation. Each spore grows into a separate tiny green heart on the ground, which makes eggs and sperm; the sperm swim to the eggs in a film of water, and the new fern grows from the heart.',
  },
  pine: {
    name: 'Pine',
    spore: 'the tree',
    gamete: 'a pollen grain, and a few cells inside a cone scale',
    big: 'spore',
    water: false,
    says: 'In a pine the egg-and-sperm generation has shrunk to a pollen grain and a speck of tissue in the cone. Pollen travels on the wind, so no swimming is needed; the fertilized egg becomes a seed. From pollen landing to ripe seed takes about two years.',
  },
};

/** The spore generation of each, about (98, 160). */
function spores(which: Group): SVGElement[] {
  const [x, y] = [98, 160];
  if (which === 'moss') return [
    ...[-7, 9].flatMap((d) => [...stem([[x + d * 0.3, y + 42], [x + d, y + 8], [x + d * 1.3, y - 26]], 2.6, 1.8, '#b0703a', 0.9, 1), ...shape(blade(x + d * 1.3, y - 24, 23, 10, d < 0 ? -108 : -66, 0.55, true), '#b0703a', 0.75, 1.3)]),
    ...[-14, -7, 0, 7, 14].flatMap((d) => leaf(x + d, y + 48, 12, 5, -90 + d * 3, { alpha: 0.35, w: 0.7 })),
  ];
  if (which === 'fern') return [-58, -18, 24].flatMap((lean, k) => {
    const mid = Array.from({ length: 12 }, (_, i): P => { const u = i / 11; return [x + lean * u * (0.6 + 0.6 * u), y + 66 - (128 - k * 6) * u + 26 * u ** 4 * Math.abs(lean) / 40]; });
    return [...stem(mid, 3, 1.4, COL.leaf, 0.8, 1), ...mid.slice(2).flatMap(([px, py], i) => [-1, 1].flatMap((d) => leaf(px, py, 21 * Math.sin(Math.PI * (0.22 + i * 0.075)), 6.5, -90 + lean * 0.5 + d * 68, { alpha: 0.6, w: 0.9 })))];
  });
  return [
    ...stem([[x, y + 70], [x, y + 30], [x, y - 60]], 11, 3, COL.wood, 0.75, 1.5),
    ...Array.from({ length: 7 }, (_, i) => { const yy = y + 34 - i * 15; const w = 50 - i * 5.6; return shape([[x, yy - 20], [x, yy - 20], [x + w * 0.6, yy - 7], [x + w, yy + 4], [x + w, yy + 4], [x + w * 0.4, yy + 1], [x, yy + 5], [x - w * 0.4, yy + 1], [x - w, yy + 4], [x - w, yy + 4], [x - w * 0.6, yy - 7]], COL.leaf, 0.5, 1.4); }).flat(),
  ];
}
/** The egg-and-sperm generation of each, about (302, 160). */
function gametes(which: Group): SVGElement[] {
  const [x, y] = [302, 160];
  if (which === 'moss') return [-46, -31, -16, 0, 15, 30, 45].flatMap((d, i) => {
    const h = 62 - Math.abs(d) * 0.5 + (i % 2) * 8;
    const mid = Array.from({ length: 7 }, (_, k): P => [x + d + (d * 0.18 * k) / 6, y + 58 - (h * k) / 6]);
    return [...stem(mid, 3, 2, COL.leaf, 0.7, 0.9), ...mid.slice(1).flatMap(([px, py]) => [-1, 1].flatMap((s) => leaf(px, py, 13, 5, -90 + s * 48, { alpha: 0.6, w: 0.8 })))];
  });
  if (which === 'fern') return [
    ...shape([[x, y + 8], [x - 13, y - 5], [x - 19, y + 8], [x - 10, y + 23], [x, y + 31], [x, y + 31], [x + 10, y + 23], [x + 19, y + 8], [x + 13, y - 5]], COL.leaf, 0.5, 1.5),
    ...[-4, 0, 4].map((d) => svg('path', { d: `M${x + d},${y + 27} v${9 - Math.abs(d)}`, stroke: INK, 'stroke-width': 0.8 })),
  ];
  return [
    // A pollen grain with its two air sacs, and a cone scale with a speck of tissue in its seed-to-be.
    ...shape(cell(x - 34, y + 2, 11, 11, 2, 0), COL.light, 0.9, 1.1), ...shape(cell(x - 42, y - 4, 10, 10, 3, 0), COL.light, 0.45, 1), ...shape(cell(x - 26, y - 4, 10, 10, 4, 0), COL.light, 0.45, 1),
    ...shape([[x + 20, y + 24], [x + 20, y + 24], [x + 22, y + 2], [x + 14, y - 14], [x + 34, y - 20], [x + 54, y - 14], [x + 46, y + 2], [x + 46, y + 24], [x + 46, y + 24]], COL.wood, 0.45, 1.4), ...shape(cell(x + 34, y + 10, 13, 17, 5, 0), '#f0e2b8', 0.9, 1.1), svg('circle', { cx: x + 34, cy: y + 12, r: 2.6, fill: '#a8822e', stroke: INK, 'stroke-width': 0.7 }),
  ];
}

/** What the reader should work out: every land plant alternates two generations, the one you see is a different one in moss and fern, and the pine's no longer needs water. */
export const cycleFigure = figure(['all'], (_ctx, t) => {
  const f = LOOK.frame(W, 304, 5);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let which: Group = 'moss';
  const seen = new Set<Group>();
  const paint = () => {
    const c = CYCLES[which];
    const left = c.big === 'spore';
    const says: Record<Group, [string[], string[]]> = {
      moss: [['a stalk and capsule, a few cm,', 'living on the green moss'], ['the green moss itself']],
      fern: [['the fern itself, with brown', 'spore dots under its fronds'], ['a green heart, a few mm wide', 'on damp ground']],
      pine: [['the tree'], ['a pollen grain, and a few', 'cells inside a cone scale']],
    };
    const arrow = (d: string, color: string) => svg('path', { d, stroke: color, 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    const wet = c.water ? deep(COL.water) : INK;
    redraw(g,
      svg('rect', { x: left ? 6 : 206, y: 62, width: 188, height: 178, rx: 10, fill: COL.leaf, opacity: 0.14 }),
      ink(12, 20, 'Spore generation', { color: deep(COL.leaf) }), ...lines(12, 36, says[which][0]),
      ink(388, 20, 'Egg-and-sperm generation', { anchor: 'end', color: deep(COL.sugar) }), ...lines(388, 36, says[which][1], soft, { anchor: 'end' }),
      ...spores(which), ...gametes(which),
      ink(left ? 98 : 302, 78, 'the plant you see', { anchor: 'middle' }),
      // Round the cycle: spores one way, sperm or pollen and then the young plant the other.
      arrow('M168,122 Q200,108 232,122 m-9,-1 l9,1 l-4,-8', INK), ...lines(200, 92, which === 'pine' ? ['spores stay', 'in the cones'] : ['spores', 'on the wind'], soft, { anchor: 'middle', edge: '#e9efd8' }, 14),
      arrow('M232,206 Q200,220 168,206 m9,1 l-9,-1 l4,8', wet), ...lines(200, 184, c.water ? ['sperm swim', 'to eggs'] : ['pollen on', 'the wind'], soft, { anchor: 'middle', color: wet, edge: '#e2eacf' }, 14),
      words(200, 158, c.name, { as: 'title', anchor: 'middle', color: INK, edge: '#e6edd4' }),
      ink(12, 262, c.water ? 'Needs water to breed:' : 'Breeds without water:', { color: wet }), soft(148, 262, c.water ? 'the sperm swim in rain or dew' : 'the wind carries the pollen'),
      soft(12, 282, 'Each drawn as large as it fits. The tinted side is'), soft(12, 297, 'the big, long-lived plant.'),
    );
    seen.add(which);
    f.readout.textContent = c.says;
    if (seen.size === 3) t.done();
  };
  const choose = pick(['Moss', 'Fern', 'Pine'], 0, (i) => { which = (['moss', 'fern', 'pine'] as const)[i]; paint(); });
  f.controls.append(choose.node);
  paint();
  return f.node;
});

// ---- Drying out --------------------------------------------------------------------------------------

export type Leaf = 'moss' | 'lettuce';

/**
 * Hour by hour through a day of hot sun (hours 0 to 24) and then rain: the
 * water held (share of full) and photosynthesis (share of its best). A moss
 * dries to a crisp and switches off; when wetted it switches back on within
 * hours. A lettuce leaf wilts, its cells are torn as they shrink, and it dies.
 */
export function drying(kind: Leaf, hours: number): { water: number; working: number; dead: boolean } {
  let water = 1;
  let dead = false;
  let working = 1;
  for (let h = 1; h <= hours; h++) {
    if (h <= 24) water = Math.max(kind === 'moss' ? 0.05 : 0.1, water - (kind === 'moss' ? 0.12 : 0.06));
    else if (!dead) water = Math.min(1, water + (kind === 'moss' ? 0.5 : 0.2));
    if (kind === 'lettuce' && water < 0.3) dead = true;
    if (dead) working = 0;
    else if (kind === 'moss') working = h <= 24 ? (water > 0.5 ? 1 : water * 2) : Math.min(0.95, working + (water > 0.8 ? 0.25 : 0));
    else working = water > 0.6 ? 1 : water;
  }
  return { water, working, dead };
}

/** What the reader should work out: a moss's working stops when it dries and starts again when it is wet, while a lettuce leaf's never comes back. */
export const dryFigure = figure(['revive'], (ctx, t) => {
  const f = LOOK.frame(W, 312, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let hour = 0;
  let sawMoss = false;
  let sawLettuce = false;
  const a = axes(LOOK, { x: 44, y: 204, w: 340, h: 66, across: { from: 0, to: 36, marks: [0, 6, 12, 18, 24, 30, 36], name: 'hours' }, up: { from: 0, to: 100, marks: [0, [100, '100%']] } });
  const paint = () => {
    const shown = open();
    const now = shown ? hour : 0;
    const rain = now > 24;
    const FLOOR = 158;
    const [m, l] = [drying('moss', now), drying('lettuce', now)];
    const tone = (s: { water: number; dead: boolean }) => (s.dead ? '#a07c48' : blend('#8f9a62', COL.leaf, Math.min(1, s.water * 1.5)));
    // Shoots of a moss, standing when wet and curled in when dry.
    const moss = Array.from({ length: 11 }, (_, k) => {
      const [x, h] = [42 + k * 11.5, (40 + (k % 3) * 6) * (0.55 + 0.45 * m.water)];
      const curl = (1 - m.water) * (k % 2 ? 13 : -13);
      const mid = Array.from({ length: 6 }, (_, i): P => [x + curl * Math.sin((i / 5) * 2.4), FLOOR - (h * i) / 5]);
      return [...stem(mid, 3, 2, tone(m), 0.8, 0.9), ...mid.slice(1).flatMap(([px, py]) => [-1, 1].flatMap((d) => leaf(px, py, 5 + 8 * m.water, 2.5 + 2.6 * m.water, -90 + d * (20 + 34 * m.water), { color: tone(m), alpha: 0.7, w: 0.8 })))];
    }).flat();
    const lie = (1 - l.water) * 74;
    const [lx, long] = [304, 86 - (1 - l.water) * 18];
    const ruff = blade(0, 0, long, 66 - (1 - l.water) * 34, -92 + lie, 0.64, true).map(([x, y], i): P => [lx + x * (1 + (i % 2 ? 0.05 : -0.04)), FLOOR - 4 + Math.min(2, y * (1 + (i % 2 ? 0.03 : -0.03)))]);
    const dir = ((-92 + lie) * Math.PI) / 180;
    const held = (x: number, s: { water: number; working: number; dead: boolean }) => [
      soft(x, 38, 'water'), ...bar(x + 42, 29, 84, s.water, COL.water, 11), ink(x + 132, 38, `${Math.round(s.water * 100)}%`),
      s.dead ? ink(x, 56, 'dead', { color: deep(COL.bad) }) : soft(x, 56, `photosynthesis ${Math.round(s.working * 100)}%`),
    ];
    const series = (kind: Leaf) => Array.from({ length: now + 1 }, (_, h) => [h, drying(kind, h).working * 100] as const);
    redraw(g,
      ink(12, 20, 'A moss'), ink(212, 20, 'A lettuce leaf'), ...held(12, m), ...held(212, l),
      ...moss, ...shape(ruff, tone(l), 0.55, 1.7), svg('path', { d: `M${lx},${FLOOR - 4} l${(Math.cos(dir) * long * 0.9).toFixed(1)},${Math.min(2, Math.sin(dir) * long * 0.9).toFixed(1)}`, stroke: '#f2f5df', 'stroke-width': 3.4, 'stroke-linecap': 'round' }),
      ...soil(12, FLOOR, 176, 9), ...soil(212, FLOOR, 176, 9),
      ...(rain ? [22, 58, 96, 136, 172, 226, 262, 296, 334, 372].flatMap((x, i) => [70, 98, 126].map((y, j) => svg('path', { d: `M${x + j * 5},${y + (i % 3) * 7} l-3,11`, stroke: COL.water, 'stroke-width': 1.8, 'stroke-linecap': 'round', opacity: 0.8 }))) : [svg('circle', { cx: 200, cy: 86, r: 11, fill: COL.light, stroke: INK, 'stroke-width': 1.3 }), ...Array.from({ length: 8 }, (_, i) => svg('path', { d: 'M15,0 h6', stroke: '#a97b12', 'stroke-width': 1.7, 'stroke-linecap': 'round', transform: `translate(200 86) rotate(${i * 45})` }))]),
      ink(12, 190, `Photosynthesis, hour ${now}`),
      svg('rect', { x: a.X(24), y: 204, width: a.X(36) - a.X(24), height: 66, fill: COL.water, opacity: 0.16 }), ...a.ground,
      soft(a.X(23.6), 198, 'hot sun', { anchor: 'end' }), soft(a.X(30), 198, 'rain', { anchor: 'middle', color: deep(COL.water) }),
      ...(now ? [...plot(a, series('lettuce'), COL.autumn), ...plot(a, series('moss'), COL.leaf), a.dot(now, l.working * 100, COL.autumn, 5), a.dot(now, m.working * 100, COL.leaf, 5)] : []),
      svg('path', { d: 'M44,304 h16', stroke: COL.leaf, 'stroke-width': 4 }), soft(65, 308, 'moss'), svg('path', { d: 'M112,304 h16', stroke: COL.autumn, 'stroke-width': 4 }), soft(133, 308, 'lettuce'),
    );
    if (!shown) return;
    if (hour >= 30 && m.working > 0.7) sawMoss = true;
    if (l.dead) sawLettuce = true;
    f.readout.textContent = hour <= 24
      ? `Both dry out in the sun. ${l.dead ? 'The lettuce leaf has gone past wilting: as its cells shrank, their membranes tore.' : 'The lettuce leaf wilts as it loses its turgor.'} The moss curls up, crisp and gray-green, and stops photosynthesizing.`
      : `It rains. The moss soaks water up like a sponge and within a few hours is photosynthesizing again; mosses can do this after months or years dry. The lettuce leaf stays dead.`;
    if (sawMoss && sawLettuce) t.done();
  };
  const hs = slider('Hours', 0, 36, 1, 0, (v) => `${v}`, (v) => { hour = v; paint(); }, 'water');
  const play = player(hs, ctx, { seconds: 8 });
  f.controls.append(play.node, hs.node);
  const open = guessFirst(t, f, {
    ask: 'A moss and a lettuce leaf both dry out completely in a day of hot sun. Then it rains. Which recovers?',
    options: ['Both', 'Only the moss', 'Only the lettuce leaf'],
    answer: 1,
    reveal: 'done',
    sliders: [hs],
    after: () => paint(),
  });
  paint();
  return f.node;
});
