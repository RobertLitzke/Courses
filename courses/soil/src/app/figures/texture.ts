// Lesson 1, a soil's texture: the triangle read from a jar, and the key a
// surveyor follows by feel, which narrows the same triangle down to one name.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { blend } from '../../../../../models/diagram-art/src/tone';
import { feelOf, IN_THE_BED, mixOf, PARTICLES, textureOf, TEXTURES, type Mix, type Particle, type Texture } from '../../core/soil';
import { COL, figure, slider } from './kit';
import { grain, LOOK, pathOf } from './look';
import { BODY, f1, lump } from './pieces';
import { makeRng } from 'didactics/rng';

/**
 * Each class's region on the triangle, as corners given by (sand, clay): the
 * boundaries textureOf in core/soil.ts tests, drawn as polygons.
 */
export const REGIONS: Record<Texture, [number, number][]> = {
  'sand': [[100, 0], [85, 0], [90, 10]],
  'loamy sand': [[90, 10], [85, 0], [70, 0], [85, 15]],
  'sandy loam': [[85, 15], [70, 0], [50, 0], [43, 7], [52, 7], [52, 20], [80, 20]],
  'loam': [[43, 7], [52, 7], [52, 20], [45, 27], [23, 27]],
  'silt loam': [[50, 0], [20, 0], [8, 12], [0, 12], [0, 27], [23, 27], [43, 7]],
  'silt': [[20, 0], [0, 0], [0, 12], [8, 12]],
  'sandy clay loam': [[80, 20], [52, 20], [45, 27], [45, 35], [65, 35]],
  'clay loam': [[45, 27], [20, 27], [20, 40], [45, 40]],
  'silty clay loam': [[20, 27], [0, 27], [0, 40], [20, 40]],
  'sandy clay': [[65, 35], [45, 35], [45, 55]],
  'silty clay': [[20, 40], [0, 40], [0, 60]],
  'clay': [[45, 40], [20, 40], [0, 60], [0, 100], [45, 55]],
};

/** Where each class's name sits, as a mix; read off the USDA triangle. Sand's own corner is too small for its name. */
export const NAME_AT: Record<Texture, [number, number, string?]> = {
  'sand': [92, 3, ''],
  'loamy sand': [79.5, 5, 'loamy\nsand'],
  'sandy loam': [60, 9.5, 'sandy\nloam'],
  'loam': [45, 11],
  'silt loam': [19, 16, 'silt loam'],
  'silt': [7, 4.5],
  'sandy clay loam': [59, 27.5, 'sandy clay\nloam'],
  'clay loam': [32.5, 33.5, 'clay\nloam'],
  'silty clay loam': [12.5, 33.5, 'silty clay\nloam'],
  'sandy clay': [48.5, 39.5, 'sandy\nclay'],
  'silty clay': [8.5, 46, 'silty\nclay'],
  'clay': [22, 60],
};

/** Each class in the colors of its own grains, mixed in their shares and paled for words. */
export const FILL = Object.fromEntries(TEXTURES.map((c) => {
  const pts = REGIONS[c];
  const sand = pts.reduce((a, p) => a + p[0], 0) / pts.length / 100;
  const clay = pts.reduce((a, p) => a + p[1], 0) / pts.length / 100;
  const silt = 1 - sand - clay;
  // Clay counts double: a little of it rules the soil.
  const both = blend('#d8a53c', '#8fa05f', silt / (sand + silt));
  return [c, blend(blend(both, COL.clay, Math.min(1, clay * 1.5)), '#ffffff', 0.5)];
})) as Record<Texture, string>;

/** Where a mix lies in a triangle with sides `L`, sand's corner at (x0, yb), clay's at the top. */
export const placer = (x0: number, yb: number, L: number) => (sand: number, clay: number): [number, number] =>
  [x0 + ((100 - sand - clay) * L + clay * (L / 2)) / 100, yb - (clay * L * Math.sqrt(3)) / 200];

/** A mix from the heights of the three layers in a settled jar, in whole percent. */
export function mixFromLayers(sand: number, silt: number, clay: number): Mix | null {
  const total = sand + silt + clay;
  if (total <= 0) return null;
  return mixOf(Math.round((100 * sand) / total), Math.round((100 * clay) / total));
}

/**
 * For: turning a jar's layers into a soil's name, and finding how little clay
 * it takes to make a clay. Set the three layers as a ruler on the jar would
 * find them, and the mix lands on the triangle.
 */
