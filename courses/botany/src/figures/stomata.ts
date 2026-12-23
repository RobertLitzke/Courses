// Lesson 7, The pores on old herbarium sheets: a stoma trading water for
// carbon dioxide, and Woodward's falling pore counts.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { leader, words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, slider } from './kit';
import { DROP, GAS, INK, LOOK, PALE } from './look';
import { bar, shape } from './plate';
import { CX, EYE, H as ART_H, NAMED, paintPore, poreWidth, SKIN, STRIP, tallyX } from './stoma-art';

const W = 400;

export interface Weather {
  /** 0 dark to 1 full sun. */
  light: number;
  /** 0 cool, humid air to 1 hot, very dry air. */
  dryAir: number;
  /** Carbon dioxide outside, ppm. */
  co2: number;
}

/** How open the pore is (0 to 1), the water vapor inside and outside (percent), and the water lost per carbon dioxide gained. */
export function stoma(w: Weather) {
  const open = Math.max(0.03, (0.1 + 0.9 * w.light) * (1 - 0.6 * w.dryAir) * Math.min(1.3, Math.sqrt(400 / w.co2)));
  // The leaf's inside is saturated (2.3% at 20 °C, more on a hot day); outside air holds less the drier it is.
  const inside = 2.3 + 2 * w.dryAir;
  const outside = 1.8 - 1.4 * w.dryAir;
  // Inside the leaf carbon dioxide is drawn down to about 65% of outside, in light.
  const co2Gap = (w.co2 / 1e4) * (w.light > 0.05 ? 0.35 : 0.01);
  const ratio = (1.6 * (inside - outside)) / co2Gap;
  return { open, inside, outside, water: open * 1.6 * (inside - outside), carbon: open * co2Gap * 40, ratio };
}

/** What the reader should work out: water and carbon dioxide share one hole, so the price in water is set by how
 *  dry the air is and how much carbon dioxide it holds, and opening or shutting the pore only changes the rate. */
export const stomaFigure = figure(['trade'], (ctx, t) => {
  const w: Weather = { light: 0.8, dryAir: 0.2, co2: 400 };
  let drift = 0;
  let moved: keyof Weather | null = null;
  const art: Stage = stage(W, ART_H, (c) => {
    const s = stoma(w);
    paintPore(c, art, { ...w, ...s, ratio: w.light > 0.05 ? s.ratio : 0, drift });
  }, 0.4);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);
  const say = (lit: boolean, price: number) => !lit
    ? 'In the dark there is no sugar to make. The guard cells shut the pore, and the leaf loses little water.'
    : moved === 'light'
      ? `Light sets how far the pore opens. Water and carbon dioxide both speed up or slow down, so the price stays at ${price} to 1.`
      : moved === 'dryAir'
        ? w.dryAir > 0.5
          ? `Dry air pulls water out harder. The pore narrows to save water, yet each CO₂ now costs ${price} molecules of water.`
          : `In damp air water has less push out of the leaf. Each CO₂ costs ${price} molecules of water.`
        : moved === 'co2'
          ? `${w.co2 > 400 ? 'Richer air pushes more CO₂ in, so a narrower pore will do' : w.co2 < 400 ? 'Thin air pushes less CO₂ in, so the pore opens wider' : 'This is close to the air of today'}. Each CO₂ costs ${price} molecules of water.`
          : `Both gases use the same hole. For each CO₂ that comes in, about ${price} molecules of water get out.`;
  const paint = () => {
    const s = stoma(w);
    const lit = w.light > 0.05;
    const half = poreWidth(s.open) / 2;
    const price = Math.round(s.ratio);
    redraw(g,
      words(14, 19, lit ? 'light' : 'night', { as: 'note' }),
      words(8, 169, 'vein: water in', { color: DROP }),
      words(CX, 134, 'damp air', { as: 'note', anchor: 'middle' }),
      words(CX, 149, `${s.inside.toFixed(1)}% water`, { color: DROP, anchor: 'middle' }),
      words(14, 214, 'guard cell'),
      leader(80, 210, CX - half - 22, SKIN + 5),
      words(14, 251, lit ? `${price}` : 'Dark', { as: 'figure' }),
      words(15, 269, lit ? 'water molecules' : 'hardly any'),
      words(15, 284, lit ? 'for each CO₂ in' : 'CO₂ goes in'),
      words(NAMED[0] + 9, NAMED[1] + 4, 'CO₂', { color: GAS }),
      words(EYE.x, EYE.y + EYE.r - 71, s.open > 0.6 ? 'pore open' : s.open > 0.25 ? 'half shut' : 'nearly shut', { anchor: 'middle' }),
      words(CX, 284, `outside: ${s.outside.toFixed(1)}% water`, { color: DROP, anchor: 'middle' }),
      // The count's hundreds.
      ...(lit ? [100, 200, 300, 400, 500, 600, 700, 800].map((n) => words(tallyX(n), ART_H - 5, `${n}`, { as: 'note', anchor: 'middle', edge: 'none', color: n === 300 ? '#ffe08a' : n <= s.ratio ? DROP : '#8fa596' })) : []),
      lit ? svg('line', { x1: tallyX(300) + 1, x2: tallyX(300) + 1, y1: STRIP + 4, y2: STRIP + 49, stroke: '#ffe08a', 'stroke-width': 1.6 }) : null,
      lit ? words(3, ART_H - 5, '1 CO₂', { as: 'note', edge: 'none', color: GAS }) : words(14, STRIP + 34, 'No sugar to make, so no price to count.', { as: 'note', edge: 'none', color: PALE }),
    );
    art.paint();
    f.readout.textContent = say(lit, price);
    if (lit && s.ratio >= 300) t.done();
  };
  const air = stir(art.node, ctx, (dt) => { drift += dt * 4; art.flow(); }, 3);
  const set = (k: keyof Weather) => (v: number) => { w[k] = v; moved = k; paint(); air.wake(); };
  f.controls.append(
    slider('Light', 0, 1, 0.05, w.light, (v) => (v <= 0.05 ? 'dark' : v < 0.4 ? 'deep shade' : v < 0.75 ? 'cloudy' : 'sunny'), set('light'), 'light').node,
    slider('Air', 0, 1, 0.05, w.dryAir, (v) => (v < 0.15 ? 'cool and damp' : v < 0.4 ? 'mild' : v < 0.7 ? 'warm and dry' : 'hot and very dry'), set('dryAir'), 'heat').node,
    slider('CO₂ outside', 200, 800, 10, w.co2, (v) => `${v} ppm`, set('co2'), 'co2').node,
  );
  paint();
  return f.node;
});

