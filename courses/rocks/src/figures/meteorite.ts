// Branch S, lesson 101: the strewn field, and what a meteorite looks like.
//
// strewnFigure: a fireball breaks up over the near end of a field and its
// stones fall along an ellipse. Small stones slow quickly in the air and land
// first, under the break-up; big stones keep their speed longer and land far
// down-track. The reader picks a stone size and sees where that size lies.
// Distances are a rule of thumb for a fall like L'Aigle's (an ellipse about
// 10 km long), not a model of drag.
//
// meteoriteStill: three panels: the outside of a stony meteorite (black
// fusion crust and thumbprint hollows), a sawn face of a chondrite (round
// chondrules and bright metal flecks inside the crust), and an etched slice of
// an iron meteorite (the Widmanstätten pattern of crossing metal plates).

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { label, line, redraw, still } from 'didactics/draw';
import { COL, choices, figure, frame, guessFirst } from './kit';

export const SIZES = ['10 grams', '100 grams', '1 kilogram', '3 kilograms'] as const;
/** Kilometres down-track from the break-up where stones of each size mostly land. */
export const LANDS_KM = [1.5, 3.5, 6, 8.5];

const W = 400;
const H = 230;
const X0 = 40;
const KM = 33;
const CY = 128;

export const strewnFigure = figure(['big'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let size = 0;
  // Until the guess is in, every stone is drawn alike, so the sizes do not give the answer away.
  let shown = false;
  const rng = makeRng(1803);
  const stones = Array.from({ length: 70 }, (_, i) => {
    const k = i % 4;
    const along = LANDS_KM[k] + (rng() - 0.5) * 2.2;
    const across = (rng() - 0.5) * 2 * Math.sqrt(Math.max(0, 1 - ((along - 5) / 5.6) ** 2)) * 1.6;
    return { k, x: X0 + along * KM, y: CY + across * KM };
  });

  const paint = () => {
    const parts: SVGElement[] = [label(16, 18, 'A meteorite fall seen from above', { bold: true })];
    // Fields and the strewn ellipse.
    parts.push(svg('rect', { x: 10, y: 40, width: W - 20, height: 176, fill: '#a9b98a', opacity: 0.35, rx: 6 }));
    parts.push(svg('ellipse', { cx: X0 + 5 * KM, cy: CY, rx: 5.4 * KM, ry: 1.9 * KM, fill: 'none', stroke: COL.soft, 'stroke-dasharray': '5 4' }));
    // The fireball's track and the break-up.
    parts.push(line(4, CY - 60, X0, CY - 6, COL.hot, 3, { 'stroke-dasharray': '2 3' }));
    parts.push(svg('circle', { cx: X0, cy: CY - 6, r: 7, fill: COL.light, stroke: COL.hot, 'stroke-width': 2 }));
    parts.push(label(X0 + 10, CY - 52, 'break-up', { size: 'small', soft: true }));
    parts.push(line(X0 + 4 * KM, 52, X0 + 7 * KM, 52, COL.hot, 2), svg('path', { d: `M${X0 + 7 * KM},47 l9,5 l-9,5 Z`, fill: COL.hot }));
    parts.push(label(X0 + 4 * KM - 6, 56, 'direction of flight', { size: 'small', soft: true, anchor: 'end' }));
    for (const s of stones) {
      const on = shown && s.k === size;
      const r = shown ? 1.5 + s.k * 1.2 : 2.5;
      parts.push(svg('circle', { cx: s.x, cy: s.y, r, fill: on ? COL.ink : '#7d7468', opacity: on || !shown ? 0.9 : 0.35 }));
    }
    // Scale bar.
    parts.push(line(W - 20 - 2 * KM, 206, W - 20, 206, COL.ink, 2));
    parts.push(label(W - 20 - KM, 200, '2 km', { size: 'small', anchor: 'middle' }));
    redraw(g, ...parts);
    f.readout.textContent = !shown ? 'Over 3,000 stones came down at L\'Aigle, from peas to a few kilograms each.' : [
      'Stones of 10 grams slow to a fall within seconds of the break-up, so they lie under it, at the near end of the field.',
      'Stones of 100 grams carry a little further before the air stops them.',
      'Kilogram stones keep their speed longer and land well down-track.',
      'The biggest stones carry furthest, so they lie at the far end, in the direction the fireball was flying.',
    ][size];
    if (size === 3) t.done();
  };

  const pick = choices(SIZES.map((s) => s), (i) => { size = i; paint(); });
  f.controls.append(pick.node);
  pick.pick(0);
  guessFirst(t, f, {
    ask: 'The fireball broke up over the near end of the field. Where will the biggest stones lie?',
    options: ['At the far end, the way it was flying', 'Under the break-up, at the near end', 'Evenly through the field'],
    answer: 0,
    why: [
      'A big stone has more mass for the air it pushes against, so it keeps its speed longer and carries furthest.',
      'The smallest stones land there: the air stops them almost at once.',
      'The air sorts the stones by size, so each size lands in its own part of the field.',
    ],
    sliders: [],
    hidden: [pick.node],
    after: () => { shown = true; pick.pick(3); },
  });
  return f.node;
});

