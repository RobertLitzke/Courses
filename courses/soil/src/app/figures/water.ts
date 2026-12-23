// Lesson 2, where water and air live: what the pores of a soil hold once it
// has drained, rain soaking in or pooling, and a bed drying out in summer.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { pills } from 'didactics/figure';
import { mixOf, type Mix } from '../../core/soil';
import { available, availableMm, daysOfWater, hydraulics, storm } from '../../core/water';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { wander } from '../../../../../models/diagram-art/src/paint';
import { glide } from '../../../../../models/diagram-art/src/sheet';
import { stage, stir, type Stage } from '../../../../../models/diagram-art/src/stage';
import { SKY_EDGE } from './crumb-art';
import { COL, figure, frame, slider } from './kit';
import { grit, LOOK, pathOf, WATER, type Pt } from './look';
import { BED_H, BED_W, DEEP, LENS, paintShower, TOP, type Shower } from './rain-art';

const f1 = (n: number) => n.toFixed(1);

/** The three soils the chips offer. */
const SOILS: { name: string; mix: Mix; body: string }[] = [
  { name: 'Sandy', mix: mixOf(85, 5), body: '#8a6a43' },
  { name: 'Loam', mix: mixOf(40, 20), body: '#6f5338' },
  { name: 'Clay', mix: mixOf(25, 50), body: '#8a4d33' },
];

/** The dark behind words on a bed. */
const SOIL_EDGE = 'rgba(24, 15, 8, 0.72)';

/** A seedling standing at (x, y), its leaves drooping by `droop` (0 fresh to 1 wilted). */
export function plant(x: number, y: number, droop: number, scale = 1): SVGElement {
  const g = svg('g', { transform: `translate(${x} ${y}) scale(${scale})` });
  const lean = droop * 18;
  g.append(svg('path', { d: `M0,0 q${f1(lean / 3)},-24 ${f1(lean)},-46`, stroke: COL.leaf, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }));
  const leaf = (side: number, h: number) => {
    const tipX = side * 22;
    const tipY = -h + droop * 22;
    return svg('path', { d: `M${f1(lean * (h / 46))},${-h} q${f1(tipX / 2)},${f1(-10 + droop * 12)} ${f1(tipX)},${f1(tipY + h)} q${f1(-tipX / 2)},${f1(6)} ${f1(-tipX)},${f1(-(tipY + h))} z`, fill: droop > 0.6 ? '#a9a85a' : COL.leaf });
  };
  g.append(leaf(-1, 20), leaf(1, 30), leaf(-1, 40), leaf(1, 46));
  return g;
}

// ---- What the pores hold ---------------------------------------------------------

/**
 * For: working out which soil runs short of water and which of air, and what
 * organic matter does for each. The top 30 cm of three soils as cut cores,
 * split into solid grains, water held too tightly for roots, water a plant can
 * use, and the wide pores that drain and fill with air. Texture can't be
 * changed, so the one control is what a gardener can change: organic matter.
 */
