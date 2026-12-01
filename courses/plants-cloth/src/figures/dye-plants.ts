// Lesson 4, dye plants: two figures.
//
// 'bomb': one leaf cell of an indigo plant. Colourless indican is stored in
// the vacuole, and the enzyme that cuts its glucose off sits in the
// chloroplasts. Crushing or steeping breaks the compartments, the enzyme frees
// indoxyl (near colourless, the steep water a clear yellow-green), and beating
// the liquid in air joins pairs of indoxyl into blue indigotin. Scald the
// leaves first and the enzyme is dead, so no indoxyl and no blue.
// Guess first; goal 'blue': indigo made, and the scalded leaf tried.
//
// 'plants' (still): five dye plants, the part used, the colour, the compound
// family and its likely job in the plant.

import { el, svg } from 'didactics/dom';
import { label, redraw, still } from 'didactics/draw';
import { COL, animate, figure, frame, guessFirst, tint } from './kit';

type Stage = 'leaf' | 'steeped' | 'beaten';

/** What forms, as shares of the indican stored: indoxyl freed by the enzyme, then indigotin made in air. */
export function bombState(stage: Stage, scalded: boolean, time: number): { indican: number; indoxyl: number; indigo: number } {
  if (stage === 'leaf' || scalded) return { indican: 1, indoxyl: 0, indigo: 0 };
  const freed = Math.min(1, time / 3);
  if (stage === 'steeped') return { indican: 1 - freed, indoxyl: freed, indigo: 0 };
  const blue = Math.min(1, time / 3);
  return { indican: 0, indoxyl: 1 - blue, indigo: blue };
}

export const bombFigure = figure(['blue'], (ctx, t) => {
  const W = 480;
  const H = 220;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let stage: Stage = 'leaf';
  let scalded = false;
  let time = 0;
  const tried = { blue: false, scald: false };

  const dots = (n: number, x: number, y: number, w: number, h: number, fill: string, seed: number, r = 3) => {
    const out: SVGElement[] = [];
    for (let i = 0; i < n; i++) {
      const px = x + ((i * 37 + seed * 11) % w);
      const py = y + ((i * 23 + seed * 7) % h);
      out.push(svg('circle', { cx: px, cy: py, r, fill }));
    }
    return out;
  };

  const paint = () => {
    const s = bombState(stage, scalded, time);
    const parts: SVGElement[] = [];
    const broken = stage !== 'leaf';
    // The water behind, tinted by what is in it.
    const water = stage === 'leaf' ? tint(COL.water, 0.08) : s.indigo > 0.05 ? tint(COL.indigo, 0.15 + 0.6 * s.indigo) : tint(COL.indoxyl, 0.1 + 0.45 * s.indoxyl);
    parts.push(svg('rect', { x: 0, y: 0, width: 300, height: H, fill: water }));
    // The cell: a wall, a big vacuole, chloroplasts round the edge.
    const cx = 150;
    const cy = 104;
    if (!broken) {
      parts.push(svg('rect', { x: cx - 120, y: cy - 78, width: 240, height: 156, rx: 18, fill: tint(COL.leaf, 0.18), stroke: COL.leaf, 'stroke-width': 4 }),
        svg('rect', { x: cx - 92, y: cy - 52, width: 184, height: 104, rx: 30, fill: COL.paper, stroke: tint(COL.ink, 0.35) }),
        label(cx, cy - 34, 'vacuole: indican', { size: 'small', anchor: 'middle', bold: true }));
      parts.push(...dots(26, cx - 80, cy - 24, 160, 66, tint(COL.ink, 0.25), 1, 2.6));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const x = cx + 106 * Math.cos(a);
        const y = cy + 66 * Math.sin(a);
        parts.push(svg('ellipse', { cx: x, cy: y, rx: 11, ry: 6, fill: COL.leaf }));
        parts.push(svg('circle', { cx: x, cy: y, r: 2.4, fill: scalded ? COL.soft : COL.enzyme }));
      }
      parts.push(label(cx, cy + 96, 'chloroplasts, holding the enzyme', { size: 'small', anchor: 'middle', soft: true }));
    } else {
      // The cell broken open: fragments, and its contents loose in the water.
      for (let i = 0; i < 7; i++) parts.push(svg('path', { d: `M${40 + i * 36} ${30 + (i % 3) * 52} q 14 -10 26 2`, fill: 'none', stroke: COL.leaf, 'stroke-width': 4, 'stroke-linecap': 'round' }));
      for (let i = 0; i < 6; i++) parts.push(svg('ellipse', { cx: 50 + i * 42, cy: 190 - (i % 2) * 18, rx: 9, ry: 5, fill: tint(COL.leaf, 0.7) }));
      parts.push(...dots(Math.round(26 * s.indican), 30, 40, 240, 130, tint(COL.ink, 0.25), 2, 2.6));
      parts.push(...dots(Math.round(26 * s.indoxyl), 30, 40, 240, 130, COL.indoxyl, 3, 3));
      parts.push(...dots(Math.round(14 * s.indigo), 30, 40, 240, 130, COL.indigo, 4, 4.2));
      if (!scalded) parts.push(...dots(8, 40, 50, 220, 110, COL.enzyme, 5, 2.2));
      else parts.push(...dots(8, 40, 50, 220, 110, COL.soft, 5, 2.2));
    }
    // A key at the right.
    const key: [string, string][] = [['indican, stored', tint(COL.ink, 0.25)], ['enzyme', scalded ? COL.soft : COL.enzyme], ['indoxyl, freed', COL.indoxyl], ['indigotin, blue', COL.indigo]];
    key.forEach(([text, c], i) => parts.push(svg('circle', { cx: 318, cy: 40 + i * 20, r: 5, fill: c }), label(330, 44 + i * 20, text, { size: 'small' })));
    parts.push(label(312, 140, stage === 'leaf' ? (scalded ? 'Scalded leaf' : 'Living leaf') : stage === 'steeped' ? 'Steeped in water' : 'Beaten in air', { bold: true }),
      label(312, 158, scalded ? 'enzyme killed by heat' : stage === 'leaf' ? 'parts kept apart' : 'enzyme and indican mixed', { size: 'small', soft: true }));
    redraw(g, ...parts);
    f.readout.textContent = stage === 'leaf'
      ? scalded
        ? 'The leaf has been dipped in boiling water. Its indican is unharmed, but the enzyme is a protein, and the heat has destroyed it.'
        : 'A living cell keeps the two parts apart: colourless indican in the vacuole, the enzyme that cuts off its glucose in the chloroplasts. The leaf is green, with no blue anywhere.'
      : scalded
        ? 'The cells are broken, but with the enzyme dead the indican stays as it is. The water stays clear and no blue will form, however long it is beaten.'
        : stage === 'steeped'
          ? 'The cells have died and broken open. The enzyme reaches the indican, cuts off the glucose and frees indoxyl, and the water turns a clear yellow-green.'
          : s.indigo < 0.95
            ? 'Beating churns air into the liquid. Pairs of indoxyl join, losing hydrogen to the oxygen, into indigotin, which does not dissolve and forms blue particles.'
            : 'Indigo: fine blue particles that will settle out, helped by lime, and dry into cakes. The plant never made blue; the air did.';
    if (stage === 'beaten' && !scalded) tried.blue = true;
    if (stage !== 'leaf' && scalded) tried.scald = true;
    if (tried.blue && tried.scald) t.done();
  };

  animate(f.node, ctx, (dt) => {
    if (stage !== 'leaf' && time < 3) {
      time = Math.min(3, time + dt);
      paint();
    }
  });

  const button = (text: string, go: () => void) => {
    const b = el('button.btn.btn-small', { type: 'button' }, text) as HTMLButtonElement;
    b.addEventListener('click', () => { go(); paint(); });
    return b;
  };
  const steep = button('Crush and steep', () => { if (stage === 'leaf') { stage = 'steeped'; time = 0; } });
  const beat = button('Beat in air', () => { if (stage === 'steeped') { stage = 'beaten'; time = 0; } });
  const fresh = button('Fresh leaf', () => { stage = 'leaf'; scalded = false; time = 0; });
  const scald = button('Scalded leaf', () => { stage = 'leaf'; scalded = true; time = 0; });
  f.controls.append(el('div.row', {}, steep, beat), el('div.row', {}, fresh, scald));
  paint();
  guessFirst(t, f, {
    ask: 'A fresh indigo leaf is crushed and soaked in water for a few hours. What colour is the water?',
    options: ['Deep blue', 'A clear yellow-green', 'Red'],
    answer: 1,
    why: [
      'Not blue yet: the leaf holds no blue, and the indoxyl freed in the water needs air to join into blue indigotin.',
      'Yellow-green: the enzyme has freed indoxyl from the indican into the water, but without air it has not yet turned blue.',
      'Red is madder\'s colour from a root; an indigo leaf holds no red.',
    ],
    sliders: [],
    buttons: [steep, beat, fresh, scald],
    after: () => paint(),
  });
  return f.node;
});

