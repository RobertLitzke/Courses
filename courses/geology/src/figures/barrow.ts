// Lesson 5, Garnets in the mud: buried mud is heated and squeezed into new
// minerals, in zones that map how deep and hot the rock once was. The range
// worn down to its roots is in roots.ts.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, slider } from './kit';
import { bed, INK, LOOK } from './look';
import { arrow, shape, tuck } from './pieces';

const W = 400;

// ---- Burial: depth, heat and the minerals that grow -----------------------------------

export interface Zone {
  name: string;
  /** Lowest temperature, °C, along a Barrow-type path. */
  from: number;
  color: string;
  rock: string;
  says: string;
}

// The zones Barrow mapped, by the temperature each mineral first grows at (rough, at middle depths).
export const ZONES: Zone[] = [
  { name: 'mud and shale', from: -Infinity, color: '#d8cdb8', rock: 'Shale', says: 'still the clay minerals it was laid down with' },
  { name: 'chlorite', from: 300, color: '#b9d1a3', rock: 'Slate', says: 'clay turns to tiny flakes of green chlorite and white mica' },
  { name: 'biotite', from: 420, color: '#9bb98a', rock: 'Phyllite', says: 'black mica (biotite) grows, and the flakes give a silky sheen' },
  { name: 'garnet', from: 480, color: '#d9a0a0', rock: 'Schist', says: 'red garnets grow, the size of peas, in a glittering schist' },
  { name: 'staurolite', from: 550, color: '#d3b07a', rock: 'Schist', says: 'brown staurolite crystals join the garnets' },
  { name: 'kyanite', from: 600, color: '#9fb6d8', rock: 'Schist', says: 'blue blades of kyanite grow' },
  { name: 'sillimanite', from: 660, color: '#c2a6cf', rock: 'Gneiss', says: 'kyanite gives way to needles of sillimanite, and the minerals sort into light and dark bands' },
];

/** Where kyanite, andalusite and sillimanite meet: about 500 °C at about 14 km down. */
const TRIPLE = { t: 500, km: 14 };

export const T0 = 15;

function zoneAt(t: number, km: number): { zone: Zone; note?: string } {
  const z = [...ZONES].reverse().find((zz) => t >= zz.from) ?? ZONES[0];
  if (km > 15 && t / km < 10 && t >= 200) return { zone: { name: 'blueschist', from: 0, color: '#6f8fb3', rock: 'Blueschist', says: 'deep but cold, so blue minerals grow that need high pressure: this happens where one plate dives under another' } };
  if (t > 700) return { zone: z, note: 'Hot enough for the rock to start melting. Granite can form from the melt.' };
  // Shallow and hot: andalusite in place of kyanite.
  if (z.name === 'kyanite' && km < TRIPLE.km) return { zone: { name: 'andalusite', from: 600, color: '#c9c09a', rock: 'Hornfels or schist', says: 'shallow and hot, so andalusite grows in place of kyanite, as next to a body of granite' } };
  return { zone: z };
}

