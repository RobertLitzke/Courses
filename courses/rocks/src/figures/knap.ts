// Lesson 9: knapping. A blow on the flat top (the platform) of a flint core
// starts a crack that spreads as a cone from the point struck, as in a
// window hit by a pebble (a Hertzian cone; in flint its sides open at about
// 50° to 70° from the line of the blow, drawn here at 55°). If the edge
// between the platform and the face is less than a right angle and the blow
// lands a few millimetres in from it, the cone's outer side runs out through
// the face and a flake comes away, with a bulb where the cone began. Struck
// right at the edge, the edge just crumbles; struck too far in, the cone stays
// inside the core and no flake comes off. With an edge angle over 90° the
// cone cannot reach the face at all. The thresholds are rounded rules of
// thumb from knappers' practice, not a fracture simulation.
// Goal 'flake': strike off a long flake.

import { svg } from 'didactics/dom';
import { label, line, redraw } from 'didactics/draw';
import { COL, figure, frame, guessFirst, slider, tint } from './kit';

export type Knap = 'crush' | 'flake' | 'none';

/** What a blow `d` mm in from the edge of a platform with edge angle `a` degrees does, and the flake's length in mm. */
export function strike(a: number, d: number): { result: Knap; length: number } {
  if (d < 2) return { result: 'crush', length: 0 };
  if (a >= 90) return { result: 'none', length: 0 };
  // The more acute the edge, the further in a hand blow can still take a flake.
  const reach = 6 + (90 - a) * 0.4;
  if (d > reach) return { result: 'none', length: 0 };
  // A thicker flake (struck further in) runs further down the face before it turns out.
  return { result: 'flake', length: Math.min(60, d * 5) };
}

/** How far in (mm) a hand blow can still take a flake off an edge of angle `a`. */
export const reach = (a: number) => 6 + (90 - a) * 0.4;

const W = 400;
const H = 220;
const S = 2.4; // px per mm

export const knapFigure = figure(['flake'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let a = 90;
  let d = 14;
  let struck = false;

  const paint = () => {
    const r = strike(a, d);
    const top = 40;
    const ex = 260; // the edge
    const lean = ((90 - a) * Math.PI) / 180;
    const bottom = top + 60 * S;
    const faceX = (y: number) => ex + Math.tan(lean) * (y - top);
    const core = `M80,${top} L${ex},${top} L${faceX(bottom)},${bottom} L80,${bottom} Z`;
    const px = ex - d * S;
    const parts: SVGElement[] = [
      svg('path', { d: core, fill: '#3a3a40', stroke: COL.ink, 'stroke-width': 1.5 }),
      label(90, top - 8, 'platform', { size: 'small', soft: true }),
      label(faceX(bottom) + 6, bottom - 4, 'face', { size: 'small', soft: true }),
      label(ex + 6, top + 14, `${a}°`, { size: 'small', fill: COL.you }),
    ];
    // The hammerstone.
    parts.push(svg('ellipse', { cx: px, cy: top - 22, rx: 16, ry: 11, fill: '#9a9488', stroke: COL.ink }), line(px, top - 10, px, top, COL.you, 2));
    if (struck) {
      const cone = (55 * Math.PI) / 180;
      if (r.result === 'crush') {
        parts.push(svg('path', { d: `M${ex - 6},${top} l3,6 l4,-2 l2,6 l-3,0 Z`, fill: tint(COL.paper, 0.7) }));
      } else if (r.result === 'flake') {
        const len = r.length * S;
        const endX = faceX(top + len * Math.cos(lean));
        const endY = top + len * Math.cos(lean);
        // The flake, pulled away from the face.
        const flake = `M${px},${top} Q${px + 8},${top + 18} ${(px + endX) / 2 + 6},${(top + endY) / 2} L${endX},${endY} L${ex},${top} Z`;
        parts.push(svg('path', { d: flake, fill: '#55555c', stroke: COL.ink, transform: 'translate(34,4)' }));
        parts.push(svg('path', { d: `M${px},${top} Q${px + 8},${top + 18} ${(px + endX) / 2 + 6},${(top + endY) / 2} L${endX},${endY}`, fill: 'none', stroke: COL.weak, 'stroke-width': 1.5 }));
      } else {
        parts.push(line(px, top, px + Math.tan(cone) * 40, top + 40, COL.weak, 1.5, { 'stroke-dasharray': '3 3' }), line(px, top, px - Math.tan(cone) * 40, top + 40, COL.weak, 1.5, { 'stroke-dasharray': '3 3' }));
      }
    }
    parts.push(label(16, 18, 'A flint core, in section', { bold: true }));
    redraw(g, ...parts);
    f.readout.textContent = !struck
      ? 'Set where to strike and the angle of the edge, then strike.'
      : r.result === 'crush'
        ? 'Struck right on the edge: the edge crumbles into chips and no flake comes away.'
        : r.result === 'none'
          ? a >= 90
            ? 'The edge is a right angle or more: the crack spreads as a cone into the core and never reaches the face.'
            : `Struck too far in for this edge: a hand blow cannot drive the crack out, and it stays inside the core. On a ${a}° edge, flakes come off up to about ${Math.round(reach(a))} mm in.`
          : `A flake about ${Math.round(r.length)} mm long comes away, with a curved bulb where the crack began.`;
    if (struck && r.result === 'flake' && r.length >= 40) t.done();
  };

  const sA = slider('Edge angle', { min: 60, max: 100, step: 1, value: a, show: (v) => `${v}°`, onInput: (v) => { a = v; struck = false; paint(); }, color: 'you' });
  const sD = slider('Strike this far in from the edge', { min: 0, max: 20, step: 0.5, value: d, show: (v) => `${v} mm`, onInput: (v) => { d = v; struck = false; paint(); }, color: 'you' });
  const strikeBtn = document.createElement('button');
  strikeBtn.className = 'chip';
  strikeBtn.type = 'button';
  strikeBtn.textContent = 'Strike';
  strikeBtn.onclick = () => { struck = true; paint(); };
  f.controls.append(sA.node, sD.node, strikeBtn);
  paint();
  guessFirst(t, f, {
    ask: 'This core has a square edge, 90°. Struck 14 mm in from the edge, what comes off?',
    options: ['A long flake', 'Only crumbs from the edge', 'Nothing: the crack stays in the core'],
    answer: 2,
    why: [
      'A flake needs the crack to come out through the face, and a square edge leaves it nowhere to go.',
      'Crumbs come from a blow right on the edge, not 14 mm in.',
      'On a square edge the cone of the crack spreads down into the core and never reaches the face.',
    ],
    sliders: [],
    hidden: [sA.node, sD.node, strikeBtn],
    after: () => { struck = true; paint(); },
  });
  return f.node;
});
