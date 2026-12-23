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
import { line, redraw } from 'didactics/draw';
import { COL, choices, figure, guessFirst } from './kit';
import { pebble } from './textures';
import { DUSK, cream, frame, ink, soft, still, tag } from './art';

export const SIZES = ['10 grams', '100 grams', '1 kilogram', '3 kilograms'] as const;
/** Kilometres down-track from the break-up where stones of each size mostly land. */
export const LANDS_KM = [1.5, 3.5, 6, 8.5];

const W = 400;
const H = 296;
const X0 = 30;
const KM = 34.4;
const CY = 212;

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
    const across = (rng() - 0.5) * 2 * Math.sqrt(Math.max(0, 1 - ((along - 5) / 5.6) ** 2)) * 1.0;
    return { k, x: X0 + along * KM, y: CY + across * KM };
  });

  const paint = () => {
    const [sky, land] = [50, 126];
    const parts: SVGElement[] = [
      ink(12, 24, 'A fall of stones, from the side', { as: 'title' }),
      svg('rect', { x: 0, y: land, width: W, height: 8, fill: '#93a76d' }),
      svg('path', { d: `M0,${sky - 14} L${X0},${sky + 6}`, stroke: '#f2a33a', 'stroke-width': 9, opacity: 0.45 }), svg('path', { d: `M0,${sky - 14} L${X0},${sky + 6}`, stroke: '#d9482b', 'stroke-width': 3 }),
    ];
    // Each size's path down: the air stops the small ones at once and the big ones late.
    if (shown) LANDS_KM.forEach((km, k) => {
      const x = X0 + km * KM;
      const on = k === size;
      parts.push(svg('path', { d: `M${X0},${sky + 6} Q${x - 4},${sky + 10} ${x},${land - 3}`, fill: 'none', stroke: on ? '#d9482b' : COL.soft, 'stroke-width': on ? 3 : 1.4, opacity: on ? 1 : 0.55 }), svg('circle', { cx: x, cy: land - 3 - k, r: 2 + k * 1.5, fill: on ? COL.ink : '#8d8272' }));
    });
    parts.push(svg('path', { d: `M${X0 - 13},${sky + 6} l8,-4 l-1,-9 l6,6 l8,-6 l-1,9 l9,3 l-9,4 l2,9 l-8,-6 l-7,6 l1,-9 Z`, fill: '#ffc23f', stroke: '#d9482b', 'stroke-width': 1.6 }), ink(X0 + 20, sky - 6, 'break-up'), soft(388, sky - 6, 'height not to scale', { anchor: 'end' }));
    // From above, on the same scale, straight below.
    parts.push(ink(12, 158, 'The same ground, from above', { as: 'title' }), svg('rect', { x: 0, y: 168, width: W, height: 90, fill: '#d3dbab' }));
    for (let i = 0; i < 7; i++) parts.push(svg('path', { d: `M${i * 64 - 20},168 l24,90`, stroke: '#b9c48c', 'stroke-width': 1.4 }));
    parts.push(svg('ellipse', { cx: X0 + 5 * KM, cy: CY, rx: 5.4 * KM, ry: 40, fill: '#fbf3e2', 'fill-opacity': 0.55, stroke: COL.soft, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }));
    for (const s of stones) {
      const on = shown && s.k === size;
      parts.push(svg('circle', { cx: s.x, cy: s.y, r: shown ? 2 + s.k * 1.4 : 3, fill: on ? '#d9482b' : '#7d7468', stroke: on ? '#5a1509' : 'none', opacity: on || !shown ? 1 : 0.4 }));
    }
    for (let km = 0; km <= 10; km += 2) parts.push(line(X0 + km * KM, 258, X0 + km * KM, 263, COL.ink, 1.2), soft(X0 + km * KM, 276, km === 10 ? '10 km' : String(km), { anchor: 'middle' }));
    parts.push(soft(W / 2, 291, 'distance from the break-up, the way it was flying', { anchor: 'middle' }));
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
const SH = 252;

export function meteoriteStill(): { node: HTMLElement } {
  const { node, svg: s } = still(SW, SH, DUSK);
  const rng = makeRng(42);
  s.append(cream(12, 24, 'Three faces of a meteorite', { as: 'title' }));
  // 1. The outside: a rounded stone with black crust and thumbprints.
  const c1 = { x: 68, y: 112 };
  const stone = (k: number) => `M${c1.x - 56 * k},${c1.y} Q${c1.x - 54 * k},${c1.y - 58 * k} ${c1.x + 4},${c1.y - 60 * k} Q${c1.x + 60 * k},${c1.y - 54 * k} ${c1.x + 58 * k},${c1.y + 4} Q${c1.x + 52 * k},${c1.y + 58 * k} ${c1.x - 6},${c1.y + 56 * k} Q${c1.x - 58 * k},${c1.y + 49 * k} ${c1.x - 56 * k},${c1.y} Z`;
  for (const x of [68, 200, 332]) s.append(svg('ellipse', { cx: x, cy: 178, rx: 50, ry: 6, fill: '#120a16', opacity: 0.5 }));
  s.append(svg('path', { d: stone(1), fill: '#171210' }), svg('path', { d: stone(0.93), transform: 'translate(-2 -3)', fill: '#3a312c' }));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rng() * 0.4;
    const d = 26 + rng() * 10;
    const x = c1.x + Math.cos(a) * d;
    const y = c1.y + Math.sin(a) * d;
    const rx = 9 + rng() * 4;
    // A shallow hollow: a shadow on its upper edge and light on its lower.
    s.append(svg('ellipse', { cx: x, cy: y, rx, ry: rx * 0.7, fill: '#1d1714' }), svg('path', { d: `M${x - rx},${y} A${rx},${rx * 0.7} 0 0 0 ${x + rx},${y}`, fill: 'none', stroke: '#8a776a', 'stroke-width': 2, 'stroke-linecap': 'round' }));
  }
  // 2. A sawn face: grey stone, round chondrules, metal flecks, thin crust.
  const c2 = { x: 200, y: 112 };
  s.append(svg('rect', { x: c2.x - 58, y: c2.y - 58, width: 116, height: 116, rx: 14, fill: '#1c1a18' }));
  s.append(svg('rect', { x: c2.x - 53, y: c2.y - 53, width: 106, height: 106, rx: 11, fill: '#a39a8b' }));
  for (let i = 0; i < 46; i++) {
    const r = 3 + rng() * 6;
    s.append(svg('circle', { cx: c2.x - 42 + rng() * 84, cy: c2.y - 42 + rng() * 84, r, fill: ['#c7bca7', '#ded3bd', '#7f7565', '#b39a78'][i % 4], stroke: '#5c5346', 'stroke-width': 1 }));
  }
  for (let i = 0; i < 40; i++) s.append(svg('circle', { cx: c2.x - 47 + rng() * 94, cy: c2.y - 47 + rng() * 94, r: 1 + rng() * 1.8, fill: '#ffffff', stroke: '#8391a0', 'stroke-width': 0.7 }));
  // 3. An etched iron: crossing plates in three directions.
  const c3 = { x: 332, y: 112 };
  const clip = svg('clipPath', { id: 'meteorite-iron' }, svg('circle', { cx: c3.x, cy: c3.y, r: 58 }));
  s.append(clip, svg('circle', { cx: c3.x, cy: c3.y, r: 58, fill: '#6e7178' }));
  const plates = svg('g', { 'clip-path': 'url(#meteorite-iron)' });
  for (let i = 0; i < 150; i++) {
    const a = [0, 60, 120][i % 3] * (Math.PI / 180) + (rng() - 0.5) * 0.04;
    const px = c3.x - 62 + rng() * 124;
    const py = c3.y - 62 + rng() * 124;
    const len = 24 + rng() * 40;
    const dx = Math.cos(a) * len / 2;
    const dy = Math.sin(a) * len / 2;
    plates.append(line(px - dx, py - dy, px + dx, py + dy, '#4a5260', 5.5));
    plates.append(line(px - dx, py - dy, px + dx, py + dy, ['#dfe6ee', '#aeb9c6', '#c8d1db'][i % 3], 3.6));
  }
  s.append(plates, svg('circle', { cx: c3.x, cy: c3.y, r: 58, fill: 'none', stroke: COL.ink }));
  const cap = (x: number, a: string, subs: string[]) => s.append(...tag(null, [x, 204], a, subs, { dusk: true, anchor: 'middle' }));
  cap(c1.x, 'outside', ['black fusion crust,', 'thumbprint hollows']);
  cap(c2.x, 'sawn stony', ['round chondrules,', 'bright metal flecks']);
  cap(c3.x, 'etched iron', ['crossing metal plates', '(Widmanstätten)']);
  return { node };
}

