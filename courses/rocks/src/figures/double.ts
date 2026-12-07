// Lesson 3: double refraction, as a still. A clear calcite rhomb lying on a
// printed line: outside the rhomb the words are single; seen through it, every
// letter appears twice, one image offset from the other. Calcite splits light
// into two rays that travel at different speeds and so bend by different
// amounts; the offset grows with the thickness of the crystal (about a tenth
// of it for a rhomb lying on a face).

import { svg } from 'didactics/dom';
import { label, still } from 'didactics/draw';
import { COL, tint } from './kit';

const W = 400;
const H = 170;

export function doubleStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  const text = 'IN 1669 RASMUS BARTHOLIN SAW TWO OF EVERY LETTER';
  const words = (dx: number, dy: number, opacity: number, clip?: string) => {
    const t = label(20 + dx, 96 + dy, text, { size: 'note', fill: COL.ink });
    t.setAttribute('opacity', String(opacity));
    t.setAttribute('font-family', 'Georgia, serif');
    t.setAttribute('letter-spacing', '1');
    if (clip) t.setAttribute('clip-path', clip);
    return t;
  };
  const rhomb = 'M150,40 L300,40 L270,150 L120,150 Z';
  const clip = svg('clipPath', { id: 'rhomb-clip' }, svg('path', { d: rhomb }));
  s.append(
    svg('defs', {}, clip),
    words(0, 0, 1),
    // Inside the rhomb: paper seen through calcite, with the words twice.
    svg('path', { d: rhomb, fill: COL.paper }),
    words(0, 0, 0.9, 'url(#rhomb-clip)'),
    words(5, -9, 0.75, 'url(#rhomb-clip)'),
    svg('path', { d: rhomb, fill: tint(COL.calcite, 0.25), stroke: COL.ink, 'stroke-width': 1.4 }),
    svg('path', { d: 'M150,40 L162,30 L312,30 L300,40 M300,40 L312,30 L282,140 L270,150', fill: 'none', stroke: COL.soft, 'stroke-width': 1 }),
    label(W / 2, 168, 'a clear cleavage rhomb of calcite (Iceland spar) lying on a page', { size: 'small', anchor: 'middle', soft: true }),
    label(20, 22, 'Outside the crystal: one image. Through it: two.', { bold: true }),
  );
  return { node };
}
