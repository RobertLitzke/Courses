// Lesson 7, The pores on old herbarium sheets: a stoma trading water for
// carbon dioxide, and Woodward's falling pore counts.

import { svg } from 'didactics/dom';
import { label, line, redraw, small, still } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { leader, words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, slider } from './kit';
import { DROP, GAS, PALE } from './look';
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

export const woodwardStill = () => {
  const s = still(W, 220);
  const patch = (x: number, n: number, seed: number) => {
    const rng = makeRng(seed);
    const out: SVGElement[] = [svg('rect', { x, y: 40, width: 150, height: 110, fill: '#dbe9cc', rx: 6 })];
    for (let i = 0; i < n; i++) {
      const px = x + 10 + rng() * 130;
      const py = 50 + rng() * 90;
      out.push(svg('ellipse', { cx: px, cy: py, rx: 3.2, ry: 5, fill: '#9cc77e', stroke: COL.leaf, 'stroke-width': 0.8 }), line(px, py - 3, px, py + 3, '#3b4a33', 0.8));
    }
    return out;
  };
  s.svg.append(
    svg('rect', { width: W, height: 220, fill: COL.paper }),
    label(30, 26, 'Herbarium leaves, about 200 years old', { bold: true, size: 'small' }),
    label(220, 26, 'The same species, 1980s', { bold: true, size: 'small' }),
    ...patch(30, 40, 1),
    ...patch(220, 24, 2),
    small(105, 168, 'Pores: 100%', { anchor: 'middle', bold: true }),
    small(295, 168, 'Pores: about 60%', { anchor: 'middle', bold: true }),
    small(105, 184, 'CO₂ about 280 ppm', { anchor: 'middle', fill: COL.co2 }),
    small(295, 184, 'CO₂ about 340 ppm', { anchor: 'middle', fill: COL.co2 }),
    small(200, 210, 'Pores per area of leaf, average of eight tree species, after Woodward (1987).', { anchor: 'middle', soft: true }),
  );
  return { node: s.node };
};
