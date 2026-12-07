// Lesson 13: how a melt's cooling decides its crystals, and its make-up its
// colour. The reader picks a melt (pale, middle or dark, by its share of dark
// minerals), how long it takes to cool, and whether it stays deep or erupts
// halfway through. The view is a lens patch about 3 cm across.
//
// The model is the rule of thumb, not a calculation: crystals start at a rate
// that rises with how fast the melt cools, so slow cooling gives few, large
// crystals. Size by cooling time: a day gives glass, a year about 0.1 mm, a
// century 0.5 mm, ten thousand years 2 mm, a million years 5 mm. Erupting
// halfway freezes the crystals grown so far (as large scattered crystals,
// "phenocrysts") in a fine-grained or glassy ground: a porphyry.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { label, redraw } from 'didactics/draw';
import { COL, choices, figure, frame, slider } from './kit';
import { cells, pickColour } from './textures';

export type Melt = 'pale' | 'middle' | 'dark';
export const MELTS: Melt[] = ['pale', 'middle', 'dark'];
export const TIMES = ['a day', 'a year', 'a century', '10,000 years', 'a million years'];
/** Crystal size in mm for each cooling time; 0 is glass. */
export const SIZE_MM = [0, 0.1, 0.5, 2, 5];

const MINERALS: Record<Melt, { colours: string[]; weights: number[] }> = {
  // Quartz, pink and white feldspar, a little black mica.
  pale: { colours: ['#c9cdd0', '#e3a58e', '#e6e2d6', '#2b2a28'], weights: [0.3, 0.32, 0.28, 0.1] },
  // White plagioclase and black hornblende, salt and pepper.
  middle: { colours: ['#e6e2d6', '#d8d2c4', '#26342b', '#2b2a28'], weights: [0.35, 0.25, 0.25, 0.15] },
  // Grey plagioclase and dark pyroxene, a little olivine.
  dark: { colours: ['#9a968c', '#2f2b28', '#1e1d1b', '#617b3c'], weights: [0.35, 0.35, 0.22, 0.08] },
};
const GLASS: Record<Melt, string> = { pale: '#5a5250', middle: '#2e2c2a', dark: '#1c1b1a' };

const NAMES: Record<Melt, [string, string]> = {
  pale: ['granite', 'rhyolite'],
  middle: ['diorite', 'andesite'],
  dark: ['gabbro', 'basalt'],
};

export type Result = { kind: 'glass' | 'fine' | 'coarse' | 'porphyry'; name: string };

/** What the melt becomes: cooled for TIMES[step], erupting halfway or not. */
export function rockFrom(melt: Melt, step: number, erupts: boolean): Result {
  const mm = SIZE_MM[step];
  if (erupts && step >= 3) return { kind: 'porphyry', name: `${NAMES[melt][1]} porphyry` };
  if (mm === 0) return { kind: 'glass', name: melt === 'pale' ? 'obsidian' : 'volcanic glass' };
  if (mm < 1 || erupts) return { kind: 'fine', name: NAMES[melt][1] };
  return { kind: 'coarse', name: NAMES[melt][0] };
}

const W = 400;
const H = 250;
const PX_PER_MM = 10;

export const coolingFigure = figure(['porphyry'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let melt: Melt = 'pale';
  let step = 1;
  let erupts = false;
  const seen = new Set<Result['kind']>();

  const paint = () => {
    const rng = makeRng(7 + step * 3 + MELTS.indexOf(melt));
    const x0 = 20;
    const y0 = 34;
    const w = 270;
    const h = 190;
    const r = rockFrom(melt, step, erupts);
    const m = MINERALS[melt];
    const view = svg('g', { 'clip-path': 'url(#cool-clip)' });
    const clip = svg('clipPath', { id: 'cool-clip' });
    clip.append(svg('rect', { x: x0, y: y0, width: w, height: h, rx: 10 }));
    const defs = svg('defs');
    defs.append(clip);
    const ground = erupts ? 0.5 : SIZE_MM[step];
    if (ground === 0 || (erupts && step <= 1)) {
      view.append(svg('rect', { x: x0, y: y0, width: w, height: h, fill: GLASS[melt] }));
    } else {
      const px = Math.max(2.2, ground * PX_PER_MM);
      cells(view, rng, x0, y0, w, h, px, px, () => pickColour(rng, m.colours, m.weights));
    }
    if (r.kind === 'porphyry') {
      // Large crystals grown deep down, scattered in the fine ground.
      const big = SIZE_MM[step - 1] * PX_PER_MM * 0.9 + 10;
      for (let k = 0; k < 9; k++) {
        const cx = x0 + 20 + rng() * (w - 40);
        const cy = y0 + 16 + rng() * (h - 32);
        const a = rng() * 180;
        view.append(svg('rect', { x: cx - big / 2, y: cy - big / 4, width: big, height: big / 2, fill: melt === 'pale' ? '#e3a58e' : '#e6e2d6', stroke: 'rgba(0,0,0,0.4)', transform: `rotate(${a.toFixed(0)} ${cx.toFixed(1)} ${cy.toFixed(1)})` }));
      }
    }
    redraw(g, defs, view,
      svg('rect', { x: x0, y: y0, width: w, height: h, rx: 10, fill: 'none', stroke: COL.ink, 'stroke-width': 1.5 }),
      label(16, 18, 'Through the lens, about 3 cm across', { bold: true }),
      label(302, 60, 'crystals', { size: 'small', soft: true }),
      label(302, 76, r.kind === 'glass' ? 'none: glass' : r.kind === 'porphyry' ? 'large in fine' : `about ${SIZE_MM[step]} mm`, { size: 'small', bold: true }),
      label(302, 110, 'the rock', { size: 'small', soft: true }),
      label(302, 126, r.name, { size: 'small', bold: true }),
    );
    f.readout.textContent = r.kind === 'glass'
      ? 'Cooled in a day, the melt had no time to grow crystals and froze as glass.'
      : r.kind === 'porphyry'
        ? 'Large crystals grew slowly deep down; then the melt erupted and the rest froze fast around them as a fine ground. That two-speed rock is a porphyry.'
        : r.kind === 'fine'
          ? erupts
            ? 'Erupted before anything had grown large, the whole melt froze fast into tiny crystals.'
            : `Cooled in ${TIMES[step]}, many crystals started at once and none grew large: a fine-grained rock, ${r.name}.`
          : `Cooled over ${TIMES[step]}, few crystals started and each grew large: a coarse-grained rock, ${r.name}.`;
    seen.add(r.kind);
    if (seen.has('coarse') && seen.has('porphyry')) t.done();
  };

  const meltPick = choices(['Pale melt', 'Middle melt', 'Dark melt'], (i) => { melt = MELTS[i]; paint(); });
  const time = slider('Time to cool', { min: 0, max: 4, step: 1, value: step, show: (v) => TIMES[v], onInput: (v) => { step = v; paint(); }, color: 'cool' });
  const erupt = choices(['Stays deep', 'Erupts halfway'], (i) => { erupts = i === 1; paint(); });
  f.controls.append(meltPick.node, time.node, erupt.node);
  meltPick.pick(0);
  erupt.pick(0);
  return f.node;
});