export const poresFigure = figure(['more'], (_ctx, t) => {
  const W = 400;
  const H = 306;
  const f = LOOK.frame(W, H, 3);
  const [top, tall, wide] = [30, 214, 82];
  const base = top + tall;
  const left = (i: number) => 14 + i * 95;
  const cores = svg('g');
  // The grains are drawn once for each soil; only the cut across their top moves.
  const cuts = SOILS.map(() => svg('path', {}));
  f.svg.append(svg('defs', {}, ...cuts.map((p, i) => svg('clipPath', { id: `pores-cut-${i}` }, p))));
  SOILS.forEach((soil, i) => f.svg.append(svg('g', { 'clip-path': `url(#pores-cut-${i})` },
    svg('rect', { x: left(i) - 3, y: top, width: wide + 6, height: tall + 4, fill: soil.body }), grit(left(i) - 2, top + 60, wide + 4, tall - 58, soil.mix, 31 + i))));
  f.svg.append(LOOK.soft(14, 18, 'share of the soil’s volume, top 30 cm'), cores);
  const start = SOILS.map((s) => availableMm(hydraulics(s.mix, 1), 300));
  let om = 1;
  /** A layer of a core, torn along its top and bottom. */
  const layer = (i: number, k: number, y0: number, y1: number) => {
    const x = left(i);
    const edge = (y: number, seed: number) => {
      const w = wander(seed + i * 9, 11);
      return Array.from({ length: 18 }, (_, n): Pt => [x + (wide * n) / 17, y + (y <= top + 0.1 || y >= base - 0.1 ? 0.6 : 1.5) * w(n * 5)]);
    };
    return pathOf([...edge(y0, 40 + k), ...edge(y1, 39 + k).reverse()]);
  };
  const paint = () => {
    const shapes: SVGElement[] = [];
    const ends: number[] = [];
    const results = SOILS.map((soil, i) => {
      const h = hydraulics(soil.mix, om);
      const shares = [1 - h.saturated, h.wilt, available(h), h.saturated - h.field];
      let y = base;
      shares.forEach((share, k) => {
        const y1 = y;
        y -= tall * share;
        const d = layer(i, k, y, y1);
        if (k === 0) cuts[i].setAttribute('d', d);
        else shapes.push(svg('path', { d, fill: ['', WATER.held, WATER.loose, '#fafcf3'][k] }));
        if (i === 2) ends.push((y + y1) / 2);
        // The loose water shines along its top edge.
        if (k === 2) shapes.push(svg('path', { d: `M${left(i) + 5},${f1(y + 3.6)} h11 m5,0 h2`, stroke: WATER.shine, 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: 0.85, fill: 'none' }));
        // The grains stay out from behind their own number.
        if (k === 0) shapes.push(svg('rect', { x: left(i) + wide / 2 - 19, y: f1((y + y1) / 2 - 10), width: 38, height: 20, rx: 4, fill: soil.body }));
        if (share >= 0.049) {
          shapes.push(LOOK.ink(left(i) + wide / 2, (y + y1) / 2 + 4.5, `${Math.round(share * 100)}%`, { anchor: 'middle', as: k === 2 ? 'name' : 'note', color: k === 0 || k === 2 ? '#fff' : COL.ink}));
        }
      });
      const mm = availableMm(h, 300);
      const more = Math.round(mm) - Math.round(start[i]);
      const mid = left(i) + wide / 2;
      shapes.push(
        LOOK.ink(mid, base + 20, soil.name, { anchor: 'middle', as: 'title' }),
        LOOK.ink(mid, base + 38, `${Math.round(mm)} mm`, { anchor: 'middle', color: WATER.word }),
        LOOK.soft(mid, base + 54, `${h.ksat < 10 ? h.ksat.toFixed(1) : Math.round(h.ksat)} mm/h`, { anchor: 'middle' }),
      );
      return { mm, more, ksat: h.ksat };
    });
    shapes.push(LOOK.ink(left(2) + wide + 17, base + 38, 'usable water', { color: WATER.word }), LOOK.soft(left(2) + wide + 17, base + 54, 'drainage'));
    // Each part named once, level with it in the clay, the names pushed apart where the layers are thin.
    const NAMES = [['solid', 'grains'], ['water held', 'too tight'], ['water a', 'plant can use'], ['drains, then', 'holds air']];
    let limit = top + 10;
    for (let k = 3; k >= 0; k--) {
      const y = Math.max(limit, ends[k]);
      limit = y + 34;
      const bold = k === 2 ? { as: 'name', color: WATER.word } as const : {};
      shapes.push(
        svg('path', { d: `M${left(2) + wide + 3},${f1(ends[k])} L${left(2) + wide + 13},${f1(y)}`, stroke: COL.soft, 'stroke-width': 1, fill: 'none' }),
        LOOK.soft(left(2) + wide + 17, y - 2, NAMES[k][0], bold), LOOK.soft(left(2) + wide + 17, y + 12, NAMES[k][1], bold),
      );
    }
    redraw(cores, ...shapes);
    const [sandy, , clay] = results;
    f.readout.textContent = om <= 1
      ? `With little organic matter, the sandy bed stores ${Math.round(sandy.mm)} mm of usable water, about ${Math.round(sandy.mm / 5)} hot days’ worth. The clay bed drains under 1 mm an hour.`
      : `At ${om}% organic matter, the sandy bed stores ${Math.round(sandy.mm)} mm of usable water${sandy.more ? `, ${sandy.more} mm more than at 1%` : ''}. The clay bed drains at ${clay.ksat.toFixed(1)} mm an hour, up from 0.8.`;
    if (t.goal === 'more' && om >= 5) t.done();
  };
  f.controls.append(slider('Organic matter', 1, 8, 0.5, om, (v) => `${v}%`, (v) => { om = v; paint(); }, 'organic').node);
  paint();
  return f.node;
});

// ---- Rain ---------------------------------------------------------------------

/** What the lens on each soil's pores says. */
const PORES = ['wide gaps', 'gaps between crumbs', 'only thin films'];

/**
 * For: working out when a bed puddles, which is when rain falls faster than
 * the soil's pores can take it in. A marquee: an hour of rain on 30 cm of soil
 * cut open, with a lens on its pores (painted in rain-art.ts).
 */
