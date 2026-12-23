// Lesson 7, The pores on old herbarium sheets: a stoma trading water for
// carbon dioxide, and Woodward's falling pore counts.

import { svg } from 'didactics/dom';
import { label, line, redraw, small, still } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { leader, words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, guessFirst, slider } from './kit';
import { CX, GAS, H as ART_H, NAMED, paintPore, poreWidth, SKIN, STRIP, tallyX, VAPOR } from './stoma-art';

const W = 400;
/** The baseline of the tally's numbers. */
const H_AXIS = 333;

export interface Weather {
  /** 0 dark to 1 full sun. */
  light: number;
  /** 0 cool, humid air to 1 hot, very dry air. */
  dryAir: number;
  /** 0 dry to 1 wet soil. */
  soil: number;
  /** Carbon dioxide outside, ppm. */
  co2: number;
}

/** How open the pore is (0 to 1), and the water lost per carbon dioxide gained. */
export function stoma(w: Weather) {
  const open = Math.max(0.03, (0.1 + 0.9 * w.light) * Math.min(1, w.soil * 1.6) * (1 - 0.6 * w.dryAir) * Math.min(1.3, Math.sqrt(400 / w.co2)));
  // Water vapour: the leaf's inside is saturated (2.3% at 20 °C, more on a hot day); outside air holds less the drier it is.
  const vapourGap = 2.3 + 2 * w.dryAir - (1.8 - 1.4 * w.dryAir);
  // Carbon dioxide: inside the leaf it is drawn down to about 65% of outside, in light.
  const co2Gap = (w.co2 / 1e4) * (w.light > 0.05 ? 0.35 : 0.01);
  const ratio = (1.6 * vapourGap) / co2Gap;
  return { open, water: open * 1.6 * vapourGap, carbon: open * co2Gap * 40, ratio };
}

export const stomaFigure = figure(['trade'], (ctx, t) => {
  const w: Weather = { light: 0.8, dryAir: 0.3, soil: 0.8, co2: 400 };
  let drift = 0;
  /** Whether the last thing moved opens or shuts the pore without changing the price. */
  let poreOnly = false;
  const art: Stage = stage(W, ART_H, (c) => {
    const s = stoma(w);
    paintPore(c, art, { ...w, ...s, ratio: w.light > 0.05 ? s.ratio : 0, drift });
  }, 0.45);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);
  const paint = () => {
    const s = stoma(w);
    const lit = w.light > 0.05;
    const edge = CX - poreWidth(s.open) / 2;
    redraw(g,
      words(14, 34, lit ? `${Math.round(s.ratio)}` : 'Dark', { as: 'figure' }),
      words(15, 54, lit ? 'water molecules lost' : 'hardly any CO₂ goes in'),
      lit ? words(15, 70, 'for each CO₂ gained') : null,
      words(CX + 46, 40, 'water out', { color: VAPOR }),
      leader(76, 98, edge - 14, SKIN - 2),
      words(14, 95, s.open > 0.6 ? 'pore open' : s.open > 0.25 ? 'pore half shut' : 'pore nearly shut'),
      words(14, 185, 'guard cell'),
      leader(82, 181, edge - 24, SKIN + 14),
      words(CX, 230, 'damp air', { as: 'note', anchor: 'middle' }),
      words(NAMED[0] + 9, NAMED[1] + 4, 'CO₂', { color: GAS }),
      // The tally's hundreds.
      ...(lit ? [100, 200, 300, 400, 500, 600, 700, 800].map((n) => words(tallyX(n), H_AXIS, `${n}`, { as: 'note', anchor: 'middle', edge: 'none', color: n === 300 ? '#ffd98a' : n <= s.ratio ? VAPOR : '#7f9488' })) : []),
      lit ? svg('line', { x1: tallyX(300) + 1, x2: tallyX(300) + 1, y1: STRIP + 4, y2: STRIP + 50, stroke: '#ffd98a', 'stroke-width': 1.6 }) : null,
      lit ? words(3, H_AXIS, '1 CO₂', { as: 'note', edge: 'none', color: GAS }) : words(14, STRIP + 34, 'No sugar to make, so no price to count.', { as: 'note', edge: 'none' }),
    );
    art.paint();
    if (!open()) return;
    f.readout.textContent = w.light <= 0.05
      ? 'In the dark there is no sugar to make, so the guard cells close the pore and the leaf loses little water.'
      : w.soil < 0.4
        ? 'Dry soil: the roots signal the leaf, and the pore closes to save water, even though that starves the leaf of carbon dioxide.'
        : `The leaf loses about ${Math.round(s.ratio)} molecules of water for every molecule of carbon dioxide it gains${w.dryAir > 0.6 ? '. In dry air the pore narrows, but every molecule of carbon dioxide still costs more water' : poreOnly ? '. Light and soil water change how far the pore opens, not that price' : ''}.`;
    if (w.light > 0.05 && s.ratio >= 300) t.done();
  };
  const air = stir(art.node, ctx, (dt) => { drift += dt * 4; art.flow(); }, 3);
  const l = slider('Light', 0, 1, 0.05, w.light, (v) => `${Math.round(v * 100)}%`, (v) => { w.light = v; poreOnly = true; paint(); air.wake(); }, 'light');
  const d = slider('Hot, dry air', 0, 1, 0.05, w.dryAir, (v) => `${Math.round(v * 100)}%`, (v) => { w.dryAir = v; poreOnly = false; paint(); air.wake(); }, 'heat');
  const s = slider('Soil water', 0, 1, 0.05, w.soil, (v) => `${Math.round(v * 100)}%`, (v) => { w.soil = v; poreOnly = true; paint(); air.wake(); }, 'water');
  const c = slider('CO₂ outside', 200, 800, 10, w.co2, (v) => `${v} ppm`, (v) => { w.co2 = v; poreOnly = false; paint(); air.wake(); }, 'co2');
  f.controls.append(l.node, d.node, s.node, c.node);
  const open = guessFirst(t, f, {
    ask: 'The air turns hot and very dry. Does the leaf open its pores wider to get more carbon dioxide, or close them?',
    options: ['Opens them wider', 'Closes them partly', 'Leaves them as they are'],
    answer: 1,
    reveal: 'done',
    sliders: [l, d, s, c],
    after: () => paint(),
  });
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
