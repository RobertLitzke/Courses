// Lesson 4, What the glaciers left: the order of the Puget Lowland's glacial
// deposits (a still), and a garden bed through a Seattle year over shallow
// till, deeper till or outwash gravel, with a raised bed as the remedy.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { wander } from '../../../../models/diagram-art/src/paint';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { GROUND, H, paintBed, PX, W } from './bed-art';
import { COL, figure, frame, pick, slider } from './kit';
import { bed, grain, LOOK, pathOf, slab } from './look';

/** Stones in a till: scattered, of every size, all in one path. */
const stones = (x: number, y: number, w: number, h: number, n: number, seed = 1) => {
  const rng = makeRng(seed);
  const d = (k: number) => Array.from({ length: k }, () => { const r = 2 + 6 * rng() ** 2.5; return pathOf(grain(x + r + rng() * (w - 2 * r), y + r + rng() * (h - 2 * r), r, rng)); }).join('');
  return [svg('path', { d: d(n), fill: '#4d463d' }), svg('path', { d: d(Math.round(n * 0.6)), fill: '#a39a88' })];
};

/** Gravel and sand that a river sorted into beds, inside (x, y, w, h). */
const gravelBeds = (x: number, y: number, w: number, h: number) => {
  const rng = makeRng(3);
  const out: SVGElement[] = [];
  for (let row = 0, yy = y + 4; yy < y + h; row++, yy += 7.5) {
    const r = row % 3 === 1 ? 1.3 : 2.9;
    let d = '';
    for (let xx = x + r + rng() * 4; xx < x + w; xx += r * 2.5) d += pathOf(grain(xx, yy, r, rng));
    out.push(svg('path', { d, fill: row % 3 === 1 ? COL.sand : COL.gravel }));
  }
  return out;
};

// ---- The order of the deposits (still) --------------------------------------------------------------

export const sectionStill = () => {
  const s = LOOK.still(W, 272);
  const [x, w, lx] = [14, 230, 262];
  const at = (x0: number, x1: number, y: (x: number) => number) => Array.from({ length: Math.round((x1 - x0) / 5) + 1 }, (_, i) => [x0 + i * 5, y(x0 + i * 5)] as const);
  const roll = wander(5, 40);
  const valley = (v: number) => 74 + 46 * Math.max(0, 1 - ((v - 189) / 42) ** 2);
  const [soil, tillFoot, foot] = [62, 150, 226];
  const parts: SVGElement[] = [
    bed(at(x, x + w, (v) => tillFoot + roll(v) * 3), at(x, x + w, () => foot), '#e3c98d', 4),
    // The sand's own beds, sloping the way the meltwater ran.
    svg('path', { d: Array.from({ length: 16 }, (_, i) => `M${x + 4 + i * 14},${tillFoot + 8 + (i % 2) * 34}l${i > 13 ? 7 : 24},${i > 13 ? 8 : 26}`).join(''), stroke: '#b98f3d', 'stroke-width': 1.1, fill: 'none' }),
    bed(at(x, x + w, () => 72), at(x, x + w, (v) => tillFoot + roll(v) * 3), '#8b8577', 8), ...stones(x + 2, 78, w - 4, 68, 52, 9),
    svg('polygon', { points: at(145, 235, valley).map((p) => p.join(',')).join(' '), fill: '#e9dab2' }), svg('clipPath', { id: 'outwash-valley' }, svg('polygon', { points: at(145, 235, valley).map((p) => p.join(',')).join(' ') })),
    svg('g', { 'clip-path': 'url(#outwash-valley)' }, ...gravelBeds(147, 74, 86, 46)),
    slab(x, soil, w, 12, '#54402c', 6), svg('path', { d: `M${x},${soil}h${w}`, stroke: COL.organic, 'stroke-width': 2.4 }),
    // Which soil a yard has, over what it formed in.
    ...([[72, 'Alderwood soil', 'loam over till'], [189, 'Everett soil', 'gravel on outwash']] as const).flatMap(([cx, a, b]) => [LOOK.ink(cx, 22, a, { as: 'title', anchor: 'middle' }), LOOK.soft(cx, 38, b, { anchor: 'middle' }), svg('path', { d: `M${cx},44v13m-4,-5l4,5l4,-5`, stroke: LOOK.color.ink, 'stroke-width': 1.4, fill: 'none' })]),
    ...LOOK.tag([222, 82], [lx, 78], '3. Recessional', ['outwash: gravel and', 'sand, about 16,000', 'years ago']),
    ...LOOK.tag([238, 136], [lx, 144], '2. Till (hardpan)', ['unsorted, packed', 'hard by the ice']),
    ...LOOK.tag([238, 196], [lx, 200], '1. Advance outwash', ['the Esperance Sand']),
    LOOK.soft(x, 246, 'Numbers: the order they were laid. Not to scale: the till'), LOOK.soft(x, 262, 'is commonly a few meters to tens of meters thick.'),
  ];
  s.svg.append(...parts);
  return { node: s.node };
};