export const rainFigure = figure(['puddle'], (ctx, t) => {
  let soil = 0;
  let rate = 10;
  const stateOf = (): Shower => {
    const h = hydraulics(SOILS[soil].mix, 3);
    const s = storm(h, rate, 1);
    return { soil, mix: SOILS[soil].mix, body: SOILS[soil].body, rate, front: Math.min(DEEP, (s.front / 300) * DEEP), pooled: s.pooled, ksat: h.ksat };
  };
  let to = stateOf();
  let [front, pooled, run] = [to.front, to.pooled, 0];
  const art: Stage = stage(BED_W, BED_H, (c) => paintShower(c, art, { ...to, front, pooled }, run), 0.5);
  const f = frame({ drawing: art.node, lines: 3 });
  const over = svg('g');
  art.svg.append(over);
  const water = stir(art.node, ctx, (dt) => { run += dt; art.flow(); }, 6);
  let from = [front, pooled];
  const soak = glide((k) => {
    [front, pooled] = [from[0] + (to.front - from[0]) * k, from[1] + (to.pooled - from[1]) * k];
    art.paint();
  }, 1.4);
  const number = (x: number, name: string, value: string, color?: string) => [LOOK.pale(x, 299, name), LOOK.cream(x, 318, value, { as: 'title', ...(color ? { color } : {}) })];

  const words = () => {
    const s = storm(hydraulics(SOILS[soil].mix, 3), rate, 1);
    const [fell, soaked, stood] = [Math.round(rate), Math.round(s.soaked), Math.round(s.pooled)];
    const wet = Math.round(s.front / 10);
    const y = TOP + to.front;
    const takes = to.ksat < 10 ? to.ksat.toFixed(1) : String(Math.round(to.ksat));
    redraw(over,
      LOOK.cream(12, 22, 'an hour of rain', { edge: SKY_EDGE }),
      ...[10, 20, 30].map((cm) => svg('path', { d: `M0,${TOP + (cm / 30) * DEEP}h9`, stroke: LOOK.color.cream, 'stroke-width': 1.3 })),
      ...[10, 20].map((cm) => LOOK.cream(13, TOP + (cm / 30) * DEEP + 4, `${cm} cm`, { as: 'note', edge: SOIL_EDGE })),
      LOOK.cream(150, y + 17, `wet to ${wet} cm`, { anchor: 'middle', edge: SOIL_EDGE }),
      LOOK.cream(LENS.x, 130, PORES[soil], { anchor: 'middle', edge: SOIL_EDGE }),
      ...number(14, 'rain', `${fell} mm/h`), ...number(104, 'when wet, takes', `${takes} mm/h`), ...number(228, 'soaked in', `${soaked} mm`, '#8cc4ea'), ...number(312, 'pooled', `${stood} mm`, stood ? '#8cc4ea' : undefined),
    );
    const name = SOILS[soil].name;
    f.readout.textContent = s.pooled > 0.5
      ? `${name}: rain fell faster than the pores could take it in. Out of ${fell} mm, ${soaked} mm soaked in while ${stood} mm pooled on top or ran off.`
      : `${name}: all ${fell} mm of the hour’s rain soaked in, wetting the bed ${wet} cm deep.`;
    if (t.goal === 'puddle' && s.pooled > 0.5) t.done();
  };
  const change = (slow: boolean) => {
    from = [front, pooled];
    to = stateOf();
    words();
    water.wake();
    if (slow) { from = [0, 0]; return soak(); }
    [front, pooled] = [to.front, to.pooled];
    art.paint();
  };
  f.controls.append(
    pills('Soil', { options: SOILS.map((s) => s.name), value: soil, onInput: (i) => { soil = i; change(true); } }).node,
    slider('Rain', 2, 60, 1, rate, (v) => `${v} mm/h`, (v) => { rate = v; change(false); }, 'water').node,
  );
  words();
  return f.node;
});

// ---- Drying out ---------------------------------------------------------------

/**
 * For: comparing how many days without rain each soil carries a crop. Three
 * beds soaked once, then drunk at 5 mm a day in a warm summer week: the water a
 * crop can still use, falling to nothing on the day it wilts.
 */
export function dryingDiagram(): { node: HTMLElement } {
  const s = LOOK.still(400, 262);
  const a = axes(LOOK, { x: 34, y: 34, w: 350, h: 166,
    across: { from: 0, to: 14, marks: [0, 2, 4, 6, 8, 10, 12, 14], name: 'days without rain' },
    up: { from: 0, to: 50, marks: [0, 10, 20, 30, 40, 50], name: 'water a plant can still use, mm' } });
  s.svg.append(...a.ground);
  const colors = [LOOK.deep(COL.sand), '#4a3524', LOOK.deep(COL.clay)];
  SOILS.forEach((soil, i) => {
    const h = hydraulics(soil.mix, 3);
    const mm = availableMm(h, 300);
    const last = daysOfWater(h, 300, 5);
    const [nx, ny] = [a.X(1.7), a.Y(mm - 1.7 * 5)];
    s.svg.append(
      a.curve([[0, mm], [last, 0]], colors[i]),
      plant(a.X(last), a.Y(0) - 3, 1, 0.55),
      a.dot(last, 0, colors[i]),
      svg('rect', { x: f1(nx - 23), y: f1(ny - 9), width: 46, height: 18, rx: 4, fill: '#f1f4e2' }),
      LOOK.ink(nx, ny + 5, soil.name, { as: 'title', color: colors[i], anchor: 'middle' }),
      LOOK.ink(a.X(last) + [0, 5, -4][i], a.Y(0) + 34, `day ${Math.round(last)}`, { anchor: 'middle', color: colors[i] }),
    );
  });
  s.svg.append(LOOK.soft(8, a.Y(0) + 34, 'wilts on'));
  return { node: s.node };
}
