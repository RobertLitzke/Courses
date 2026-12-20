// Lesson 1: the field, whole and from above. The turf in five-yard stripes
// between the goal lines, end zones at both ends, a yard line every five
// yards with its number every ten, the hash marks down the middle, and the
// goalposts on the end lines (as in the NFL since 1974). An offense is
// marked at its own 25 with the line of scrimmage in blue and the line to
// gain ten yards on in yellow, as a broadcast draws them. A still.

import { svg } from 'didactics/dom';
import { label, line, still } from 'didactics/draw';
import { COL } from './kit';

/** Drawing units per yard. */
const S = 4.4;
const PAD = 18;
const W = 120 * S + PAD * 2;
const H = 53.33 * S + PAD * 2 + 26 + 16;
const x = (yd: number) => PAD + (yd + 10) * S; // yd from the left goal line; end zones are -10 to 0 and 100 to 110
const y = (yd: number) => PAD + 26 + yd * S; // yd across from the top sideline
/** NFL hash marks: 70 ft 9 in in from each sideline. */
const HASH = 70.75 / 3;

export function fieldStill(): { node: HTMLElement } {
  const s = still(W, H);
  const parts: SVGElement[] = [];
  parts.push(svg('rect', { x: x(-10), y: y(0), width: 120 * S, height: 53.33 * S, fill: COL.turf }));
  for (let yd = 0; yd < 100; yd += 10) parts.push(svg('rect', { x: x(yd + 5), y: y(0), width: 5 * S, height: 53.33 * S, fill: COL.turf2 }));
  for (const [a, name] of [[-10, 'END ZONE'], [100, 'END ZONE']] as const) {
    parts.push(svg('rect', { x: x(a), y: y(0), width: 10 * S, height: 53.33 * S, fill: COL.offense, 'fill-opacity': 0.55 }));
    const cx = x(a + 5), cy = y(26.67);
    const t = label(cx, cy + 4, name, { anchor: 'middle', bold: true, fill: '#ffffff', attrs: { transform: `rotate(${a < 0 ? -90 : 90} ${cx} ${cy})`, 'letter-spacing': '0.1em' } });
    parts.push(t);
  }
  for (let yd = 0; yd <= 100; yd += 5) parts.push(line(x(yd), y(0), x(yd), y(53.33), COL.chalk, yd % 50 === 0 ? 2 : 1.2, { 'stroke-opacity': 0.85 }));
  for (let yd = 1; yd < 100; yd++) {
    if (yd % 5 === 0) continue;
    for (const h of [HASH, 53.33 - HASH, 0.6, 52.73]) parts.push(line(x(yd), y(h) - 2, x(yd), y(h) + 2, COL.chalk, 0.8, { 'stroke-opacity': 0.8 }));
  }
  for (let yd = 10; yd < 100; yd += 10) {
    const n = String(yd <= 50 ? yd : 100 - yd);
    parts.push(label(x(yd), y(9) + 4, n, { anchor: 'middle', bold: true, fill: '#ffffff', size: 'small' }), label(x(yd), y(44.33) + 4, n, { anchor: 'middle', bold: true, fill: '#ffffff', size: 'small' }));
  }
  // Goalposts on the end lines, seen from above: a short crossbar across the middle.
  for (const e of [-10, 110]) parts.push(line(x(e), y(26.67 - 3.08), x(e), y(26.67 + 3.08), COL.ball, 3));
  parts.push(svg('rect', { x: x(-10), y: y(0), width: 120 * S, height: 53.33 * S, fill: 'none', stroke: COL.chalk, 'stroke-width': 2 }));
  // An offense at its own 25, going right, with ten to gain.
  parts.push(
    line(x(25), y(0), x(25), y(53.33), COL.los, 2.5),
    line(x(35), y(0), x(35), y(53.33), COL.first, 2.5),
    svg('ellipse', { cx: x(25) - 3, cy: y(26.67), rx: 4, ry: 2.6, fill: '#8a4b22', stroke: '#fff', 'stroke-width': 0.8 }),
    label(x(25), PAD + 14, 'line of scrimmage', { anchor: 'end', size: 'small', fill: COL.ink, bold: true }),
    label(x(35), PAD + 14, 'line to gain', { size: 'small', fill: COL.ink, bold: true }),
    line(x(25) - 2, PAD + 18, x(25), y(0), COL.ink, 1),
    line(x(35) + 2, PAD + 18, x(35), y(0), COL.ink, 1),
    label(x(50), y(53.33) + 16, '100 yards between the goal lines, 120 from end line to end line', { anchor: 'middle', size: 'small', soft: true }),
  );
  s.svg.append(...parts);
  return { node: s.node };
}
