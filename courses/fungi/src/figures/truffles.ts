// Branch N3, The squirrel, the truffle and the owl: a patch of forest at
// night, an animal digging truffles near its nest and leaving spores in its
// droppings, and the seedlings in a gap that pick up a root fungus from them.
//
// For: work out why the spores reach new roots only when the animal that eats
// truffles ranges as far as the gap. A marquee: the reader picks the animal
// and runs the nights, and every dropping stays where it fell.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { fade } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx, type Stage } from '../../../../models/diagram-art/src/stage';
import { figure, pick, player, slider } from './kit';
import { INK, LIT_FOOD, LOOK } from './look';
import { animal as paintAnimal, dropping, paintForest, seedling } from './truffles-art';

const W = 400;
const H = 190;

export const ANIMALS = [
  { name: 'Flying squirrel', range: 150, nest: [90, 95] },
  { name: 'Red-backed vole', range: 45, nest: [90, 95] },
] as const;

/** The gap in the forest where seedlings stand, centre and radius. */
export const GAP = { x: 300, y: 95, r: 48 } as const;

/** A fixed pseudo-random number in 0..1 for index `i` and a salt. */
const rnd = (i: number, salt: number) => {
  const s = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** Seedlings in the gap, at fixed spots. */
export const SEEDLINGS: readonly [number, number][] = Array.from({ length: 22 }, (_, i) => {
  const a = rnd(i, 3) * Math.PI * 2;
  const r = Math.sqrt(rnd(i, 4)) * (GAP.r - 6);
  return [GAP.x + r * Math.cos(a), GAP.y + r * Math.sin(a)] as [number, number];
});

/**
 * Droppings left over `nights` of foraging, each night four, scattered within
 * the animal's range of its nest, and the seedlings within reach of one.
 */
export function spread(nights: number, animal: number): { pellets: [number, number][]; partnered: boolean[] } {
  const a = ANIMALS[animal];
  const pellets: [number, number][] = [];
  for (let i = 0; i < nights * 4; i++) {
    const ang = rnd(i, 1) * Math.PI * 2;
    const r = Math.sqrt(rnd(i, 2)) * a.range;
    const x = a.nest[0] + r * Math.cos(ang) * 1.5;
    const y = a.nest[1] + r * Math.sin(ang) * 0.55;
    if (x > 8 && x < W - 8 && y > 14 && y < H - 14) pellets.push([x, y]);
  }
  const partnered = SEEDLINGS.map(([sx, sy]) => pellets.some(([px, py]) => Math.hypot(px - sx, py - sy) < 16));
  return { pellets, partnered };
}

export const trufflesFigure = figure(['spread'], (ctx, t) => {
  let nights = 0;
  let animal = 0;
  let sawSquirrel = false;
  let sawVole = false;
  // Old trees outside the gap, at fixed spots, none on top of another.
  const trees = Array.from({ length: 170 }, (_, i) => [8 + rnd(i, 5) * (W - 16), 6 + rnd(i, 6) * (H + 6)] as [number, number])
    .filter(([x, y], i, all) => Math.hypot(x - GAP.x, y - GAP.y) > GAP.r + 13 && Math.hypot(x - 90, y - 95) > 18 && !all.slice(0, i).some(([a, b]) => Math.hypot(a - x, b - y) < 19));
  const TALL = 296;
  const art: Stage = stage(W, TALL, (c: Ctx) => {
    art.still(c, 'forest', (s) => paintForest(s, W, TALL, GAP, trees));
    const a = ANIMALS[animal];
    const s = spread(nights, animal);
    const [nx, ny] = a.nest;
    c.save();
    c.beginPath(); c.rect(0, 0, W, 212); c.clip();
    c.strokeStyle = fade(INK.cream, 0.75); c.lineWidth = 1.6; c.setLineDash([6, 5]);
    c.beginPath(); c.ellipse(nx, ny, a.range * 1.5, a.range * 0.55, 0, 0, 7); c.stroke(); c.setLineDash([]);
    SEEDLINGS.forEach(([x, y], i) => seedling(c, x, y, s.partnered[i]));
    // Last night's round: nest to nest by way of the last four droppings, in order round the nest.
    const last = nights ? s.pellets.slice(-4) : [];
    if (last.length) {
      const round = [...last].sort((p, q) => Math.atan2(p[1] - ny, p[0] - nx) - Math.atan2(q[1] - ny, q[0] - nx));
      c.strokeStyle = fade('#fff3df', 0.8); c.lineWidth = 1.5; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(nx, ny); for (const p of round) c.lineTo(...p); c.closePath(); c.stroke();
    }
    s.pellets.forEach(([x, y], i) => dropping(c, x, y, i >= s.pellets.length - last.length));
    c.fillStyle = '#f0b768'; c.strokeStyle = '#33202b'; c.lineWidth = 1.5; c.beginPath(); c.arc(nx, ny, 7, 0, 7); c.fill(); c.stroke();
    if (last.length) { const far = last.reduce((p, q) => (Math.hypot(q[0] - nx, q[1] - ny) > Math.hypot(p[0] - nx, p[1] - ny) ? q : p)); const way = Math.atan2(far[1] - ny, far[0] - nx); paintAnimal(c, animal, nx + (far[0] - nx) * 0.62, ny + (far[1] - ny) * 0.62, way); } else paintAnimal(c, animal, nx + 24, ny + 3, 0);
    c.restore();
    c.fillStyle = fade('#1a0d15', 0.9); c.fillRect(0, 212, W, TALL - 212);
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const plate = (x: number, y: number, w: number) => svg('rect', { x: x - w / 2, y: y - 13, width: w, height: 18, rx: 5, fill: '#1a0d15', opacity: 0.78 });
  const paint = () => {
    const a = ANIMALS[animal];
    const s = spread(nights, animal);
    const n = s.partnered.filter(Boolean).length;
    const lilac = '#d9aee9';
    redraw(g,
      plate(a.nest[0], 81, 42), LOOK.cream(a.nest[0], 81, 'nest', { anchor: 'middle' }),
      plate(GAP.x, 34, 150), LOOK.cream(GAP.x, 34, 'a gap with seedlings', { anchor: 'middle' }),
      plate(70, 203, 122), LOOK.cream(70, 203, 'dashed: its range', { anchor: 'middle' }),
      LOOK.cream(12, 234, `${a.name}, ${nights} ${nights === 1 ? 'night' : 'nights'}`, { as: 'title' }),
      svg('ellipse', { cx: 262, cy: 229, rx: 4.6, ry: 3.6, fill: '#a576b8', stroke: '#f4e4f6' }), LOOK.cream(272, 233, `${s.pellets.length} droppings`, { color: lilac }),
      // Every seedling, counted.
      ...SEEDLINGS.map((_, i) => svg('path', { d: `M${19 + i * 17.2},246l-5.4,11l5.4,-2.6l5.4,2.6Z`, fill: i < n ? '#8fd06a' : 'none', stroke: i < n ? '#8fd06a' : INK.pale, 'stroke-width': 1.2, 'stroke-linejoin': 'round' })),
      LOOK.cream(12, 280, `${n} of ${SEEDLINGS.length} seedlings have a root fungus`, { color: n ? LIT_FOOD : INK.cream }),
      ...(nights ? [svg('path', { d: 'M288,276h16', stroke: '#fff3df', 'stroke-width': 1.6 }), LOOK.pale(309, 280, 'last night')] : []),
    );
    art.paint();
    if (animal === 0 && nights >= 15) sawSquirrel = true;
    if (animal === 1 && nights >= 15) sawVole = true;
    f.readout.textContent = nights === 0
      ? 'An old forest at night, with a gap where a few trees blew down. Seedlings in the gap have no root fungus yet.'
      : animal === 1
        ? 'The vole eats truffles too, but it stays within a few tens of meters of its nest, so its droppings never reach the gap.'
        : n > 0
          ? 'The squirrel glides from tree to tree and ranges far. Its droppings, full of living truffle spores, land in the gap, and seedlings near them pick up a fungus.'
          : 'Each night the squirrel digs truffles by smell and leaves droppings as it goes, each holding many thousands of spores.';
    if (sawSquirrel && sawVole) t.done();
  };
  const ns = slider('Nights of foraging', 0, 30, 1, nights, (v) => `${v}`, (v) => { nights = v; paint(); }, 'spore');
  const play = player(ns, ctx, { seconds: 6 });
  const ap = pick(ANIMALS.map((x) => x.name), 0, (i) => { animal = i; paint(); });
  f.controls.append(ap.node, play.node, ns.node);
  paint();
  return f.node;
});
