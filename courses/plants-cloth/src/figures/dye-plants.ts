// Lesson 4, dye plants: two figures.
//
// 'bomb': one leaf cell of an indigo plant. Colorless indican is stored in
// the vacuole, and the enzyme that cuts its glucose off sits in the
// chloroplasts. Crushing or steeping breaks the compartments, the enzyme frees
// indoxyl (near colorless, the steep water a clear yellow-green), and beating
// the liquid in air joins pairs of indoxyl into blue indigotin. Scald the
// leaves first and the enzyme is dead, so no indoxyl and no blue. The course's
// marquee, with no guess; its scene is in bomb-art.ts. For: working out that
// blue takes three things in turn, a broken cell, the enzyme and air, and that
// heat takes the enzyme away.
// Goal 'blue': indigo made, and the scalded leaf tried.
//
// 'plants' (still): five dye plants, the part used, the colour, the compound
// family and its likely job in the plant.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { ramp } from '../../../../models/diagram-art/src/paint';
import { stage as scene } from '../../../../models/diagram-art/src/stage';
import { cellScene, counts, enzyme, HUES, indican, indoxyl, speck, W } from './bomb-art';
import { COL, animate, figure, frame, reducedMotion } from './kit';
import { INK, LOOK, pen, wash } from './look';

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
  const H = 312;
  let stage: Stage = 'leaf';
  let scalded = false;
  let time = 0;
  const tried = { blue: false, scald: false };
  const art = scene(W, H, (c) => {
    art.still(c, 'ground', (s) => {
      s.fillStyle = ramp(s, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
      s.fillRect(0, 0, W, H);
    });
    cellScene(c, { stage, scalded, time });
    // The way to blue, under the picture: each stage lit while some of it is there.
    const n = counts({ stage, scalded, time });
    const lit = (on: number, draw: () => void) => { c.globalAlpha = on ? 1 : 0.28; draw(); c.globalAlpha = 1; };
    lit(n.indican, () => indican(c, 30, 256));
    lit(n.indoxyl, () => indoxyl(c, 176, 256));
    lit(n.blue, () => speck(c, 302, 256));
    enzyme(c, 104, 268, Math.PI * 0.8, scalded);
    for (const [x, k] of [[250, 4], [260, 6], [256, -5]]) { c.strokeStyle = '#dfe9ff'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, 268 + (k < 0 ? 5 : 0), Math.abs(k) * 0.8, 0, 7); c.stroke(); }
  }, LOOK.grain);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);

  const paint = () => {
    const s = bombState(stage, scalded, time);
    const { cream, pale } = LOOK;
    const edge = 'rgba(13,17,48,0.72)';
    const way = (x: number, on: boolean) => svg('path', { d: `M${x},250 h62 m-8,-6 l9,6 l-9,6`, fill: 'none', stroke: LOOK.color.cream, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: on ? 1 : 0.32 });
    redraw(g,
      cream(12, 23, stage === 'leaf' ? (scalded ? 'Scalded leaf' : 'Living leaf') : stage === 'steeped' ? 'Steeped in water' : 'Beaten in air', { as: 'title', edge }),
      pale(388, 23, scalded ? 'enzyme killed by heat' : stage === 'leaf' ? 'the two parts kept apart' : stage === 'steeped' ? 'enzyme and indican mixed' : 'indoxyl joins in pairs', { anchor: 'end', edge }),
      ...(stage === 'leaf' ? [
        cream(200, 98, 'vacuole: indican', { anchor: 'middle', edge }),
        cream(200, 206, 'chloroplasts, holding the enzyme', { anchor: 'middle', edge }),
      ] : []),
      way(72, !scalded), way(218, true),
      ...(scalded ? [svg('path', { d: 'M96,243 l14,14 m0,-14 l-14,14', stroke: COL.you, 'stroke-width': 3.4, 'stroke-linecap': 'round' })] : []),
      cream(14, 290, 'indican'), pale(14, 304, 'colorless'),
      cream(160, 290, 'indoxyl', { color: HUES.indoxyl }), pale(160, 304, 'yellow-green'),
      cream(272, 290, 'indigotin', { color: '#9db8ff' }), pale(272, 304, 'blue, won’t dissolve'),
      pale(103, 290, scalded ? 'dead' : 'enzyme', { anchor: 'middle' }), pale(251, 290, 'air', { anchor: 'middle' }),
    );
    art.paint();
    f.readout.textContent = stage === 'leaf'
      ? scalded
        ? 'The leaf has been dipped in boiling water. Its indican is unharmed, but the enzyme is a protein, and the heat has destroyed it.'
        : 'A living cell keeps the two parts apart: colorless indican in the vacuole, the enzyme that cuts off its glucose in the chloroplasts. The leaf is green, with no blue anywhere.'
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
      time = reducedMotion() ? 3 : Math.min(3, time + dt);
      paint();
    }
  });

  const button = (text: string, go: () => void) => {
    const b = el('button.btn.btn-small', { type: 'button' }, text) as HTMLButtonElement;
    b.addEventListener('click', () => { go(); paint(); steps(); });
    return b;
  };
  const steep = button('Crush and steep', () => { if (stage === 'leaf') { stage = 'steeped'; time = 0; } });
  const beat = button('Beat in air', () => { if (stage === 'steeped') { stage = 'beaten'; time = 0; } });
  const fresh = button('Fresh leaf', () => { stage = 'leaf'; scalded = false; time = 0; });
  const scald = button('Scalded leaf', () => { stage = 'leaf'; scalded = true; time = 0; });
  // Only the step that can come next is open.
  function steps(): void {
    steep.disabled = stage !== 'leaf';
    beat.disabled = stage !== 'steeped';
  }
  steps();
  f.controls.append(el('div.row', {}, steep, beat), el('div.row', {}, fresh, scald));
  paint();
  return f.node;
});

