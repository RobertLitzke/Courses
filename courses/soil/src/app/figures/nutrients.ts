// Lesson 7, feeding plants: the parking spots on clay and humus that hold
// nutrients against the rain, the pH band chart, and where a shortage shows
// on a plant.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { availability, cec, NAMES, NUTRIENTS, SIGNS, ALUMINIUM_PH, type Shortage } from '../../core/nutrients';
import { COL, figure, slider } from './kit';
import { LOOK, WATER } from './look';
import { f1, layer, leafPath } from './pieces';

// ---- Parking spots --------------------------------------------------------------

/** The ions that park, in the order they take their places, and the charges each covers. */
const IONS = [{ name: 'Ca', charge: 2 }, { name: 'K', charge: 1 }, { name: 'Mg', charge: 2 }] as const;

/**
 * For: working out what lets a soil keep its nutrients through rain, and why
 * nitrate goes anyway. The surface clay and humus give is drawn as one slab, as
 * long as its charge: a minus sign for each cmol, with the positive ions
 * sitting on them and nitrate loose in the water, counted as it washes out.
 */
export const parkingFigure = figure(['hold'], (_ctx, t) => {
  const W = 400;
  const H = 296;
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const g = svg('g');
  const [top, below, y0, thick] = [58, 238, 134, 36];
  f.svg.append(
    svg('rect', { x: 0, y: top - 8, width: W, height: below - top + 8, fill: WATER.loose, opacity: 0.2 }),
    svg('path', { d: `M0,${below}H${W}`, stroke: LOOK.color.pale, 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }),
    g,
  );
  let clay = 10;
  let om = 2;
  let rain = 0;
  /** An ion as a disc with its name: cream for the ones that park, a blue ring for nitrate. */
  const ion = (x: number, y: number, name: string, held: boolean) => svg('g', {},
    svg('circle', { cx: f1(x), cy: f1(y), r: held ? 10.8 : 12.6, fill: held ? '#f1e2b8' : '#17364d', stroke: held ? '#1e150d' : '#8cc4ea', 'stroke-width': held ? 1 : 1.8 }),
    LOOK.ink(x, y + 4, name, { anchor: 'middle', color: held ? COL.ink : '#d5ecfa', as: held ? 'name' : 'note' }));
  const paint = () => {
    const c = cec(clay, om);
    const shapes: SVGElement[] = [];
    // Each cmol of charge is 9 units of slab.
    const long = (share: number) => share * 9;
    const [clayW, humusW] = [long(0.5 * clay), long(2 * om)];
    const x0 = (W - clayW - humusW) / 2;
    if (clayW > 1) for (let k = 0; k < 4; k++) shapes.push(svg('path', { d: layer(x0 + (k % 2) * 1.5, y0 + (k * thick) / 4 + 0.6, clayW - 1.5, thick / 4 - 1.2, 40 + k, 0.5), fill: k % 2 ? '#a0492a' : COL.clay }));
    if (humusW > 1) shapes.push(svg('path', { d: layer(x0 + clayW, y0 - 1, humusW, thick + 2, 50, 1.6), fill: '#120b05' }), svg('path', { d: layer(x0 + clayW + 1, y0, Math.max(1, humusW - 2), thick - 3, 52, 1.4), fill: '#3a2917' }));
    // Each named on itself where there is room, or beside it.
    if (clayW > 1) shapes.push(clayW > 40 ? LOOK.cream(x0 + clayW / 2, y0 + thick / 2 + 5, 'clay', { anchor: 'middle', edge: '#7a3219' }) : LOOK.cream(x0 - 10, y0 + thick / 2 + 5, 'clay', { anchor: 'end' }));
    if (humusW > 1) shapes.push(humusW > 50 ? LOOK.cream(x0 + clayW + humusW / 2, y0 + thick / 2 + 5, 'humus', { anchor: 'middle' }) : LOOK.cream(x0 + clayW + humusW + 10, y0 + thick / 2 + 5, 'humus'));
    let place = 0;
    for (let i = 0; place + IONS[i % 3].charge <= Math.round(c) + 0.01; i++) {
      const { name, charge } = IONS[i % 3];
      // Two on the top face, then two below, so both fill from the left together.
      const face = i % 2;
      const x = x0 + 9 * (place + charge / 2);
      const y = face ? y0 + thick : y0;
      for (let k = 0; k < charge; k++) shapes.push(LOOK.cream(x + (k - (charge - 1) / 2) * 9, face ? y - 3 : y + 10, '−', { anchor: 'middle' }));
      shapes.push(ion(x, face ? y + 10 : y - 10, name, true));
      place += charge;
    }
    if (c < 0.5) shapes.push(LOOK.pale(W / 2, y0 + 20, 'no clay, no humus: nowhere to park', { anchor: 'middle' }));
    // Sixteen nitrates to start with: those the rain has taken are lined up below the roots.
    const left = Math.exp(-rain / 4);
    const stay = Math.round(16 * left);
    const rng = makeRng(5);
    const spots = Array.from({ length: 16 }, (_, i) => ({ x: 26 + ((i * 5) % 8) * 49.5 + (rng() - 0.5) * 8, y: i < 8 ? 78 + (i % 2) * 13 : 206 + (i % 2) * 14, order: (i * 7) % 16 }));
    let gone = 0;
    for (const s of spots) shapes.push(s.order < stay ? ion(s.x, s.y, 'NO₃', false) : ion(18 + (gone % 8) * 29, below + 15 + Math.floor(gone++ / 8) * 26, 'NO₃', false));
    shapes.push(
      LOOK.cream(12, 18, 'held on the surface: calcium, magnesium, potassium'),
      LOOK.cream(12, 35, 'loose in the water: nitrate', { color: '#8cc4ea' }),
      ...Array.from({ length: Math.ceil(rain / 2) }, (_, i) => svg('path', { d: `M${f1(10 + ((i * 147) % 380))},${46 + ((i * 5) % 8)}l-2.4,11`, stroke: '#b9dff2', 'stroke-width': 1.8, 'stroke-linecap': 'round' })),
      LOOK.pale(388, below + 20, gone ? 'washed below the roots:' : 'below the roots', { anchor: 'end' }), ...(gone ? [LOOK.cream(388, below + 40, `${gone} of 16`, { as: 'title', anchor: 'end' })] : []),
    );
    redraw(g, ...shapes);
    f.readout.textContent = `Cation exchange capacity: ${Math.round(c)} cmol+/kg. ${rain > 0 ? `After ${rain} cm of rain, ${Math.round(left * 100)}% of the dissolved nitrate remains in the root zone${c > 0.5 ? ', while ions held on clay and humus stay put' : ', and there is no clay or humus to hold anything else'}.` : 'Move the rain slider to see how nitrate leaches out.'}`;
    if (t.goal === 'hold' && c >= 15) t.done();
  };
  f.controls.append(
    slider('Clay', 0, 50, 1, clay, (v) => `${v}%`, (v) => { clay = v; paint(); }, 'clay').node,
    slider('Organic matter', 0, 8, 0.5, om, (v) => `${v}%`, (v) => { om = v; paint(); }, 'organic').node,
    slider('Rain', 0, 20, 1, 0, (v) => `${v} cm`, (v) => { rain = v; paint(); }, 'water').node,
  );
  paint();
  return f.node;
});

