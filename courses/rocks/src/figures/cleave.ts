// Lesson 3: cleavage against fracture. The reader strikes a crystal again and
// again. Calcite splits along three sets of weakly bonded planes that are not
// at right angles, so every piece is the same slanted box (a rhomb, drawn with
// its true angles). Rock salt's three sets cross at right angles, so it breaks
// into square-cornered blocks. Quartz has no planes of weak bonding and breaks
// along curved, shell-like surfaces (conchoidal fracture). The weak planes are
// drawn on the unbroken crystal in the course's color for weak bonds, so the
// reader can see where the break will run before striking.
// Goal 'cleave': break calcite twice and quartz once.

import { el, svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { redraw } from 'didactics/draw';
import { DUSK, glide, sheet } from '../../../../models/diagram-art/src/sheet';
import { mix } from '../../../../models/diagram-art/src/paint';
import { CREAM, words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, pills } from './kit';

type Kind = 'calcite' | 'halite' | 'quartz';

/** A piece in skewed coordinates: u along one cleavage, v along the other. */
export interface Piece { u0: number; u1: number; v0: number; v1: number }

/** Split the largest piece along a cleavage plane, at a fraction set by `r` (0 to 1). */
export function cleave(pieces: Piece[], r: number, alongU: boolean): Piece[] {
  const area = (p: Piece) => (p.u1 - p.u0) * (p.v1 - p.v0);
  const big = pieces.reduce((a, b) => (area(b) > area(a) ? b : a));
  const f = 0.3 + 0.4 * r;
  const rest = pieces.filter((p) => p !== big);
  if (alongU) {
    const u = big.u0 + (big.u1 - big.u0) * f;
    return [...rest, { ...big, u1: u }, { ...big, u0: u }];
  }
  const v = big.v0 + (big.v1 - big.v0) * f;
  return [...rest, { ...big, v1: v }, { ...big, v0: v }];
}

const W = 400;
const H = 250;

type V3 = [number, number, number];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The three edges of a box whose edges all meet at angle `deg`, one face lying flat. */
export function boxEdges(deg: number): [V3, V3, V3] {
  const c = Math.cos((deg * Math.PI) / 180);
  const s = Math.sin((deg * Math.PI) / 180);
  const y = (c - c * c) / s;
  return [[1, 0, 0], [c, s, 0], [c, y, Math.sqrt(1 - c * c - y * y)]];
}

/** Calcite's face angles are 78° and 102° (its faces meet at 75° and 105°); rock salt's are square. */
const EDGES: Record<Exclude<Kind, 'quartz'>, [V3, V3, V3]> = { calcite: boxEdges(101.9), halite: boxEdges(90) };
const FILL: Record<Kind, string> = { calcite: '#f0dba6', halite: '#e3e8ee', quartz: '#c5d0da' };
/** A piece in three dimensions: a cleaved piece in the first two, and a range `w` along the third. */
interface Block extends Piece { w0: number; w1: number }

export const cleaveFigure = figure(['cleave'], (_ctx, t) => {
  const art = sheet(W, H, ...DUSK);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  let kind: Kind = 'calcite';
  let blocks: Block[] = [];
  let blows = 0;
  let burst = 1;
  const struck: Record<Kind, number> = { calcite: 0, halite: 0, quartz: 0 };
  let rng = makeRng(5);
  const reset = () => { blocks = [{ u0: 0, u1: 1, v0: 0, v1: 1, w0: 0, w1: 1 }]; blows = 0; rng = makeRng(5 + kind.length); };

  // Seen from in front, a little to the left and above.
  const TURN = -0.5;
  const TILT = 0.46;
  const see = (p: V3): V3 => {
    const x = p[0] * Math.cos(TURN) - p[1] * Math.sin(TURN);
    const y = p[0] * Math.sin(TURN) + p[1] * Math.cos(TURN);
    return [x, p[2] * Math.cos(TILT) + y * Math.sin(TILT), p[2] * Math.sin(TILT) - y * Math.cos(TILT)];
  };

  const drawBlocks = (parts: SVGElement[], k: Exclude<Kind, 'quartz'>) => {
    const [a, b, c] = EDGES[k];
    const S = blows ? 104 - blows * 3 : 118;
    const mid = add(add(add([0, 0, 0], a, 0.5), b, 0.5), c, 0.5);
    const gap = blows ? (0.24 + blows * 0.03) * burst : 0;
    const at = (u: number, v: number, w: number, p: Block): [number, number] => {
      const [mu, mv, mw] = [(p.u0 + p.u1) / 2 - 0.5, (p.v0 + p.v1) / 2 - 0.5, (p.w0 + p.w1) / 2 - 0.5];
      const q = see(add(add(add(add([0, 0, 0], a, u + mu * gap * 2), b, v + mv * gap * 2), c, w + mw * gap * 1.5), mid, -1));
      return [140 + q[0] * S, 128 - q[1] * S];
    };
    const depth = (p: Block) => see(add(add(add([0, 0, 0], a, (p.u0 + p.u1) / 2), b, (p.v0 + p.v1) / 2), c, (p.w0 + p.w1) / 2))[2];
    // The three faces turned to the reader, each with its share of the light.
    const face = (n: V3) => (see(n)[2] > 0 ? 1 : 0);
    const [fu, fv, fw] = [face(cross(b, c)), face(cross(c, a)), face(cross(a, b))];
    for (const p of [...blocks].sort((x, y) => depth(x) - depth(y))) {
      const [u, v, w] = [fu ? p.u1 : p.u0, fv ? p.v1 : p.v0, fw ? p.w1 : p.w0];
      const sides: [[number, number, number][], string][] = [
        [[[u, p.v0, p.w0], [u, p.v1, p.w0], [u, p.v1, p.w1], [u, p.v0, p.w1]], mix(FILL[k], '#4a3a63', 0.52)],
        [[[p.u0, v, p.w0], [p.u1, v, p.w0], [p.u1, v, p.w1], [p.u0, v, p.w1]], mix(FILL[k], '#4a3a63', 0.2)],
        [[[p.u0, p.v0, w], [p.u1, p.v0, w], [p.u1, p.v1, w], [p.u0, p.v1, w]], mix(FILL[k], '#ffffff', 0.4)],
      ];
      for (const [corners, fill] of sides) {
        const pts = corners.map(([x, y, z]) => at(x, y, z, p));
        parts.push(svg('polygon', { points: pts.map((q) => q.map((n) => n.toFixed(1)).join(',')).join(' '), fill, stroke: '#2b2340', 'stroke-width': 1.1, 'stroke-linejoin': 'round' }));
        if (blows) continue;
        // Before the first blow: where the weak planes come to the surface, two of each set.
        for (const j of [1 / 3, 2 / 3]) for (const [m, n, o, q] of [[0, 1, 3, 2], [0, 3, 1, 2]]) {
          const on = (s: number, e: number): [number, number] => [pts[s][0] + (pts[e][0] - pts[s][0]) * j, pts[s][1] + (pts[e][1] - pts[s][1]) * j];
          const [l, r] = [on(m, n), on(o, q)];
          parts.push(svg('path', { d: `M${l[0].toFixed(1)},${l[1].toFixed(1)} L${r[0].toFixed(1)},${r[1].toFixed(1)}`, stroke: COL.weak, 'stroke-width': 1.5, 'stroke-dasharray': '4 4', fill: 'none' }));
        }
      }
    }
  };

  const drawQuartz = (parts: SVGElement[]) => {
    const lump: [number, number][] = [[92, 170], [76, 112], [112, 66], [176, 50], [232, 74], [246, 128], [214, 178], [150, 194]];
    const outline = `M${lump.map((p) => p.join(',')).join(' L')} Z`;
    const id = 'quartz-lump';
    parts.push(svg('clipPath', { id }, svg('path', { d: outline })),
      svg('path', { d: outline, fill: FILL.quartz, stroke: '#2b2340', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }));
    const inside = svg('g', { 'clip-path': `url(#${id})` },
      svg('path', { d: 'M112,66 L176,50 L232,74 L168,104 Z', fill: '#ffffff', opacity: 0.5 }),
      svg('path', { d: 'M168,104 L232,74 L246,128 L214,178 L150,194 Z', fill: '#4a3a63', opacity: 0.3 }));
    // Each blow lands on an edge, and leaves a bowl with ripples spreading from where it hit.
    const hits: [number, number, number][] = [[232, 74, 58], [92, 170, 56], [176, 50, 48], [214, 178, 54], [76, 112, 46], [150, 194, 44]];
    hits.slice(0, blows).forEach(([x, y, r], i) => {
      const size = r * (i === blows - 1 ? 0.35 + 0.65 * burst : 1);
      inside.append(svg('circle', { cx: x, cy: y, r: size, fill: mix(FILL.quartz, '#ffffff', 0.55) }));
      for (let q = 1; q <= 4; q++) inside.append(svg('circle', { cx: x, cy: y, r: (size * q) / 5, fill: 'none', stroke: '#6b6385', 'stroke-width': 1.3, opacity: 0.35 + q * 0.12 }));
      inside.append(svg('circle', { cx: x, cy: y, r: size, fill: 'none', stroke: '#2b2340', 'stroke-width': 1.2 }));
    });
    parts.push(inside);
    // The flakes, each a shell with the same ripples.
    for (let i = 0; i < blows; i++) {
      const [x, y] = [288 + (i % 3) * 40, 158 + Math.floor(i / 3) * 38];
      const r = 17;
      parts.push(svg('g', { transform: `translate(${x} ${y}) rotate(${(i * 47) % 70 - 30}) scale(${i === blows - 1 ? 0.4 + 0.6 * burst : 1})` },
        svg('path', { d: `M0,${-r * 0.7} C${r},${-r * 0.6} ${r},${r * 0.7} 0,${r * 0.8} C${-r},${r * 0.7} ${-r},${-r * 0.6} 0,${-r * 0.7} Z`, fill: mix(FILL.quartz, '#ffffff', 0.35), stroke: '#2b2340', 'stroke-width': 1.1 }),
        ...[0.4, 0.75, 1.1].map((q) => svg('path', { d: `M${-r * 0.62 * Math.min(1, q)},${-r * 0.7 + r * q * 0.75} Q0,${-r * 0.7 + r * q * 1.25} ${r * 0.62 * Math.min(1, q)},${-r * 0.7 + r * q * 0.75}`, fill: 'none', stroke: '#6b6385', 'stroke-width': 1.1 }))));
    }
  };

  // Why it breaks there: the bonds inside, seen face on. Two weak planes cross a cleaving crystal; quartz has none.
  const drawBonds = (parts: SVGElement[]) => {
    const [x0, y0, step] = [296, 40, 25];
    const slant = kind === 'calcite' ? 0.21 : 0;
    const at = (c: number, r: number): [number, number] => [x0 + c * step + (3 - r) * step * slant, y0 + r * step];
    parts.push(svg('rect', { x: 278, y: 8, width: 114, height: 128, rx: 8, fill: '#15121f', opacity: 0.5 }), words(335, 25, 'bonds inside', { as: 'note', anchor: 'middle', edge: 'none' }));
    const bond = (a: [number, number], b: [number, number], weak: boolean) => parts.push(svg('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: weak ? '#ff9a4d' : '#f0dcc0', 'stroke-width': weak ? 1.8 : 3, 'stroke-dasharray': weak ? '3 3.5' : 'none' }));
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      if (c < 3) bond(at(c, r), at(c + 1, r), kind !== 'quartz' && c === 1);
      if (r < 3) bond(at(c, r), at(c, r + 1), kind !== 'quartz' && r === 1);
    }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) parts.push(svg('circle', { cx: at(c, r)[0], cy: at(c, r)[1], r: 5, fill: '#b8acc0', stroke: '#2b2340', 'stroke-width': 1 }));
    parts.push(words(335, 131, kind === 'quartz' ? 'strong all round' : 'weak planes', { as: 'note', anchor: 'middle', edge: 'none', color: kind === 'quartz' ? CREAM : '#ffb070' }));
  };

  const NAMES: Record<Kind, string> = { calcite: 'Calcite', halite: 'Rock salt', quartz: 'Quartz' };
  const draw = () => {
    const parts: SVGElement[] = [svg('ellipse', { cx: kind === 'quartz' ? 160 : 140, cy: 206, rx: 120, ry: 12, fill: '#181426', opacity: 0.4 })];
    if (kind === 'quartz') drawQuartz(parts);
    else drawBlocks(parts, kind);
    drawBonds(parts);
    const line = blows === 0
      ? kind === 'quartz' ? 'no weak planes: bonds equally strong all round' : 'dashed: planes where the bonds are weakest'
      : kind === 'quartz' ? 'curved breaks, rippled like a shell' : kind === 'calcite' ? `${blocks.length} pieces, every one a slanted box` : `${blocks.length} pieces, every one square-cornered`;
    parts.push(words(16, 24, NAMES[kind], { as: 'title', edge: 'none' }), words(16, H - 12, line, { as: 'note', color: blows === 0 && kind !== 'quartz' ? '#ffb070' : CREAM }));
    redraw(g, ...parts);
  };
  const crack = glide((k) => { burst = k; draw(); }, 0.4);

  const paint = () => {
    draw();
    const says: Record<Kind, string> = {
      calcite: 'The break runs along a weak plane, so every new face is flat and every piece keeps the slant of the crystal it came from: three directions of cleavage, none at right angles.',
      halite: 'Rock salt has three directions of cleavage too, but at right angles, so it breaks into cubes and boxes with square corners.',
      quartz: 'With no weak plane to follow, the crack curves through the stone. It leaves a bowl ringed with ripples and takes off a flake like a shell: conchoidal fracture.',
    };
    f.readout.textContent = blows ? says[kind] : kind === 'quartz' ? 'Quartz has no weak planes. Where will it break? Strike it.' : 'Look at the dashed planes, then strike the crystal and see where it breaks.';
    strike.textContent = blows >= 6 ? 'Start again' : blows ? 'Strike again' : 'Strike it';
    if (struck.calcite >= 2 && struck.quartz >= 1) t.done();
  };

  const kinds = pills('Crystal', { options: ['Calcite', 'Rock salt', 'Quartz'], value: 0, onInput: (i) => { kind = (['calcite', 'halite', 'quartz'] as Kind[])[i]; reset(); paint(); }, color: COL.you });
  const strike = el('button.btn', { type: 'button', onclick: () => {
    if (blows >= 6) { reset(); paint(); return; }
    blows++;
    struck[kind]++;
    if (kind !== 'quartz') blocks = split(blocks, rng(), (blows - 1) % 3);
    paint();
    crack();
  } }, 'Strike it') as HTMLButtonElement;
  f.controls.append(kinds.node, strike);
  reset();
  paint();
  return f.node;
});

/** One blow: every plane of one set gives, so the biggest piece splits along it, the way the crystal was not split last time. */
function split(blocks: Block[], r: number, axis: number): Block[] {
  // Along one of the planes drawn on the whole crystal, a third or two thirds across; halfway after that.
  const cut = (span: number) => (span > 0.9 ? (r < 0.5 ? 1 / 3 : 2 / 3) : 0.5);
  const size = (p: Block) => (p.u1 - p.u0) * (p.v1 - p.v0) * (p.w1 - p.w0);
  const big = blocks.reduce((a, b) => (size(b) > size(a) ? b : a));
  const rest = blocks.filter((p) => p !== big);
  if (axis === 2) {
    const w = big.w0 + (big.w1 - big.w0) * cut(big.w1 - big.w0);
    return [...rest, { ...big, w1: w }, { ...big, w0: w }];
  }
  return [...rest, ...cleave([big], (cut(axis === 0 ? big.u1 - big.u0 : big.v1 - big.v0) - 0.3) / 0.4, axis === 0).map((p) => ({ ...big, ...p }))];
}
