// What the radar figures share: the color key on the ground under a drawing,
// and the dish. The colors are RADAR in kit.ts, as every radar app has them.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { RADAR } from './kit';
import { INK, LOOK, TONES } from './look';

/** The land under a radar picture. */
export const RADAR_LAND = '#ebe6f0';

const TO = 5 + 5 * RADAR.length;

/**
 * The key, `w` wide at x, y, for a dark ground: 5 dBZ up in steps of 5. With
 * `from` below 5 it begins with a stretch for echoes too faint to show. `mark`
 * puts a pointer at that many dBZ, in place of the words over the strip. It
 * needs 17 units above y and 26 below.
 */
export function radarScale(x: number, y: number, w: number, o: { from?: number; mark?: number } = {}): SVGElement {
  const from = o.from ?? 5;
  const at = (d: number) => x + ((Math.max(from, Math.min(TO, d)) - from) / (TO - from)) * w;
  return svg('g', {},
    ...(from < 5 ? [svg('rect', { x, y, width: at(5) - x, height: 10, fill: 'none', stroke: INK.pale, 'stroke-width': 1 }), LOOK.pale((x + at(5)) / 2, y + 25, 'too faint to show', { anchor: 'middle' })] : []),
    ...RADAR.map((c, k) => svg('rect', { x: at(5 + 5 * k), y, width: at(10) - at(5) + 0.4, height: 10, fill: c })),
    ...(from < 5 ? [20, 40, 60] : [10, 20, 30, 40, 50, 60, 70]).flatMap((d) => [line(at(d), y + 10, at(d), y + 13, INK.pale, 1), LOOK.pale(at(d), y + 25, `${d}`, { anchor: 'middle' })]),
    LOOK.pale(x + w, y - 5, 'dBZ', { anchor: 'end' }),
    ...(o.mark === undefined
      ? ([[12, 'drizzle'], [30, 'rain'], [47, 'downpour'], [64, 'hail']] as const).map(([d, t]) => LOOK.cream(at(d), y - 5, t, { anchor: 'middle' }))
      : [svg('path', { d: `M${at(o.mark).toFixed(1)},${y + 1}l-6,-10h12Z`, fill: INK.cream, stroke: INK.ink, 'stroke-width': 1 })]));
}

/** A radar dish on its tower, standing on y, tilted up `toward` degrees above the horizon. */
export const dishAt = (x: number, y: number, toward = 30): SVGElement => svg('g', {},
  svg('path', { d: `M${x - 7},${y}L${x - 2},${y - 17}H${x + 2}L${x + 7},${y}Z`, fill: '#7a6a9c' }),
  svg('g', { transform: `translate(${x} ${y - 19}) rotate(${-toward})` },
    svg('path', { d: 'M-1,-14Q11,0 -1,14Q-10,0 -1,-14Z', fill: TONES.lit, stroke: INK.ink, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }),
    line(0, 0, 13, 0, INK.ink, 1.6), svg('circle', { cx: 13, cy: 0, r: 2.4, fill: INK.ink })));