// ---- pH -----------------------------------------------------------------------

/** The bands in the order plants need them, most first. */
const GROUPS = [{ say: 'needed most', from: 0, to: 3, fill: '#4f7d30' }, { say: 'needed in part', from: 3, to: 6, fill: '#7fa24c' }, { say: 'needed in traces', from: 6, to: 12, fill: '#a8b46a' }] as const;

/** For: finding the pH where the most nutrients are in reach, and which run short to either side. Each nutrient is a band as thick as roots find it easy to reach. */
export function phDiagram(): { node: HTMLElement } {
  const s = LOOK.still(400, 356);
  const [x0, x1, y0, rowH, gap] = [98, 388, 47, 20, 9];
  const X = (ph: number) => x0 + ((ph - 4) / 5) * (x1 - x0);
  const yOf = (i: number) => y0 + i * rowH + GROUPS.findIndex((g) => i < g.to) * gap + rowH / 2;
  const floor = yOf(NUTRIENTS.length - 1) + rowH / 2 + 5;
  s.svg.append(
    svg('rect', { x: X(6), y: y0 - 8, width: X(7) - X(6), height: floor - y0 + 8, fill: '#ffffff', opacity: 0.75 }),
    svg('rect', { x: X(4), y: y0 - 8, width: X(ALUMINIUM_PH) - X(4), height: floor - y0 + 8, fill: COL.clay, opacity: 0.14 }),
    LOOK.ink(X(6.5), y0 - 14, 'most vegetables', { anchor: 'middle', color: LOOK.deep(COL.good) }),
    LOOK.ink(X(4), y0 - 28, 'aluminium', { color: LOOK.deep(COL.clay), as: 'note' }), LOOK.ink(X(4), y0 - 14, 'harms roots', { color: LOOK.deep(COL.clay), as: 'note' }),
  );
  NUTRIENTS.forEach((n, i) => {
    const yc = yOf(i);
    const upper: string[] = [];
    const lower: string[] = [];
    for (let ph = 4; ph <= 9.001; ph += 0.1) {
      const a = availability(n, ph) * (rowH / 2 - 1.2);
      upper.push(`${f1(X(ph))},${f1(yc - a)}`);
      lower.unshift(`${f1(X(ph))},${f1(yc + a)}`);
    }
    const group = GROUPS.find((g) => i < g.to)!;
    s.svg.append(svg('polygon', { points: [...upper, ...lower].join(' '), fill: group.fill, 'fill-opacity': 0.9 }), LOOK.ink(x0 - 8, yc + 4, NAMES[n], { anchor: 'end', as: 'note' }));
  });
  s.svg.append(svg('path', { d: `M${x0},${floor}H${x1}`, stroke: COL.ink, 'stroke-width': 1.3 }));
  for (let ph = 4; ph <= 9; ph++) s.svg.append(svg('path', { d: `M${f1(X(ph))},${floor}v5`, stroke: COL.ink, 'stroke-width': 1.2 }), LOOK.soft(X(ph), floor + 18, String(ph), { anchor: 'middle' }));
  s.svg.append(LOOK.ink(X(4) - 4, floor + 34, 'acid'), LOOK.ink(X(6.5), floor + 34, 'pH', { anchor: 'middle' }), LOOK.ink(X(9) + 4, floor + 34, 'alkaline', { anchor: 'end' }));
  return { node: s.node };
}