export const triangleFigure = figure(['loam', 'clay', 'sand'], (_ctx, t) => {
  const W = 400;
  const H = 322;
  const f = LOOK.frame(W, H, 3);
  // Sand 100% at the bottom left, silt at the bottom right, clay at the top.
  const L = 292;
  const [x0, yb] = [92, 280];
  const at = placer(x0, yb, L);
  const regions = TEXTURES.map((c) => svg('polygon', {
    points: REGIONS[c].map(([sd, cl]) => at(sd, cl).map(f1).join(',')).join(' '), fill: FILL[c], stroke: '#fff', 'stroke-width': 1, 'stroke-linejoin': 'round',
  }));
  const names = TEXTURES.flatMap((c) => {
    const [s, cl, text] = NAME_AT[c];
    const [x, y] = at(s, cl);
    const lines = (text ?? c).split('\n').filter(Boolean);
    return lines.map((ln, i) => LOOK.ink(x, y + i * 12.5 - (lines.length - 1) * 6.2 + 4, ln, { anchor: 'middle', as: 'note' }));
  });
  const outline = svg('path', { d: pathOf([at(100, 0), at(0, 0), at(0, 100)]), fill: 'none', stroke: COL.ink, 'stroke-width': 1.3, 'stroke-linejoin': 'round' });
  const ticks: SVGElement[] = [];
  for (let v = 20; v < 100; v += 20) {
    const [sx, sy] = at(v, 0);
    const [lx, ly] = at(100 - v, v);
    const [rx, ry] = at(0, 100 - v);
    ticks.push(
      LOOK.soft(sx, sy + 14, String(v), { anchor: 'middle', color: LOOK.deep(COL.sand) }),
      LOOK.soft(lx - 6, ly + 3, String(v), { anchor: 'end', color: LOOK.deep(COL.clay) }),
      LOOK.soft(rx + 6, ry + 3, String(v), { color: LOOK.deep(COL.silt) }),
    );
  }
  const top = at(0, 100);
  const [sx, sy] = at(94, 2);
  ticks.push(
    LOOK.ink(x0 + L / 2 + 16, yb + 31, '← more sand, %', { anchor: 'middle', color: LOOK.deep(COL.sand) }),
    LOOK.ink(top[0] - 16, top[1] + 4, 'more clay, % ↑', { anchor: 'end', color: LOOK.deep(COL.clay) }),
    LOOK.ink(396, 118, 'more', { anchor: 'end', color: LOOK.deep(COL.silt) }),
    LOOK.ink(396, 132, 'silt, % ↘', { anchor: 'end', color: LOOK.deep(COL.silt) }),
    svg('path', { d: `M${f1(sx)},${f1(sy)}L${f1(sx - 1)},${yb + 18}`, stroke: COL.ink, 'stroke-width': 1 }),
    LOOK.ink(sx - 1, yb + 31, 'sand', { anchor: 'middle', as: 'note' }),
  );
  const jar = svg('g');
  const dot = svg('g');
  f.svg.append(...regions, outline, ...names, ...ticks, jar, dot);

  // The jar at 1.6 units to the millimeter, a ruler up its side.
  const box = { x: 16, y: 30, w: 52, h: 220 };
  const MM = 1.6;
  const floor = box.y + box.h - 5;
  const layers = { sand: 28, silt: 6, clay: 6 };
  const paint = () => {
    const shapes: SVGElement[] = [svg('rect', { x: box.x + 2, y: box.y + 14, width: box.w - 4, height: floor - box.y - 14, fill: COL.waterPale })];
    let y = floor;
    for (const p of PARTICLES) {
      const h = layers[p] * MM;
      if (!h) continue;
      y -= h;
      shapes.push(svg('rect', { x: box.x + 2, y: f1(y), width: box.w - 4, height: f1(h), fill: COL[p] }), svg('line', { x1: box.x + box.w - 3, y1: f1(y), x2: box.x + box.w + 7, y2: f1(y), stroke: LOOK.deep(COL[p]), 'stroke-width': 2 }));
    }
    for (let mm = 0; mm <= 120; mm += 10) shapes.push(svg('line', { x1: box.x - 6, y1: f1(floor - mm * MM), x2: box.x + (mm % 50 ? -1 : 5), y2: f1(floor - mm * MM), stroke: COL.ink, 'stroke-width': mm % 50 ? 0.8 : 1.3 }));
    shapes.push(...glass(box.x, box.y, box.w, box.h), LOOK.ink(box.x + box.w / 2, box.y - 10, 'your jar', { anchor: 'middle' }));
    redraw(jar, ...shapes);
    const mix = mixFromLayers(layers.sand, layers.silt, layers.clay);
    if (!mix) {
      redraw(dot);
      f.readout.textContent = 'Set the height of each layer in the jar.';
      return;
    }
    const texture = textureOf(mix);
    const [dx, dy] = at(mix.sand, mix.clay);
    redraw(dot, svg('circle', { cx: f1(dx), cy: f1(dy), r: 7, fill: COL.ink, stroke: '#fff', 'stroke-width': 2.4 }));
    regions.forEach((r, i) => r.setAttribute('fill', TEXTURES[i] === texture ? blend(FILL[texture], '#ffffff', 0.6) : FILL[TEXTURES[i]]));
    f.readout.textContent = `Sand ${mix.sand}%, silt ${mix.silt}%, clay ${mix.clay}%: a ${texture}. ${IN_THE_BED[feelOf(texture)]}`;
    if (t.goal === texture) t.done();
  };
  const row = (p: Particle) => slider(`${p[0].toUpperCase()}${p.slice(1)} layer`, 0, 40, 1, layers[p], (v) => `${v} mm`, (v) => { layers[p] = v; paint(); }, p);
  f.controls.append(...PARTICLES.map((p) => row(p).node));
  paint();
  return f.node;
});

