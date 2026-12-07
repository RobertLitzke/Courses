// Lesson 3: cleavage against fracture. The reader strikes a crystal again and
// again. Calcite splits along three planes of weak bonding that are not at
// right angles, so every piece is the same slanted box (drawn flat as a
// parallelogram with its 75° and 105° angles, the angles of calcite's
// cleavage rhomb). Halite splits along three planes at right angles, into
// cubes (drawn as rectangles). Quartz has no planes of weak bonding and
// breaks along curved, shell-like surfaces (conchoidal fracture): each blow
// takes a scalloped flake with ripple ridges on it. The inset shows why, with
// the bonds coloured as in every figure: strong dark, weak dashed orange.
// Goal 'cleave': break calcite twice and quartz once.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { label, line, redraw } from 'didactics/draw';
import { COL, choices, figure, frame, tint } from './kit';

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
const H = 220;
const ANGLE: Record<Kind, number> = { calcite: (75 * Math.PI) / 180, halite: Math.PI / 2, quartz: Math.PI / 2 };
const FILL: Record<Kind, string> = { calcite: COL.calcite, halite: '#f2ece6', quartz: COL.quartz };

export const cleaveFigure = figure(['cleave'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let kind: Kind = 'calcite';
  let pieces: Piece[] = [{ u0: 0, u1: 1, v0: 0, v1: 1 }];
  let blows = 0;
  const struck: Record<Kind, number> = { calcite: 0, halite: 0, quartz: 0 };
  let rng = makeRng(5);

  const reset = () => { pieces = [{ u0: 0, u1: 1, v0: 0, v1: 1 }]; blows = 0; rng = makeRng(5 + kind.length); };

  const drawCleaved = (parts: SVGElement[]) => {
    const a = ANGLE[kind];
    const S = 150;
    const ox = 50;
    const oy = 190;
    // Spread the pieces apart from the middle, more with each blow.
    const spread = 4 + blows * 2;
    for (const p of pieces) {
      const mu = (p.u0 + p.u1) / 2 - 0.5;
      const mv = (p.v0 + p.v1) / 2 - 0.5;
      const corner = (u: number, v: number) => {
        const uu = u + mu * spread * 0.04;
        const vv = v + mv * spread * 0.04;
        return [ox + uu * S + vv * S * Math.cos(a), oy - vv * S * Math.sin(a)];
      };
      const pts = [corner(p.u0, p.v0), corner(p.u1, p.v0), corner(p.u1, p.v1), corner(p.u0, p.v1)];
      parts.push(svg('polygon', { points: pts.map((q) => q.join(',')).join(' '), fill: FILL[kind], stroke: COL.ink, 'stroke-width': 1.2 }));
      // A highlight on one face: cleavage faces are flat and flash.
      parts.push(line(pts[0][0] + 4, pts[0][1] - 4, pts[1][0] - 4, pts[1][1] - 4, tint(COL.light, 0.6), 1));
    }
  };

  const drawQuartz = (parts: SVGElement[]) => {
    const cx = 120;
    const cy = 120;
    // The parent lump, with one scallop bitten out per blow.
    let d = `M${cx - 70},${cy + 50} L${cx - 80},${cy - 20} L${cx - 20},${cy - 70} L${cx + 60},${cy - 50} L${cx + 75},${cy + 30} L${cx + 10},${cy + 70} Z`;
    parts.push(svg('path', { d, fill: FILL.quartz, stroke: COL.ink, 'stroke-width': 1.2 }));
    const r2 = makeRng(9);
    for (let i = 0; i < blows; i++) {
      const ang = r2() * Math.PI * 2;
      const bx = cx + Math.cos(ang) * 62;
      const by = cy + Math.sin(ang) * 52;
      const rad = 18 + r2() * 10;
      // The scar: a hollow with concentric ridges, like the inside of a shell.
      parts.push(svg('circle', { cx: bx, cy: by, r: rad, fill: tint(COL.paper, 0.9), stroke: COL.ink, 'stroke-width': 1 }));
      for (let k = 1; k <= 3; k++) parts.push(svg('path', { d: `M${bx - rad * 0.9 + k * 4},${by} a${rad - k * 4},${rad - k * 4} 0 0 1 ${2 * (rad - k * 4)},0`, fill: 'none', stroke: COL.soft, 'stroke-width': 0.8 }));
      // The flake that came off, set to the right.
      const fx = 250 + (i % 3) * 45;
      const fy = 60 + Math.floor(i / 3) * 55 + (i % 2) * 10;
      d = `M${fx},${fy} q20,-24 40,0 q-20,14 -40,0 Z`;
      parts.push(svg('path', { d, fill: FILL.quartz, stroke: COL.ink, 'stroke-width': 1 }));
      parts.push(svg('path', { d: `M${fx + 8},${fy - 2} q12,-12 24,0`, fill: 'none', stroke: COL.soft, 'stroke-width': 0.7 }));
    }
  };

  const drawInset = (parts: SVGElement[]) => {
    // The bonds behind it: rows of atoms, with a plane of weak bonds across a cleaving crystal.
    const x0 = 290;
    const y0 = 150;
    parts.push(svg('rect', { x: x0 - 8, y: y0 - 14, width: 106, height: 66, rx: 6, fill: COL.paper, stroke: COL.grid }));
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 5; c++) {
        const x = x0 + c * 22;
        const y = y0 + r * 20;
        if (c < 4) parts.push(line(x, y, x + 22, y, COL.strong, 1.6));
        if (r < 2) {
          const weak = kind !== 'quartz' && r === 0;
          parts.push(line(x, y, x, y + 20, weak ? COL.weak : COL.strong, weak ? 1.4 : 1.6, weak ? { 'stroke-dasharray': '3 3' } : {}));
        }
        parts.push(svg('circle', { cx: x, cy: y, r: 3, fill: COL.ink }));
      }
    }
    parts.push(label(x0 + 45, y0 + 62, kind === 'quartz' ? 'strong in every direction' : 'a plane of weaker bonds', { size: 'small', anchor: 'middle', soft: true }));
  };

  const paint = () => {
    const parts: SVGElement[] = [];
    if (kind === 'quartz') drawQuartz(parts);
    else drawCleaved(parts);
    drawInset(parts);
    parts.push(label(16, 18, `${kind[0].toUpperCase()}${kind.slice(1)}, after ${blows} blow${blows === 1 ? '' : 's'}`, { bold: true }));
    redraw(g, ...parts);
    const words: Record<Kind, string> = {
      calcite: 'Every piece is the same slanted box, with the same angles as the crystal it came from: three directions of cleavage, none at right angles.',
      halite: 'Every piece is a smaller box with square corners: three directions of cleavage at right angles, so rock salt breaks into cubes.',
      quartz: 'No flat faces at all. Each blow takes off a curved flake and leaves a hollow with ridges like the inside of a shell: conchoidal fracture.',
    };
    f.readout.textContent = blows === 0 ? 'Strike the crystal and see how it breaks.' : words[kind];
    if (struck.calcite >= 2 && struck.quartz >= 1) t.done();
  };

  const kinds = choices(['Calcite', 'Rock salt', 'Quartz'], (i) => { kind = (['calcite', 'halite', 'quartz'] as Kind[])[i]; reset(); paint(); });
  const strike = choices(['Strike it'], () => {
    if (blows >= 6) { reset(); paint(); return; }
    blows++;
    struck[kind]++;
    if (kind !== 'quartz') pieces = cleave(pieces, rng(), blows % 2 === 1);
    paint();
  });
  f.controls.append(kinds.node, strike.node);
  kinds.pick(0);
  return f.node;
});