// ---- Five dye plants ----------------------------------------------------------------

export const DYE_PLANTS = [
  { plant: 'Madder', part: 'root', colour: 'red', swatch: COL.madder, compound: 'anthraquinones (alizarin)', job: 'probably defends the root against insects and fungi' },
  { plant: 'Indigo and woad', part: 'leaf', colour: 'blue', swatch: COL.indigo, compound: 'indican and isatan B', job: 'probably a defence, released when the leaf is broken' },
  { plant: 'Weld', part: 'flower, leaf', colour: 'yellow', swatch: '#d8b62e', compound: 'flavonoids (luteolin)', job: 'screens ultraviolet light; colours flowers' },
  { plant: 'Oak galls', part: 'gall, bark', colour: 'brown, black with iron', swatch: '#4a3a30', compound: 'tannins', job: 'makes tissue bitter and hard to digest' },
  { plant: 'Logwood', part: 'heartwood', colour: 'purple to black', swatch: '#4b2a4f', compound: 'haematoxylin', job: 'thought to help the heartwood resist decay' },
] as const;

export function plantsStill() {
  const W = 480;
  const row = 46;
  const H = 30 + DYE_PLANTS.length * row;
  const s = still(W, H);
  const parts: SVGElement[] = [
    label(14, 18, 'Plant, part used', { size: 'small', bold: true, soft: true }),
    label(170, 18, 'Compound, and its likely job in the plant', { size: 'small', bold: true, soft: true }),
  ];
  DYE_PLANTS.forEach((p, i) => {
    const y = 30 + i * row;
    parts.push(svg('rect', { x: 10, y: y + 4, width: 22, height: 32, rx: 4, fill: p.swatch }),
      label(40, y + 17, p.plant, { bold: true }),
      label(40, y + 32, `${p.part}: ${p.colour}`, { size: 'small', soft: true }),
      label(170, y + 17, p.compound, { size: 'small', bold: true }),
      label(170, y + 32, p.job, { size: 'small' }));
  });
  s.svg.append(...parts);
  return { node: s.node };
}