// ---- Woodward's counts ---------------------------------------------------------------------------

/** Pores strewn over a patch without touching: the first `n` places a fixed run of chance finds free. */
function strewn(n: number, w: number, h: number, seed: number, apart: number): P[] {
  const rng = makeRng(seed);
  const out: P[] = [];
  for (let i = 0; i < 6000 && out.length < n; i++) {
    const p: P = [10 + rng() * (w - 20), 11 + rng() * (h - 22)];
    if (out.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > apart)) out.push(p);
  }
  return out;
}

/** What the reader should work out: as the air gained carbon dioxide, the same kinds of tree came to need fewer pores. */
export const woodwardStill = () => {
  const s = LOOK.still(W, 282);
  const { ink, soft, deep } = LOOK;
  const patch = (x: number, n: number, seed: number) => {
    const [y, w, h] = [44, 180, 116];
    return [
      ...shape([[x, y], [x, y], [x + w / 2, y - 1], [x + w, y], [x + w, y], [x + w + 1, y + h / 2], [x + w, y + h], [x + w, y + h], [x + w / 2, y + h + 1], [x, y + h], [x, y + h], [x - 1, y + h / 2]], COL.leaf, 0.24, 1.8),
      ...strewn(n, w, h, seed, 16).flatMap(([px, py], i) => {
        const [gx, gy] = [x + px, y + py];
        const turn = (i * 67) % 180;
        return [svg('g', { transform: `rotate(${turn} ${gx.toFixed(1)} ${gy.toFixed(1)})` },
          svg('ellipse', { cx: gx.toFixed(1), cy: gy.toFixed(1), rx: 6, ry: 7.4, fill: COL.leaf, 'fill-opacity': 0.7, stroke: INK, 'stroke-width': 1.1 }),
          svg('path', { d: `M${gx.toFixed(1)},${(gy - 7.4).toFixed(1)} v14.8`, stroke: INK, 'stroke-width': 0.8 }),
          svg('ellipse', { cx: gx.toFixed(1), cy: gy.toFixed(1), rx: 1.9, ry: 4.4, fill: '#f3f7e2', stroke: INK, 'stroke-width': 0.9 }))];
      }),
    ];
  };
  const pair = (y: number, name: string, a: number, b: number, unit: string, color: string, max: number) => [
    ink(12, y + 10, name, { color: deep(color) }),
    ...bar(112, y, 92, a / max, color, 12), soft(112, y + 27, `${a}${unit}`),
    ...bar(270, y, 92, b / max, color, 12), soft(270, y + 27, `${b}${unit}`),
  ];
  s.svg.append(
    ink(12, 20, 'About 200 years ago'), soft(12, 35, 'pressed leaves'), ink(208, 20, '1980s'), soft(208, 35, 'the same eight kinds of tree'),
    ...patch(12, 40, 1), ...patch(208, 24, 2),
    ...pair(178, 'pores', 100, 60, '%', COL.leaf, 100),
    ...pair(222, 'CO₂ in the air', 280, 345, ' ppm', COL.co2, 345),
    soft(12, 274, 'Pores per area of leaf, on average. Woodward, 1987.'),
  );
  return { node: s.node };
};