// ---- Five dye plants ----------------------------------------------------------------

export const DYE_PLANTS = [
  { plant: 'Madder', part: 'root', colour: 'red', swatch: COL.madder, compound: 'anthraquinones (alizarin)', job: 'probably defends the root against insects and fungi' },
  { plant: 'Indigo and woad', part: 'leaf', colour: 'blue', swatch: COL.indigo, compound: 'indican and isatan B', job: 'probably a defense, released when the leaf is broken' },
  { plant: 'Weld', part: 'flower, leaf', colour: 'yellow', swatch: '#d8b62e', compound: 'flavonoids (luteolin)', job: 'screens ultraviolet light; colors flowers' },
  { plant: 'Oak galls', part: 'gall, bark', colour: 'brown, black with iron', swatch: '#4a3a30', compound: 'tannins', job: 'makes tissue bitter and hard to digest' },
  { plant: 'Logwood', part: 'heartwood', colour: 'purple to black', swatch: '#4b2a4f', compound: 'hematoxylin', job: 'thought to help the heartwood resist decay' },
] as const;

/** The part of each plant that gives the color, in pen and wash about (0, 0), some 50 across. */
const PARTS: Readonly<Record<string, (dye: string) => SVGElement[]>> = {
  // Two fat roots under a cut stem.
  Madder: (dye) => ['M-4,-20 C-9,-6 -22,2 -17,24 C-9,14 -4,2 2,-6 Z', 'M2,-20 C4,-4 20,2 17,25 C8,16 0,4 -3,-6 Z', 'M-4,-10 C-5,4 -2,18 0,27 C5,14 6,2 4,-10 Z'].flatMap((d) => [wash(d, dye, 0.75), pen(d)]).concat([pen('M-3,-19 V-27 M2,-19 V-27 M-17,24 q-3,4 -2,6 M17,25 q4,3 3,5 M0,27 v5')]),
  // A spray of paired leaflets.
  'Indigo and woad': (dye) => [pen('M0,28 V-18', 1.6), ...[[-1, -4], [1, -4], [-1, 12], [1, 12]].flatMap(([s, y]) => { const d = `M0,${y + 4} C${s * 6},${y - 8} ${s * 20},${y - 10} ${s * 25},${y - 4} C${s * 20},${y + 5} ${s * 8},${y + 7} 0,${y + 4} Z`; return [wash(d, COL.leaf, 0.55), pen(d), pen(`M0,${y + 4} L${s * 19},${y - 3}`, 0.8)]; }), wash('M0,-14 C-9,-20 -6,-30 0,-32 C6,-30 9,-20 0,-14 Z', dye, 0.7), pen('M0,-14 C-9,-20 -6,-30 0,-32 C6,-30 9,-20 0,-14 Z')],
  // A tall spike of small flowers.
  Weld: (dye) => [pen('M0,30 V-28', 1.6), ...Array.from({ length: 9 }, (_, i) => { const [s, y, r] = [i % 2 ? 1 : -1, 8 - i * 4.4, 6.4 - i * 0.42]; const d = `M${s * 1},${y} a${r},${r} 0 1,${s > 0 ? 1 : 0} ${s * r * 1.7},-3 a${r},${r} 0 0,${s > 0 ? 1 : 0} ${-s * r * 1.7},3 Z`; return svg('g', {}, wash(d, dye, 0.85), pen(d, 1)); }), ...[-1, 1].flatMap((s) => { const d = `M0,26 C${s * 10},20 ${s * 18},10 ${s * 21},8 C${s * 19},18 ${s * 10},27 0,26 Z`; return [wash(d, COL.leaf, 0.5), pen(d, 1)]; })],
  // Round galls on a twig, one cut to show the chamber of the grub.
  'Oak galls': (dye) => [pen('M-26,18 C-10,10 6,14 26,2', 3), ...[[-11, -2, 12], [12, -8, 12]].flatMap(([x, y, r], i) => [svg('circle', { cx: x, cy: y, r, fill: i ? '#cdb489' : dye, 'fill-opacity': i ? 1 : 0.75, stroke: INK, 'stroke-width': 1.4 }), ...(i ? [svg('circle', { cx: x, cy: y, r: 4, fill: '#f6f1de', stroke: INK, 'stroke-width': 1 })] : [svg('circle', { cx: x + 4, cy: y + 4, r: 1.3, fill: INK })])]), pen('M2,12 l-2,-6 M14,8 v-5')],
  // A log cut through: pale sapwood round the dark heart.
  Logwood: (dye) => [svg('path', { d: 'M-6,-20 H20 C30,-20 30,20 20,20 H-6 Z', fill: '#a08b68', stroke: INK, 'stroke-width': 1.4 }), svg('ellipse', { cx: -6, cy: 0, rx: 14, ry: 20, fill: '#ecdcb8', stroke: INK, 'stroke-width': 1.4 }), svg('ellipse', { cx: -6, cy: 0, rx: 10, ry: 14.5, fill: dye, stroke: INK, 'stroke-width': 1 }), ...[0.36, 0.68].map((k) => svg('ellipse', { cx: -6, cy: 0, rx: 10 * k, ry: 14.5 * k, fill: 'none', stroke: '#c9a3cf', 'stroke-width': 0.8 })), pen('M10,-12 h12 M12,-2 h14 M10,9 h14', 0.9)],
};