// What it is for: reading how deep and hot a rock has been from the minerals in
// it. The solid line is the way the rock has come; the dashes are the way on.
export const burialFigure = figure(['garnet'], (_ctx, t) => {
  const f = LOOK.frame(W, 292, 4);
  f.svg.setAttribute('aria-label', 'A chart with temperature across and depth down. Bands show which mineral grows at each temperature, from chlorite to sillimanite, with blueschist in the cold, deep corner and melting on the hot side. A dot follows a rock as it is buried.');
  const g = svg('g');
  let depth = 5;
  let grad = 25;
  const [TOP, FOOT] = [32, 246];
  const a = axes(LOOK, {
    x: 40, y: TOP, w: 348, h: FOOT - TOP,
    across: { from: 0, to: 800, marks: [0, 200, 400, 600, [800, '800 °C']], name: 'temperature' },
    up: { from: 40, to: 0, marks: [[0, '0 km'], 10, 20, 30, 40], name: 'depth, and the mineral that grows there' },
  });
  tuck(a.ground, 388, '800 °C');
  const X = (v: number) => a.X(v);
  const Y = (v: number) => a.Y(v);
  const upright = (t0: number, km: number, text: string, color: string = INK) => {
    const [x, y] = [X(t0) - 4, Y(km)];
    const w = LOOK.ink(x, y, text, { color });
    w.setAttribute('transform', `rotate(90 ${x} ${y})`);
    return w;
  };
  f.svg.append(
    ...ZONES.map((z, i) => {
      const [from, to] = [Math.max(0, z.from), i + 1 < ZONES.length ? ZONES[i + 1].from : 800];
      return svg('rect', { x: X(from).toFixed(1), y: TOP, width: (X(to) - X(from)).toFixed(1), height: FOOT - TOP, fill: z.color, opacity: 0.8 });
    }),
    svg('rect', { x: X(600), y: TOP, width: X(660) - X(600), height: Y(TRIPLE.km) - TOP, fill: '#c9c09a' }),
    line(X(600), Y(TRIPLE.km), X(660), Y(TRIPLE.km), INK, 0.8),
    svg('rect', { x: X(700), y: TOP, width: X(800) - X(700), height: FOOT - TOP, fill: COL.heat, opacity: 0.4 }),
    // Cold and deep: below the 10 °C per km line.
    shape([[X(200), Y(20)], [X(400), Y(40)], [X(200), Y(40)]], '#6f8fb3'),
    ...a.ground.slice(1),
    LOOK.ink(X(100), Y(33), 'mud, shale', { anchor: 'middle' }),
    ...ZONES.slice(1).map((z, i, all) => upright(z.name === 'sillimanite' ? 680 : (z.from + (all[i + 1]?.from ?? 800)) / 2, z.name === 'kyanite' ? TRIPLE.km + 1 : 1, z.name)),
    upright(630, 1, 'andalusite'),
    LOOK.ink(X(750), Y(38.4), 'melting', { anchor: 'middle', color: '#7c2115' }),
    LOOK.ink(X(207), Y(38.4), 'blueschist', { color: '#14283f' }),
    g,
  );
  const paint = () => {
    const temp = T0 + grad * depth;
    const { zone, note } = zoneAt(temp, depth);
    // The path the rock takes as it is buried: the geotherm.
    const maxKm = Math.min(40, (800 - T0) / grad);
    const at = Math.min(800, temp);
    const wide = zone.rock.length * 7.6 + 14;
    // Under the path and to its left, clear of the minerals' names; to the right where the rock is cold and deep.
    const cold = depth > 22 && temp <= 420;
    const tx = cold ? X(at) + 12 : Math.max(44, X(at) - 12 - wide);
    const ty = cold ? Y(depth) - 21 : Math.min(FOOT - 22, Y(depth) + 6);
    redraw(g,
      line(X(T0), Y(0), X(T0 + grad * maxKm), Y(maxKm), INK, 1.4, { 'stroke-dasharray': '5 4' }),
      line(X(T0), Y(0), X(at), Y(Math.min(depth, maxKm)), INK, 2.6),
      svg('rect', { x: tx, y: ty, width: wide, height: 20, rx: 4, fill: '#fffaf0', opacity: 0.94 }),
      LOOK.ink(tx + wide / 2, ty + 15, zone.rock, { as: 'title', anchor: 'middle' }),
      svg('circle', { cx: X(at), cy: Y(depth), r: 7, fill: COL.heat, stroke: '#ffffff', 'stroke-width': 2 }),
    );
    f.readout.textContent = `${depth} km down at ${Math.round(temp)} °C. ${zone.rock}: ${zone.says}.${note ? ` ${note}` : ''}`;
    if (zone.name === 'garnet' && t.goal === 'garnet') t.done();
  };
  const ds = slider('Depth', 0, 40, 1, depth, (v) => `${v} km`, (v) => { depth = v; paint(); }, 'old');
  const gs = slider('Warming with depth', 8, 60, 1, grad, (v) => `${v} °C per km`, (v) => { grad = v; paint(); }, 'heat');
  f.controls.append(ds.node, gs.node);
  paint();
  return f.node;
});

// ---- Squeeze: flakes line up and the rock splits along them ---------------------------

interface Flake {
  x: number;
  y: number;
  /** Starting angle, radians. */
  a: number;
  len: number;
}

const FLAKES: Flake[] = (() => {
  const rng = makeRng(5);
  // One to a square of a loose grid, so no part of the rock is bare.
  return Array.from({ length: 160 }, (_, i) => ({ x: 52 + ((i % 20) + rng() * 0.9) * 15, y: 52 + (Math.floor(i / 20) + rng() * 0.9) * 20, a: rng() * Math.PI, len: 0.6 + rng() * 0.8 }));
})();

