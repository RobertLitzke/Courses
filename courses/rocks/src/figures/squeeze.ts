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
import { line, redraw } from 'didactics/draw';
import { COL, figure, guessFirst, slider } from './kit';
import { frame, ink, mix, soft } from './art';

export const GRADES = ['a few km down', 'deeper and warmer', 'deep and hot', 'near melting'];

export function rockAt(squeeze: number, grade: number): string {
  if (squeeze < 0.3) return grade === 0 ? 'shale' : 'hornfels';
  return ['slate', 'phyllite', 'schist', 'gneiss'][grade];
}

const W = 400;
const H = 262;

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
    const cx = 136;
    const cy = 148;
    const [w0, h0] = [196, 134];
    const w = w0 * (1 - 0.3 * sq);
    const h = (w0 * h0) / w;
    const x0 = cx - w / 2;
    const y0 = cy - h / 2;
    const lined = sq >= 0.3;
    const parts: SVGElement[] = [svg('rect', { x: x0 + 2, y: y0 + 5, width: w, height: h, fill: COL.ink, opacity: 0.2 })];
    // The beds, fading as heat makes the rock over.
    const beds = 6;
    const [light, dark] = [['#a08e7a', '#837261'], ['#8f8c87', '#7d7a75'], ['#a39c90', '#958e82'], ['#b9ada0', '#b3a799']][grade];
    for (let i = 0; i < beds; i++) parts.push(svg('rect', { x: x0, y: y0 + (i * h) / beds, width: w, height: h / beds + 0.5, fill: i % 2 ? light : dark }));
    // Gneiss: the minerals gather into upright light and dark bands.
    if (name === 'gneiss') for (let k = 0; k < 8; k++) {
      const [x, d] = [x0 + (k * w) / 8, w / 16];
      parts.push(svg('path', { d: `M${x},${y0} q${5},${h / 4} 0,${h / 2} t0,${h / 2} h${d} q${5},${-h / 4} 0,${-h / 2} t0,${-h / 2} Z`, fill: '#efe5d6' }), svg('path', { d: `M${x + d},${y0} q${5},${h / 4} 0,${h / 2} t0,${h / 2} h${d * 0.9} q${5},${-h / 4} 0,${-h / 2} t0,${-h / 2} Z`, fill: '#4a4544' }));
    }
    // The flakes: nearly flat as laid down, turned upright by the squeeze, every way if only baked.
    const len = [7, 9, 16, 13][grade];
    const n = [230, 210, 120, 70][grade];
    for (let k = 0; k < n; k++) {
      const x = x0 + 5 + rng() * (w - 10);
      const y = y0 + len / 2 + rng() * (h - len);
      const tilt = rng() - 0.5;
      const spin = rng() * Math.PI;
      const turned = lined ? 0.35 + 0.65 * ((sq - 0.3) / 0.7) ** 0.5 : sq * 0.6;
      const a = !lined && grade > 0 ? spin : tilt * 0.5 * (1 - turned) + (Math.PI / 2) * (lined ? Math.min(1, turned + 0.25) : turned) + (lined ? tilt * 0.22 : 0);
      const dx = (Math.cos(a) * len) / 2;
      const dy = (Math.sin(a) * len) / 2;
      if (name === 'gneiss') continue;
      parts.push(line(x - dx, y - dy, x + dx, y + dy, grade === 0 ? (k % 3 ? '#4d4138' : '#d9c9b4') : k % 2 ? '#e9e4d8' : '#35302c', grade >= 2 ? 2.6 : 1.7));
    }
    if (grade >= 2 && sq >= 0.3) for (let k = 0; k < 7; k++) parts.push(svg('circle', { cx: x0 + 10 + rng() * (w - 20), cy: y0 + 10 + rng() * (h - 20), r: 5.5, fill: COL.garnet, stroke: COL.ink, 'stroke-width': 0.6 }));
    if (sq > 0) parts.push(svg('rect', { x: cx - w0 / 2, y: cy - h0 / 2, width: w0, height: h0, fill: 'none', stroke: COL.ink, 'stroke-width': 1.2, 'stroke-dasharray': '4 4', opacity: 0.55 }));
    parts.push(svg('rect', { x: x0, y: y0, width: w, height: h, fill: 'none', stroke: COL.ink, 'stroke-width': 1.6 }));
    // The squeeze, its arrows heavier the harder it presses.
    if (sq > 0) for (const side of [-1, 1]) {
      const tip = cx + side * (w / 2 + 4);
      const t2 = 3 + sq * 7;
      parts.push(svg('path', { d: `M${tip},${cy} l${side * 13},${-t2 - 5} v5 h${side * 16} v${t2 * 2} h${-side * 16} v5 Z`, fill: COL.you, stroke: mix(COL.you, '#3a1c08', 0.4), 'stroke-width': 1 }));
    }
    // How the rock splits: a blade's line along the beds, or upright across them.
    const split = '#c2331f';
    if (name === 'shale') parts.push(line(x0 - 8, y0 + h / 2, x0 + w + 8, y0 + h / 2, split, 2.4));
    else if (name !== 'hornfels' && name !== 'gneiss') parts.push(line(cx, y0 - 8, cx, y0 + h + 8, split, 2.4));
    parts.push(
      ink(12, 24, 'Layered mud, squeezed and heated', { as: 'title' }),
      soft(272, 78, 'the rock'), ink(272, 98, name, { as: 'title' }),
      ...(name === 'hornfels' || name === 'gneiss' ? [ink(272, 126, name === 'gneiss' ? 'hardly splits' : 'splits nowhere')] : [line(272, 122, 288, 122, split, 2.4), ink(294, 126, name === 'shale' ? 'splits along' : 'splits across')]),
      ink(294, 141, name === 'hornfels' || name === 'gneiss' ? '' : 'the beds'),
      ...({ shale: ['flakes lie flat'], hornfels: ['baked hard, its', 'flakes every way'], slate: ['dull and very fine,', 'flakes upright'], phyllite: ['larger flakes give', 'a silky sheen'], schist: ['mica you can see,', 'and red garnets'], gneiss: ['light and dark', 'minerals in bands'] }[name] ?? []).map((t2, i) => soft(272, 168 + i * 15, t2)),
      ...(sq > 0 ? [soft(272, 218, 'dashed: the block'), soft(272, 232, 'before the squeeze')] : []),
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