// ---- A bed through a Seattle year -------------------------------------------------------------------

/** Months from October, with Seattle's average rain and a garden's water use (mm). */
export const MONTHS = [
  { name: 'October', rain: 90, use: 30 },
  { name: 'November', rain: 165, use: 12 },
  { name: 'December', rain: 150, use: 8 },
  { name: 'January', rain: 140, use: 10 },
  { name: 'February', rain: 105, use: 18 },
  { name: 'March', rain: 95, use: 35 },
  { name: 'April', rain: 70, use: 60 },
  { name: 'May', rain: 50, use: 90 },
  { name: 'June', rain: 40, use: 110 },
  { name: 'July', rain: 18, use: 130 },
  { name: 'August', rain: 22, use: 115 },
  { name: 'September', rain: 38, use: 75 },
] as const;

export const GROUNDS = [
  { name: 'Till at 60 cm', till: 60, store: 1.2 },
  { name: 'Till at 100 cm', till: 100, store: 1.2 },
  { name: 'Outwash gravel', till: null, store: 0.6 },
] as const;

/** Centimetres of soil above the till that are saturated in month `m` (a model: what the till and sideways seepage can't carry away stands in the soil). */
export function perched(ground: number, m: number): number {
  const g = GROUNDS[ground];
  if (g.till === null) return 0;
  const { rain, use } = MONTHS[m];
  return Math.max(0, Math.min(g.till, (rain - use - 40) / 3));
}

/** The depth of a vegetable's root zone, cm from the top of the bed: at most 60, and not into the till. */
export const rootZone = (ground: number, bed: number) => Math.min(60, bed + (GROUNDS[ground].till ?? 60));

/** Water the root zone holds for plants, mm, with a raised bed of `bed` cm of good soil on top. */
export function stored(ground: number, bed: number): number {
  const zone = rootZone(ground, bed);
  return Math.min(bed, zone) * 1.6 + Math.max(0, zone - bed) * GROUNDS[ground].store;
}

/** Days a full root zone lasts in month `m` without rain or watering. */
export function daysToDry(ground: number, bed: number, m: number): number {
  const net = Math.max(0.1, (MONTHS[m].use - MONTHS[m].rain) / 30);
  return stored(ground, bed) / net;
}

/** Centimetres of the root zone (bed plus native soil above the water) that hold air in month `m`. */
export function airyRoots(ground: number, bed: number, m: number): number {
  const g = GROUNDS[ground];
  const top = g.till === null ? 60 : g.till - perched(ground, m);
  return Math.min(rootZone(ground, bed), bed + Math.max(0, top));
}