// What it is for: seeing that flakes end up lying across the squeeze, that heat
// only makes them larger, and that the rock then splits the way they lie.
export const squeezeFigure = figure(['cleavage'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 4);
  f.svg.setAttribute('aria-label', 'A block of mud seen close up, full of small pale flakes that point every way. As it is squeezed from above and below the flakes turn to lie flat, and the block starts to split between them.');
  const g = svg('g');
  f.svg.append(g);
  let squeeze = 0;
  let heat = 0;
  const MID = 132;
  const paint = () => {
    const s = squeeze / 100;
    const size = 4 + heat * 0.06;
    const half = 88 - s * 16;
    const PRESS = LOOK.deep(COL.pressure);
    // Each flake turns toward lying across the squeeze (flat, angle 0) as it is pressed.
    const angle = (a: number) => {
      const flat = a > Math.PI / 2 ? Math.PI : 0;
      return a + (flat - a) * Math.min(1, s * 1.15);
    };
    const splits = s >= 0.7;
    const SLABS = 5;
    // Once it splits, the slabs stand out of line at the right-hand end.
    const out = (k: number) => (splits ? [0, 9, 3, 14, 6][k] : 0);
    const parts: SVGElement[] = [];
    for (let k = 0; k < SLABS; k++) {
      const [y0, y1] = [MID - half + (k * 2 * half) / SLABS, MID - half + ((k + 1) * 2 * half) / SLABS];
      const x1 = 350 + out(k);
      if (k === 0 || splits) parts.push(bed([[46, y0], [x1, y0]], [[46, y1], [x1, y1]], '#6f675d', k + 3, splits ? 0.8 : 0.5));
      else parts.push(svg('rect', { x: 46, y: y0, width: x1 - 46, height: y1 - y0 + 0.5, fill: '#6f675d' }));
    }
    for (const fl of FLAKES) {
      const a = angle(fl.a);
      const L = size * fl.len * (1 + s * 0.3);
      const T = 0.9 + heat * 0.014;
      const y = MID + (fl.y - MID) * (half / 88) * 0.96;
      parts.push(svg('path', { d: `M${-L},0L0,${-T}L${L},0L0,${T}Z`, transform: `translate(${fl.x.toFixed(1)} ${y.toFixed(1)}) rotate(${((a * 180) / Math.PI).toFixed(1)})`, fill: heat > 50 ? '#fbf3dc' : '#dcd3bf' }));
    }
    if (splits) for (let k = 1; k < SLABS; k++) { const y = MID - half + (k * 2 * half) / SLABS; parts.push(line(46, y, 352, y, '#241d17', 1.3, { 'stroke-dasharray': '7 5' })); }
    const rock = s < 0.7 ? 'mud' : heat < 25 ? 'slate' : heat < 60 ? 'phyllite' : 'schist';
    parts.push(LOOK.ink(46, 24, `${rock}, close up`, { as: 'title' }));
    if (s > 0) {
      const w = 2 + s * 4;
      for (const x of [270, 228, 186]) parts.push(arrow(x, 10, x, MID - half - 4, PRESS, w), arrow(x, 254, x, MID + half + 4, PRESS, w));
      parts.push(LOOK.ink(290, 24, 'squeeze', { color: PRESS }));
    }
    if (splits) parts.push(LOOK.ink(354, 250, 'splits here', { anchor: 'end' }));
    redraw(g, ...parts);
    f.readout.textContent = s < 0.3
      ? 'Mud: the clay flakes lie every which way. Squeeze it from above and below.'
      : s < 0.7
        ? 'As the rock is squeezed, new flakes grow lying across the squeeze, and old ones turn to join them.'
        : `The flakes all lie flat across the squeeze, so the rock now splits easily along them (dashed lines). This is ${rock}: ${rock === 'slate' ? 'tiny flakes, so it splits into thin, smooth sheets for roofs' : rock === 'phyllite' ? 'flakes big enough to give a silky sheen' : 'flakes big enough to see, glittering on every split face'}.`;
    if (s >= 0.7 && t.goal === 'cleavage') t.done();
  };
  const ss = slider('Squeeze', 0, 100, 1, 0, (v) => (v < 30 ? 'none' : v < 70 ? 'some' : 'strong'), (v) => { squeeze = v; paint(); }, 'pressure');
  const hs = slider('Heat', 0, 100, 1, 0, (v) => (v < 25 ? 'warm' : v < 60 ? 'hot' : 'very hot'), (v) => { heat = v; paint(); }, 'heat');
  f.controls.append(ss.node, hs.node);
  paint();
  return f.node;
});