// ---- Where it shows -------------------------------------------------------------

/** A leaf from (x, y), pointing `dir` (-1 left, 1 right), in the colors of a shortage: its blade, its veins and, when that is the sign, its edge. */
function leaf(x: number, y: number, dir: number, size: number, body: string, vein: string, edge?: string): SVGElement {
  const [L, wide, turn] = [50 * size, 17 * size, dir > 0 ? -12 : 192];
  const a = (turn * Math.PI) / 180;
  const at = (u: number, v: number) => `${f1(x + Math.cos(a) * u - Math.sin(a) * v)},${f1(y + Math.sin(a) * u + Math.cos(a) * v)}`;
  let ribs = '';
  for (let k = 1; k <= 4; k++) for (const s of [-1, 1]) ribs += `M${at(L * (0.1 + k * 0.16), 0)}L${at(L * (0.22 + k * 0.17), s * wide * [0.5, 0.55, 0.48, 0.3][k - 1])}`;
  return svg('g', { 'stroke-linecap': 'round' },
    svg('path', { d: leafPath(x, y, L, wide, turn), fill: edge ?? body }),
    svg('path', { d: edge ? leafPath(x + (Math.cos(a) * L) * 0.05, y + (Math.sin(a) * L) * 0.05, L * 0.84, wide * 0.72, turn) : '', fill: body }),
    svg('path', { d: `M${at(0, 0)}L${at(L * 0.93, 0)}`, stroke: vein, 'stroke-width': 2 }), svg('path', { d: ribs, stroke: vein, 'stroke-width': 1.3 }));
}

const SHORTAGES: Shortage[] = ['N', 'P', 'K', 'Mg', 'Fe', 'Ca'];
const HEALTHY = { leaf: '#5f8f3a', vein: '#477029' };

/** For: telling which nutrient is short from which leaves change first and how. Six plants, each short of one: the oldest leaves are at the bottom. */
export function leafDiagram(): { node: HTMLElement } {
  const s = LOOK.still(400, 342);
  SHORTAGES.forEach((n, k) => {
    const sign = SIGNS[n];
    const cx = 68 + (k % 3) * 132;
    const base = 128 + Math.floor(k / 3) * 166;
    const old = sign.where === 'old';
    // A bracket beside the leaves that change.
    const [ya, yb] = old ? [base - 50, base - 2] : [base - 106, base - 56];
    s.svg.append(
      svg('rect', { x: cx - 58, y: ya, width: 116, height: yb - ya, rx: 8, fill: '#ffffff', opacity: 0.62 }),
      svg('path', { d: `M${cx},${base}C${cx - 2},${base - 40} ${cx + 2},${base - 70} ${cx},${base - 104}`, stroke: '#6f9142', 'stroke-width': 3.4, fill: 'none', 'stroke-linecap': 'round' }),
    );
    for (let i = 0; i < 4; i++) {
      const y = base - 10 - i * 26;
      const sick = old === (i < 2);
      const [body, vein, edge] = sick ? [sign.leaf, sign.vein, sign.edge] : [HEALTHY.leaf, HEALTHY.vein, undefined];
      const size = 1.04 - i * 0.14;
      s.svg.append(leaf(cx - 1, y, -1, size, body, vein, edge), leaf(cx + 1, y - 5, 1, size, body, vein, edge));
    }
    s.svg.append(LOOK.ink(cx, base + 19, NAMES[n], { anchor: 'middle', as: 'title' }), LOOK.soft(cx, base + 34, old ? 'old leaves first' : 'new leaves first', { anchor: 'middle' }));
  });
  return { node: s.node };
}
