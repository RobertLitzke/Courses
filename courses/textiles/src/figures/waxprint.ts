// Branch F3: how a wax print is made, as a still in four panels. A resist
// (wax by hand in Java, resin by roller in the Dutch factories) covers the
// parts of the cloth that should stay pale. The cloth is dyed in indigo; the
// resist cracks as the cloth is handled, and dye seeps into the cracks as fine
// veins, the "crackle"; the resist is washed out; then further colors are
// added in blocks, slightly out of register with the first.

import { svg } from 'didactics/dom';
import { rnd } from './cloth-art';
import { COL } from './kit';
import { linen, LOOK } from './look';
import { weaveOver } from './pieces';
// The reader should be able to work out why the pale parts stay pale, and
// where the fine blue veins in them come from.

const [W, H] = [400, 388];
const [PW, PH] = [176, 122];
const [WAX, CLOTH] = ['#ecc75a', '#f3eddc'];
type P = [number, number];

/** The motif as one path: a disc in eight petals, with part of another in each corner. */
const disc = (x: number, y: number, r: number) => `M${x - r},${y} a${r},${r} 0 1 0 ${2 * r},0 a${r},${r} 0 1 0 ${-2 * r},0 Z`;
const petal = (cx: number, cy: number, k: number, r = 33): string => {
  const a = (k * Math.PI) / 4;
  const p = (u: number, v: number) => `${(cx + Math.cos(a) * u - Math.sin(a) * v).toFixed(1)},${(cy + Math.sin(a) * u + Math.cos(a) * v).toFixed(1)}`;
  return `M${p(r - 14, 0)} Q${p(r + 2, 13)} ${p(r + 20, 0)} Q${p(r + 2, -13)} ${p(r - 14, 0)} Z`;
};
const motif = (x: number, y: number): string => {
  const [cx, cy] = [x + PW / 2, y + PH / 2];
  const corners = ([[0, 0], [PW, 0], [0, PH], [PW, PH]] as P[]).map(([u, v]) => disc(x + u, y + v, 24));
  return [disc(cx, cy, 15), ...Array.from({ length: 8 }, (_, k) => petal(cx, cy, k)), ...corners].join(' ');
};

/** Cracks that wander right across the cloth: they show only where the resist is. */
const cracks = (x: number, y: number): string => Array.from({ length: 34 }, (_, i) => {
  const down = i % 2 === 0;
  let [px, py] = down ? [x + rnd(i) * PW, y] : [x, y + rnd(i) * PH];
  let d = `M${px.toFixed(1)},${py.toFixed(1)}`;
  for (let s = 0; s < 20; s++) {
    const side = (rnd(i * 40 + s) - 0.5) * 13;
    [px, py] = down ? [px + side, py + 8] : [px + 10, py + side];
    d += `L${px.toFixed(1)},${py.toFixed(1)}`;
  }
  return d;
}).join('');

let ids = 0;

export function waxprintStill(): { node: HTMLElement } {
  const { node, svg: s } = LOOK.still(W, H);
  const weave = weaveOver(2.2);
  s.append(linen(W, H), weave.defs);
  const steps: [string, string, string][] = [
    ['1. Resist applied', 'wax by hand, or resin', 'by roller'],
    ['2. Dyed in indigo', 'the resist cracks and', 'lets fine lines of dye in'],
    ['3. Resist washed out', 'fine blue veins stay:', 'the crackle'],
    ['4. Color blocks added', 'slightly out of register', 'with the outlines'],
  ];
  steps.forEach(([title, ...notes], i) => {
    const [x, y] = [16 + (i % 2) * 192, 34 + Math.floor(i / 2) * 188];
    const [all, resist] = [`wax-${++ids}`, `wax-${++ids}`];
    const shape = motif(x, y);
    const [cx, cy] = [x + PW / 2, y + PH / 2];
    s.append(svg('clipPath', { id: all }, svg('rect', { x, y, width: PW, height: PH })), svg('clipPath', { id: resist }, svg('path', { d: shape })));
    const g = svg('g', { 'clip-path': `url(#${all})` });
    g.append(svg('rect', { x, y, width: PW, height: PH, fill: i === 0 ? CLOTH : COL.indigo }), svg('path', { d: shape, fill: i < 2 ? WAX : CLOTH }));
    if (i === 3) {
      // Printed a little to the right of and below the outlines it should fill.
      const off = svg('g', { transform: 'translate(5 4)', opacity: 0.88 });
      off.append(svg('path', { d: disc(cx, cy, 15), fill: COL.gold }), svg('path', { d: [0, 2, 4, 6].map((k) => petal(cx, cy, k)).join(' '), fill: COL.madder }));
      g.append(off);
    }
    g.append(svg('rect', { x, y, width: PW, height: PH, fill: weave.url }));
    // Wax lies thick and shiny on the cloth.
    if (i < 2) g.append(svg('path', { d: shape, fill: 'none', stroke: '#a97a1c', 'stroke-width': 1.3 }), svg('path', { d: shape, fill: 'none', stroke: '#fff4c4', 'stroke-width': 1.5, transform: 'translate(-1.4 -1.4) ', opacity: 0.85, 'clip-path': `url(#${resist})` }));
    if (i) g.append(svg('g', { 'clip-path': `url(#${resist})` }, svg('path', { d: cracks(x, y), fill: 'none', stroke: COL.indigo, 'stroke-width': i === 1 ? 1.5 : 1.1, opacity: 0.85, 'stroke-linejoin': 'round' })));
    s.append(g, LOOK.ink(x, y - 10, title, { as: 'title' }), ...notes.map((n, k) => LOOK.soft(x, y + PH + 17 + k * 14, n)));
  });
  return { node };
}