const SW = 400;
const SH = 220;

export function meteoriteStill(): { node: HTMLElement } {
  const { node, svg: s } = still(SW, SH);
  const rng = makeRng(42);
  s.append(label(16, 18, 'Three faces of a meteorite', { bold: true }));
  // 1. The outside: a rounded stone with black crust and thumbprints.
  const c1 = { x: 70, y: 110 };
  s.append(svg('path', { d: `M${c1.x - 50},${c1.y} Q${c1.x - 48},${c1.y - 52} ${c1.x + 4},${c1.y - 54} Q${c1.x + 54},${c1.y - 48} ${c1.x + 52},${c1.y + 4} Q${c1.x + 46},${c1.y + 52} ${c1.x - 6},${c1.y + 50} Q${c1.x - 52},${c1.y + 44} ${c1.x - 50},${c1.y} Z`, fill: '#25211e', stroke: COL.ink }));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + rng() * 0.4;
    const d = 18 + rng() * 16;
    const x = c1.x + Math.cos(a) * d;
    const y = c1.y + Math.sin(a) * d;
    const rx = 6 + rng() * 3;
    // A shallow hollow: a shadow on its upper edge and light on its lower.
    s.append(svg('path', { d: `M${x - rx},${y} A${rx},${rx * 0.7} 0 0 1 ${x + rx},${y}`, fill: 'none', stroke: '#0e0c0b', 'stroke-width': 1.6 }));
    s.append(svg('path', { d: `M${x - rx},${y} A${rx},${rx * 0.7} 0 0 0 ${x + rx},${y}`, fill: 'none', stroke: '#4a443f', 'stroke-width': 1.2 }));
  }
  // 2. A sawn face: grey stone, round chondrules, metal flecks, thin crust.
  const c2 = { x: 200, y: 110 };
  s.append(svg('rect', { x: c2.x - 52, y: c2.y - 52, width: 104, height: 104, rx: 14, fill: '#1c1a18' }));
  s.append(svg('rect', { x: c2.x - 49, y: c2.y - 49, width: 98, height: 98, rx: 12, fill: '#8f8a80' }));
  for (let i = 0; i < 26; i++) {
    const r = 3 + rng() * 5;
    s.append(svg('circle', { cx: c2.x - 42 + rng() * 84, cy: c2.y - 42 + rng() * 84, r, fill: ['#a59e92', '#b7b0a2', '#7d776c'][i % 3], stroke: '#5f5a52', 'stroke-width': 0.6 }));
  }
  for (let i = 0; i < 30; i++) s.append(svg('circle', { cx: c2.x - 44 + rng() * 88, cy: c2.y - 44 + rng() * 88, r: 0.8 + rng() * 1.2, fill: '#e6e8ec' }));
  // 3. An etched iron: crossing plates in three directions.
  const c3 = { x: 330, y: 110 };
  const clip = svg('clipPath', { id: 'meteorite-iron' }, svg('circle', { cx: c3.x, cy: c3.y, r: 52 }));
  s.append(clip, svg('circle', { cx: c3.x, cy: c3.y, r: 52, fill: '#6e7178' }));
  const plates = svg('g', { 'clip-path': 'url(#meteorite-iron)' });
  for (let i = 0; i < 110; i++) {
    const a = [0, 60, 120][i % 3] * (Math.PI / 180) + (rng() - 0.5) * 0.04;
    const px = c3.x - 56 + rng() * 112;
    const py = c3.y - 56 + rng() * 112;
    const len = 24 + rng() * 40;
    const dx = Math.cos(a) * len / 2;
    const dy = Math.sin(a) * len / 2;
    plates.append(line(px - dx, py - dy, px + dx, py + dy, '#4c4f55', 4.5));
    plates.append(line(px - dx, py - dy, px + dx, py + dy, '#c4c8ce', 2.8));
  }
  s.append(plates, svg('circle', { cx: c3.x, cy: c3.y, r: 52, fill: 'none', stroke: COL.ink }));
  const cap = (x: number, a: string, b: string, c: string) => s.append(
    label(x, 184, a, { bold: true, size: 'small', anchor: 'middle' }),
    label(x, 198, b, { size: 'small', soft: true, anchor: 'middle' }),
    label(x, 211, c, { size: 'small', soft: true, anchor: 'middle' }));
  cap(c1.x, 'Outside', 'black fusion crust,', 'thumbprint hollows');
  cap(c2.x, 'Sawn stony', 'round chondrules,', 'bright metal flecks');
  cap(c3.x, 'Etched iron', 'crossing metal plates', '(Widmanstätten)');
  return { node };
}