// meteorwrongStill (lesson 102): the usual suspects against a real stony
// meteorite, check by check. A result in red (marked ! in the table) is
// the giveaway that rules a stone out.
const ROWS: [string, string, string[]][] = [
  ['stony meteorite', '#8a857c', ['heavy', 'pulls', 'none or gray', 'metal flecks']],
  ['slag', '#2d3a3e', ['heavy', 'often', 'none', '!gas bubbles']],
  ['iron concretion', '#7a4a2a', ['heavy', '!rarely', '!red or yellow', '!rusty layers']],
  ['magnetite', '#2a2a2c', ['heavy', 'pulls', '!black', '!one mineral']],
  ['basalt', '#4a4743', ['!ordinary', 'weak or none', 'none', 'dark grains']],
];

export function meteorwrongStill(): { node: HTMLElement } {
  const { node, svg: s } = still(SW, 262);
  s.append(ink(12, 24, 'Meteorite or meteorwrong?', { as: 'title' }));
  const cols = ['Heft', 'Magnet', 'Streak', 'Inside'];
  const at = [152, 216, 278, 350];
  cols.forEach((c, i) => s.append(ink(at[i], 50, c, { anchor: 'middle' })));
  ROWS.forEach(([name, color, cells], r) => {
    const y = 80 + r * 36;
    s.append(svg('rect', { x: 6, y: y - 20, width: SW - 12, height: 33, rx: 6, fill: r === 0 ? '#5d9a62' : '#ffffff', opacity: r === 0 ? 0.28 : r % 2 ? 0.35 : 0 }));
    s.append(pebble(21, y - 4, 10, 8, -10, color));
    name.split(' ').forEach((word, i, all) => s.append(ink(37, y + (all.length === 1 ? 0 : -7 + i * 14), word)));
    cells.forEach((v, i) => {
      const out = v.startsWith('!');
      const words = v.replace('!', '').split(' ');
      const lines = words.length < 2 ? words : [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')];
      if (out) s.append(svg('rect', { x: at[i] - 29.5, y: y - 19, width: 59, height: 31, rx: 6, fill: '#b5382a' }));
      lines.forEach((t2, n) => s.append(ink(at[i], y + (lines.length === 1 ? 0 : -6 + n * 13), t2, { as: out || r === 0 ? 'name' : 'note', anchor: 'middle', color: out ? '#ffffff' : COL.ink })));
    });
  });
  s.append(svg('rect', { x: 12, y: 245, width: 14, height: 10, rx: 3, fill: '#b5382a' }), soft(32, 254, 'the result that rules the stone out'));
  return { node };
}