/** What the reader should compare: the part that gives the color, what the compound is, and the job it probably does in the plant. */
export function plantsStill() {
  const row = 68;
  const H = 30 + DYE_PLANTS.length * row;
  const s = LOOK.still(400, H);
  const { ink, soft } = LOOK;
  s.svg.append(soft(66, 20, 'part used, color'), soft(202, 20, 'compound, likely job'));
  DYE_PLANTS.forEach((p, i) => {
    const y = 28 + i * row;
    const [first, second] = p.job.length > 30 ? split(p.job, 30) : [p.job, ''];
    s.svg.append(
      svg('path', { d: `M10,${y} H390`, stroke: INK, 'stroke-width': 0.8, opacity: 0.35 }),
      svg('g', { transform: `translate(33 ${y + 34}) scale(0.88)` }, ...PARTS[p.plant](p.swatch)),
      svg('rect', { x: 66, y: y + 10, width: 122, height: 9, rx: 2, fill: p.swatch, stroke: INK, 'stroke-width': 0.9 }),
      ink(66, y + 36, p.plant), soft(66, y + 51, p.part), soft(66, y + 64, p.colour),
      ink(202, y + 20, p.compound), soft(202, y + 38, first), ...(second ? [soft(202, y + 52, second)] : []),
    );
  });
  return { node: s.node };
}

/** A line cut in two at the last space before `most` letters. */
function split(text: string, most: number): [string, string] {
  const at = text.lastIndexOf(' ', most);
  return [text.slice(0, at), text.slice(at + 1)];
}