export const perchedFigure = figure(['remedy'], (ctx, t) => {
  let ground = 0;
  let bed = 0;
  let m = 0;
  let drowned = false;
  let saved = false;
  let run = 0;
  const art: Stage = stage(W, H, (c) => paintBed(c, art, { till: GROUNDS[ground].till, water: perched(ground, m), bed, zone: rootZone(ground, bed), airy: airyRoots(ground, bed, m), rain: MONTHS[m].rain, run }));
  const f = frame({ drawing: art.node, lines: 4 });
  const flow = stir(art.node, ctx, (dt) => { run += dt; art.flow(); }, 1.8);
  const [blue, green, coral] = ['#9ad0f2', '#a9d08a', '#ff9f8a'];
  const g = svg('g');
  // The year: rain beside what the garden uses, on the same scale as each other.
  const [bx, foot, k] = [214, 92, 0.36];
  const bars = MONTHS.map((mo, i) => svg('g', {},
    svg('rect', { x: bx + i * 14.6, y: foot - mo.rain * k, width: 6, height: mo.rain * k, fill: blue }), svg('rect', { x: bx + 6 + i * 14.6, y: foot - mo.use * k, width: 6, height: mo.use * k, fill: green }),
    LOOK.pale(bx + 6 + i * 14.6, foot + 14, mo.name[0], { anchor: 'middle' })));
  art.svg.append(
    LOOK.cream(bx, 18, 'rain', { color: blue }), LOOK.pale(bx + 28, 18, 'and'), LOOK.cream(bx + 54, 18, 'water used', { color: green }), LOOK.pale(388, 18, 'mm', { anchor: 'end' }),
    svg('path', { d: `M${bx - 3},${foot}H388`, stroke: LOOK.color.cream, 'stroke-width': 1.2 }), ...bars,
    ...[0, 50, 100].map((d) => LOOK.pale(24, GROUND + d * PX + 4, `${d}`, { anchor: 'end', edge: '#1e150d' })), LOOK.pale(24, GROUND + 122 * PX, 'cm', { anchor: 'end', edge: '#1e150d' }), g);
  const paint = () => {
    const gr = GROUNDS[ground];
    const h = perched(ground, m);
    const zone = rootZone(ground, bed);
    const wet = zone - airyRoots(ground, bed, m);
    const { name, rain, use } = MONTHS[m];
    art.paint();
    bars.forEach((b, i) => b.setAttribute('opacity', i === m ? '1' : '0.42'));
    const edge = '#1e150d';
    const [zTop, zEnd] = [GROUND - bed * PX, GROUND + (zone - bed) * PX];
    const tag = (y: number, text: string, sub = '', color: string = LOOK.color.cream) => [LOOK.cream(256, y, text, { color, edge }), ...(sub ? [LOOK.pale(256, y + 15, sub, { edge })] : [])];
    redraw(g,
      LOOK.cream(12, 22, name, { as: 'title' }), LOOK.pale(12, 39, bed ? `raised bed, ${bed} cm` : 'no raised bed'),
      svg('path', { d: `M208,${zTop}h7V${zEnd}h-7`, stroke: LOOK.color.cream, 'stroke-width': 1.5, fill: 'none' }),
      LOOK.cream(222, zTop + 15, 'root zone', { edge }), LOOK.pale(222, zTop + 30, `${Math.round(zone)} cm`, { edge }),
      ...(wet > 2 ? [LOOK.cream(222, zEnd - 6, `${Math.round(wet)} cm drowned`, { color: coral, edge })] : []),
      ...(gr.till === null ? tag(GROUND + 100 * PX, 'outwash gravel', 'holds little water') : tag(GROUND + gr.till * PX + 24, 'dense till', gr.till < 90 ? 'water hardly passes' : '')),
      ...(h > 6 && gr.till !== null ? [svg('path', { d: `M388,${GROUND + (gr.till - h) * PX}V${GROUND + gr.till * PX - 1}m-4,0h8m-4,0V${GROUND + (gr.till - h) * PX}m-4,0h8`, stroke: blue, 'stroke-width': 1.6 }), LOOK.cream(388, GROUND + (gr.till - h) * PX - (wet > 2 && h < 16 ? 16 : 7), 'perched water', { anchor: 'end', color: blue, edge })] : []));
    if (use > rain + 20) {
      f.readout.textContent = `In ${name} plants use more water than falls. A well-watered root zone here holds about ${Math.round(stored(ground, bed))} mm, enough for about ${Math.round(daysToDry(ground, bed, m))} days without rain or watering.` + (gr.till === null ? ' Gravel holds little.' : '');
    } else if (wet > 2) {
      drowned = true;
      f.readout.textContent = `${name}: rain arrives faster than the dense till can pass it, and water stands in the bottom ${Math.round(wet)} cm of a ${Math.round(zone)} cm root zone. Roots there have no air.`;
    } else {
      f.readout.textContent = `${name}: ${gr.till === null ? 'the rain drains straight down through the gravel, and the whole root zone holds air.' : bed && h > 0 ? `the perched water sits below the roots, and all ${Math.round(zone)} cm of the root zone holds air.` : 'the soil above the till is wet but not saturated, and the roots have air.'}`;
      if (drowned && bed > 0 && gr.till !== null && h > 0) saved = true;
    }
    if (saved) t.done();
  };
  const moved = () => { paint(); flow.wake(); };
  const which = pick(GROUNDS.map((x) => x.name), ground, (i) => { ground = i; moved(); });
  const ms = slider('Month', 0, 11, 1, m, (v) => MONTHS[v].name, (v) => { m = v; moved(); }, 'water');
  const bs = slider('Raised bed', 0, 45, 15, bed, (v) => (v ? `${v} cm` : 'none'), (v) => { bed = v; moved(); }, 'organic');
  f.controls.append(which.node, ms.node, bs.node);
  paint();
  return f.node;
});