// meteorwrongStill (lesson 102): the usual suspects against a real stony
// meteorite, check by check. A result in red (marked ! in the table) is
// the giveaway that rules a stone out.
const ROWS: [string, string, string[]][] = [
  ['stony meteorite', '#8a857c', ['heavy', 'pulls', 'none or grey', 'metal flecks']],
  ['slag', '#2d3a3e', ['heavy', 'often', 'none', '!gas bubbles']],
  ['iron concretion', '#7a4a2a', ['heavy', '!rarely', '!red or yellow', '!rusty layers']],
  ['magnetite', '#2a2a2c', ['heavy', 'pulls', '!black', '!one mineral']],
  ['basalt', '#4a4743', ['!ordinary', 'weak or none', 'none', 'dark grains']],
];

export function meteorwrongStill(): { node: HTMLElement } {
  const { node, svg: s } = still(SW, 232);
  s.append(label(16, 18, 'Meteorite or meteorwrong?', { bold: true }));
  const cols = ['Heft', 'Magnet', 'Streak', 'Inside'];
  const x0 = 118;
  const cw = 70;
  cols.forEach((c, i) => s.append(label(x0 + i * cw + cw / 2, 44, c, { bold: true, size: 'small', anchor: 'middle' })));
  ROWS.forEach(([name, colour, cells], r) => {
    const y = 70 + r * 30;
    if (r === 0) s.append(svg('rect', { x: 8, y: y - 15, width: SW - 16, height: 28, rx: 5, fill: COL.good, opacity: 0.12 }));
    s.append(svg('circle', { cx: 20, cy: y - 2, r: 7, fill: colour, stroke: COL.ink, 'stroke-width': 0.8 }));
    s.append(label(32, y + 2, name, { size: 'small', bold: r === 0 }));
    cells.forEach((v, i) => {
      const out = v.startsWith('!');
      s.append(label(x0 + i * cw + cw / 2, y + 2, v.replace('!', ''), { size: 'small', anchor: 'middle', fill: out ? COL.bad : r === 0 ? COL.ink : COL.soft, bold: out }));
    });
  });
  s.append(label(16, 222, 'Red: the result that rules the stone out.', { size: 'small', soft: true }));
  return { node };
}
