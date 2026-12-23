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
import { redraw } from 'didactics/draw';
import { COL, figure, guessFirst, slider } from './kit';
import { frame, ink, soft, span } from './art';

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
const H = 272;
const S = 3; // px per mm

export const knapFigure = figure(['flake'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let a = 90;
  let d = 14;
  let struck = false;

  const paint = () => {
    const r = strike(a, d);
    const top = 74;
    const ex = 236; // the edge
    const lean = ((90 - a) * Math.PI) / 180;
    const bottom = top + 60 * S;
    const faceX = (y: number) => ex + Math.tan(lean) * (y - top);
    const px = ex - d * S;
    const parts: SVGElement[] = [
      ink(12, 24, 'A flint core', { as: 'title' }),
      svg('path', { d: `M20,${top} L${ex},${top} L${faceX(bottom)},${bottom} Q140,${bottom + 12} 34,${bottom - 6} Q10,${top + 90} 20,${top} Z`, fill: '#3b4049' }),
      svg('path', { d: `M20,${top} L${ex},${top} L${faceX(top + 9)},${top + 9} L20,${top + 11} Z`, fill: '#5b626d' }),
      ...[[60, 100], [120, 150], [70, 190], [150, 206]].map(([x, y]) => svg('path', { d: `M${x},${y} q26,-16 54,2`, fill: 'none', stroke: '#565d68', 'stroke-width': 2 })),
      ink(30, top - 8, 'platform', { as: 'note' }), soft(Math.min(340, faceX(bottom) + 8), bottom - 4, 'face'),
    ];
    // The edge's angle, and how far in the blow lands.
    const q = 34;
    const [bx, by] = [ex + Math.sin(lean) * q, top + Math.cos(lean) * q];
    parts.push(svg('path', { d: `M${ex - q},${top} A${q},${q} 0 0 0 ${bx},${by}`, fill: 'none', stroke: COL.you, 'stroke-width': 3 }), a < 80 ? ink(ex - 42, top + 40, `${a}° edge`, { color: '#ffc58a', anchor: 'end' }) : ink(ex + 44, top + 30, `${a}° edge`, { color: '#a85f17' }));
    if (d > 1.5) parts.push(span(px, top - 8, ex, top - 8, '#a85f17'));
    parts.push(ink(ex + 8, top - 4, `${d} mm in`, { color: '#a85f17' }));
    // The hammerstone, just over the platform before the blow and on it after.
    const hy = top - (struck ? 17 : 27);
    parts.push(svg('ellipse', { cx: px, cy: hy, rx: 25, ry: 17, fill: '#8f887b' }), svg('ellipse', { cx: px - 5, cy: hy - 5, rx: 15, ry: 8, fill: '#b5ae9f' }), svg('path', { d: `M${px + 34},${hy - 16} v20 m-5,-7 l5,8 l5,-8`, fill: 'none', stroke: COL.ink, 'stroke-width': 2, opacity: struck ? 0 : 0.7 }));
    if (struck) {
      const crack = (path: string) => [svg('path', { d: path, fill: 'none', stroke: '#1c1f24', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.5 }), svg('path', { d: path, fill: 'none', stroke: '#ffb070', 'stroke-width': 2.6, 'stroke-linecap': 'round' })];
      if (r.result === 'crush') {
        parts.push(...[[4, 10, 5], [14, 20, 4], [22, 8, 3], [10, 32, 3], [28, 26, 2.5]].map(([x, y, s]) => svg('path', { d: `M${ex + x},${top + y} l${s},${-s} l${s},${s * 1.4} l${-s * 1.5},${s * 0.6} Z`, fill: '#6b727d' })), ink(ex + 44, top + 42, 'crumbs'));
      } else if (r.result === 'flake') {
        const len = r.length * S;
        const endY = top + len * Math.cos(lean);
        const endX = faceX(endY);
        const edge = `M${px},${top} Q${px + 16},${top + 12} ${(px + endX) / 2 + 8 + d * 0.4},${(top + endY) / 2} L${endX},${endY}`;
        parts.push(svg('path', { d: `${edge} L${ex},${top} Z`, fill: '#f3e6cd' }), ...crack(edge),
          svg('g', { transform: `translate(${44 + d},6) rotate(4 ${ex} ${top})` },
            svg('path', { d: `${edge} L${ex},${top} Z`, fill: '#6d7581' }), svg('path', { d: `M${px + 5},${top + 5} Q${px + 18},${top + 16} ${(px + endX) / 2 + 12 + d * 0.4},${(top + endY) / 2}`, fill: 'none', stroke: '#aab2bd', 'stroke-width': 2.5 })),
          ink(388, (top + endY) / 2 - 10, `${Math.round(r.length)} mm flake`, { anchor: 'end' }));
      } else {
        const c = (55 * Math.PI) / 180;
        const w = Math.min(84, a >= 90 ? 200 : 84);
        parts.push(...crack(`M${px},${top} L${px - Math.sin(c) * w},${top + Math.cos(c) * w}`), ...crack(`M${px},${top} L${px + Math.min(Math.sin(c) * w, ex - px - 6)},${top + Math.min(Math.sin(c) * w, ex - px - 6) / Math.tan(c)}`), ink(px - 74, top + 92, 'the crack stays inside', { anchor: 'middle', color: '#ffc994' }));
      }
    }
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
