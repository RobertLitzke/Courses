// Lesson 17: squeezing mud into slate, schist and gneiss. A block of layered
// mud is squeezed from the sides and heated by burial. The squeeze shortens
// the block and turns the flat clay and mica flakes to lie at right angles to
// it, so a new splitting direction (cleavage) cuts across the original beds.
// Heat lets the flakes regrow larger: tiny in slate, a silky sheen in
// phyllite, visible mica in schist (with garnets), and at the highest grade
// the minerals separate into light and dark bands: gneiss. Baked without the
// squeeze, the flakes stay random: hornfels.
//
// A drawing of the idea, not a model of strain: flakes turn linearly towards
// upright as the squeeze slider rises.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { label, line, redraw } from 'didactics/draw';
import { COL, figure, frame, guessFirst, slider } from './kit';

export const GRADES = ['a few km down', 'deeper and warmer', 'deep and hot', 'near melting'];

export function rockAt(squeeze: number, grade: number): string {
  if (squeeze < 0.3) return grade === 0 ? 'shale' : 'hornfels';
  return ['slate', 'phyllite', 'schist', 'gneiss'][grade];
}

const W = 400;
const H = 250;

export const squeezeFigure = figure(['grade'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let sq = 0;
  let grade = 0;
  const seen = new Set<string>();

  const paint = () => {
    const rng = makeRng(13);
    const name = rockAt(sq, grade);
    const cx = 140;
    const cy = 130;
    const w = 220 * (1 - 0.3 * sq);
    const h = 140 * (1 + 0.15 * sq);
    const x0 = cx - w / 2;
    const y0 = cy - h / 2;
    const parts: SVGElement[] = [];
    // Bedding: horizontal bands.
    const beds = 6;
    for (let i = 0; i < beds; i++) parts.push(svg('rect', { x: x0, y: y0 + (i * h) / beds, width: w, height: h / beds, fill: i % 2 ? '#6f6a64' : '#7d776f' }));
    // Gneiss: the minerals gather into upright light and dark bands.
    if (name === 'gneiss') {
      for (let k = 0; k < 9; k++) parts.push(svg('rect', { x: x0 + (k * w) / 9, y: y0, width: w / 18, height: h, fill: '#e6e2d6', opacity: 0.85 }));
    }
    const len = [3, 5, 11, 9][grade];
    const n = grade >= 2 ? 120 : 260;
    for (let k = 0; k < n; k++) {
      const x = x0 + 4 + rng() * (w - 8);
      const y = y0 + 4 + rng() * (h - 8);
      const a0 = rng() * Math.PI;
      const a = sq < 0.3 && grade > 0 ? a0 : a0 * (1 - sq) + (Math.PI / 2) * sq;
      const dx = (Math.cos(a) * len) / 2;
      const dy = (Math.sin(a) * len) / 2;
      parts.push(line(x - dx, y - dy, x + dx, y + dy, grade >= 1 ? (rng() < 0.5 ? '#d8d4c8' : '#2e2a26') : '#4e4a44', grade >= 2 ? 2 : 1.2));
    }
    if (grade >= 2 && sq >= 0.3) for (let k = 0; k < 7; k++) parts.push(svg('circle', { cx: x0 + 10 + rng() * (w - 20), cy: y0 + 10 + rng() * (h - 20), r: 4, fill: COL.garnet, stroke: COL.ink, 'stroke-width': 0.6 }));
    parts.push(svg('rect', { x: x0, y: y0, width: w, height: h, fill: 'none', stroke: COL.ink, 'stroke-width': 1.5 }));
    // Squeeze arrows.
    if (sq > 0) {
      parts.push(line(x0 - 34, cy, x0 - 6, cy, COL.you, 1 + sq * 4), svg('path', { d: `M${x0 - 6},${cy} l-8,-6 l0,12 Z`, fill: COL.you }));
      parts.push(line(x0 + w + 34, cy, x0 + w + 6, cy, COL.you, 1 + sq * 4), svg('path', { d: `M${x0 + w + 6},${cy} l8,-6 l0,12 Z`, fill: COL.you }));
    }
    parts.push(
      label(16, 18, 'Layered mud, squeezed and heated', { bold: true }),
      label(x0, y0 - 6, 'beds', { size: 'small', soft: true }),
      label(272, 70, 'the rock', { size: 'small', soft: true }),
      label(272, 86, name, { bold: true }),
      label(272, 116, name === 'shale' ? 'splits along its beds' : name === 'hornfels' ? 'baked hard, no direction' : name === 'gneiss' ? 'light and dark bands' : 'splits across the beds', { size: 'small', soft: true }),
      label(272, 132, name === 'slate' ? 'dull, very fine' : name === 'phyllite' ? 'a silky sheen' : name === 'schist' ? 'glittering mica, garnets' : '', { size: 'small', soft: true }),
    );
    redraw(g, ...parts);
    f.readout.textContent = name === 'shale'
      ? 'Unsqueezed mud rock: its flakes lie roughly flat in the beds, and it splits along them.'
      : name === 'hornfels'
        ? 'Heated but not squeezed: the minerals regrow with no favoured direction, so the rock is hard and splits nowhere: hornfels.'
        : name === 'slate'
          ? 'The squeeze has turned the clay flakes upright, at right angles to it, and the rock now splits along them, across the beds: slate.'
          : name === 'phyllite'
            ? 'Warmer, the flakes have grown into fine mica, which gives the split faces a silky sheen: phyllite.'
            : name === 'schist'
              ? 'Hot enough for mica large enough to see, all lying one way, with garnets growing among it: schist.'
              : 'Near melting, the light and dark minerals separate into bands: gneiss.';
    seen.add(name);
    if (seen.has('slate') && seen.has('gneiss')) t.done();
  };

  const s1 = slider('Squeeze from the sides', { min: 0, max: 1, step: 0.05, value: sq, show: (v) => (v < 0.3 ? 'slight' : v < 0.7 ? 'strong' : 'very strong'), onInput: (v) => { sq = v; paint(); }, color: 'you' });
  const s2 = slider('Heat of burial', { min: 0, max: 3, step: 1, value: grade, show: (v) => GRADES[v], onInput: (v) => { grade = v; paint(); }, color: 'hot' });
  f.controls.append(s1.node, s2.node);
  paint();
  guessFirst(t, f, {
    ask: 'This mud is about to be squeezed hard from left and right. Which way will its flat flakes end up lying?',
    options: ['Flat, along the beds', 'Upright, at right angles to the squeeze', 'Every which way'],
    answer: 1,
    why: [
      'They start roughly flat, but the squeeze turns them.',
      'Flakes turn, and new ones grow, at right angles to the squeeze, where they are not being pressed edge on.',
      'Heat alone gives random flakes; a squeeze lines them up.',
    ],
    sliders: [],
    hidden: [s1.node, s2.node],
    after: () => { s1.set(0.8); sq = 0.8; paint(); },
  });
  return f.node;
});