/** A jar's lid, walls and shine, over whatever is in it. */
export function glass(x: number, y: number, w: number, h: number): SVGElement[] {
  return [
    svg('rect', { x: x + 3, y: y - 2, width: w - 6, height: 11, rx: 2.5, fill: '#8a8f7a' }),
    svg('rect', { x: x + 3, y: y - 2, width: w - 6, height: 4, rx: 2, fill: '#a9ad99' }),
    svg('path', { d: `M${x + 1},${y + 9} V${y + h - 8} Q${x + 1},${y + h} ${x + 9},${y + h} H${x + w - 9} Q${x + w - 1},${y + h} ${x + w - 1},${y + h - 8} V${y + 9}`, fill: 'none', stroke: '#6d7f7a', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
    svg('path', { d: `M${x + 9},${y + 24} V${y + h * 0.5}`, stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.6 }),
  ];
}

// ---- Texture by feel ----------------------------------------------------------

/** The texture by feel key (after Thien, 1979): a few questions about a wet ball of soil. */
interface FeelStep {
  ask: string;
  answers: { say: string; next: string | Texture }[];
}

const FEEL: Record<string, FeelStep> = {
  ball: { ask: 'Wet a walnut-sized lump and squeeze it. Does it stay in a ball?', answers: [
    { say: 'No, it falls apart', next: 'sand' },
    { say: 'Yes', next: 'ribbon' },
  ] },
  ribbon: { ask: 'Push it out between thumb and finger into a flat ribbon. Does a ribbon form?', answers: [
    { say: 'No', next: 'loamy sand' },
    { say: 'Yes', next: 'length' },
  ] },
  length: { ask: 'How long does the ribbon get before it breaks?', answers: [
    { say: 'Under 2.5 cm (1 in)', next: 'weak' },
    { say: '2.5 to 5 cm', next: 'medium' },
    { say: 'Over 5 cm (2 in)', next: 'strong' },
  ] },
  weak: { ask: 'Rub a wet pinch in your palm. How does it feel?', answers: [
    { say: 'Very gritty', next: 'sandy loam' },
    { say: 'Very smooth', next: 'silt loam' },
    { say: 'Neither', next: 'loam' },
  ] },
  medium: { ask: 'Rub a wet pinch in your palm. How does it feel?', answers: [
    { say: 'Very gritty', next: 'sandy clay loam' },
    { say: 'Very smooth', next: 'silty clay loam' },
    { say: 'Neither', next: 'clay loam' },
  ] },
  strong: { ask: 'Rub a wet pinch in your palm. How does it feel?', answers: [
    { say: 'Very gritty', next: 'sandy clay' },
    { say: 'Very smooth', next: 'silty clay' },
    { say: 'Neither', next: 'clay' },
  ] },
};

const isTexture = (s: string): s is Texture => (TEXTURES as readonly string[]).includes(s);

/** Every texture an answer can still lead to. */
const reach = (at: string): Texture[] => (isTexture(at) ? [at] : FEEL[at].answers.flatMap((a) => reach(a.next)));

/** What the hand has shown by each step: how long the ribbon ran, in cm, or that there is only a ball. */
const HAND: Record<string, { ribbon: number; say: string }> = {
  ball: { ribbon: 0, say: 'a wet lump' },
  ribbon: { ribbon: 0, say: 'it holds as a ball' },
  length: { ribbon: 0, say: 'pushed out flat' },
  weak: { ribbon: 1.8, say: 'a weak ribbon' },
  medium: { ribbon: 3.8, say: 'a medium ribbon' },
  strong: { ribbon: 6, say: 'a strong ribbon' },
};

/**
 * For: working out a texture from how a wet lump holds, ribbons and rubs. Each
 * answer rules out part of the triangle, until one soil is left.
 */
export const feelFigure = figure(['name'], (_ctx, t) => {
  const W = 400;
  const H = 214;
  const f = LOOK.frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  const row = el('div.chips');
  const again = el('button.btn.btn-small.btn-ghost', { type: 'button' }, 'Start again') as HTMLButtonElement;
  f.controls.append(row, again);
  const L = 172;
  const at3 = placer(212, 178, L);
  let shown = HAND.ball;

  const draw = (at: string) => {
    const left = reach(at);
    const fallen = at === 'sand';
    if (HAND[at]) shown = HAND[at];
    const [x0, y, cm] = [34, 128, 25];
    const parts: SVGElement[] = [
      svg('rect', { x: x0 - 8, y: y + 8, width: cm * 6 + 20, height: 24, rx: 2, fill: '#f8f3dc', stroke: LOOK.color.soft, 'stroke-width': 1 }),
      ...Array.from({ length: 13 }, (_, i) => svg('line', { x1: x0 + (i * cm) / 2, y1: y + 8, x2: x0 + (i * cm) / 2, y2: y + (i % 2 ? 12 : 16), stroke: LOOK.color.soft, 'stroke-width': 1 })),
      ...Array.from({ length: 7 }, (_, i) => LOOK.soft(x0 + i * cm, y + 28, String(i), { anchor: 'middle' })),
      LOOK.soft(x0 + cm * 6 + 12, y + 47, 'cm', { anchor: 'end' }),
    ];
    if (fallen) {
      const rng = makeRng(4);
      let d = '';
      for (let i = 0; i < 150; i++) {
        const u = rng() * 2 - 1;
        d += pathOf(grain(x0 + 58 + u * 52, y + 5 - rng() * 24 * (1 - u * u), 1.6 + rng() * 2, rng));
      }
      parts.push(svg('path', { d, fill: '#b98a35' }));
    } else if (shown.ribbon || at === 'length') {
      const long = (shown.ribbon || 1.1) * cm;
      parts.push(
        svg('path', { d: `M${x0},${y - 6} C${f1(x0 + long * 0.3)},${y - 10} ${f1(x0 + long * 0.7)},${y - 3} ${f1(x0 + long)},${y - 5} l-3,5 l2,4 C${f1(x0 + long * 0.7)},${y + 5} ${f1(x0 + long * 0.3)},${y + 2} ${x0},${y + 5}Z`, fill: BODY.loam }),
        svg('path', { d: `M${x0},${y - 5} C${f1(x0 + long * 0.3)},${y - 9} ${f1(x0 + long * 0.7)},${y - 2} ${f1(x0 + long - 3)},${y - 4}`, stroke: '#a07e57', 'stroke-width': 1.6, fill: 'none' }),
        lump(x0 - 8, y - 11, 17, 16, 12, { body: BODY.loam }),
      );
    } else parts.push(lump(x0 + 44, y - 17, 27, 25, 12, { body: BODY.loam, humus: 0.4 }));
    // A breaking point to judge the ribbon by, only while that is the question.
    if (at === 'length') for (const v of [2.5, 5]) parts.push(svg('line', { x1: x0 + v * cm, y1: y - 40, x2: x0 + v * cm, y2: y + 8, stroke: COL.ink, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }), LOOK.ink(x0 + v * cm, y - 45, `${v} cm`, { anchor: 'middle' }));
    parts.push(LOOK.ink(14, 42, fallen ? 'it falls apart' : shown.say, { as: 'title' }));
    parts.push(...TEXTURES.map((c) => svg('polygon', {
      points: REGIONS[c].map(([s, cl]) => at3(s, cl).map(f1).join(',')).join(' '),
      fill: left.includes(c) ? (left.length === 1 ? COL.ink : FILL[c]) : '#f3f4e6', stroke: left.includes(c) ? '#fff' : '#c9d0b4', 'stroke-width': 1, 'stroke-linejoin': 'round',
    })));
    parts.push(
      LOOK.ink(at3(100, 0)[0] - 4, 195, 'sand', { color: LOOK.deep(COL.sand) }), LOOK.ink(at3(0, 0)[0] + 2, 195, 'silt', { anchor: 'end', color: LOOK.deep(COL.silt) }),
      LOOK.ink(at3(0, 100)[0], at3(0, 100)[1] - 6, 'clay', { anchor: 'middle', color: LOOK.deep(COL.clay) }),
      LOOK.soft(at3(50, 0)[0], 195, left.length === 1 ? 'one left' : `${left.length} possible`, { anchor: 'middle' }),
    );
    redraw(g, ...parts);
  };

  const go = (at: string) => {
    draw(at);
    if (isTexture(at)) {
      f.readout.textContent = `It is a ${at}. ${IN_THE_BED[feelOf(at)]} A jar test will tell you the mix more exactly.`;
      row.replaceChildren();
      if (t.goal === 'name') t.done();
      return;
    }
    f.readout.textContent = FEEL[at].ask;
    row.replaceChildren(...FEEL[at].answers.map((a) => el('button.chip', { type: 'button', onclick: () => go(a.next) }, a.say)));
  };
  again.addEventListener('click', () => { shown = HAND.ball; go('ball'); });
  go('ball');
  return f.node;
});
