// A bridge has no look of its own. A figure about the circuit takes
// Circuitry's (drafting vellum, a line that carries a voltage drawn as a
// ribbon); a figure about the sound takes Synthesizers' (a dark screen, waves
// as beams of light). The values are copied from those two courses' look.ts.
// Colors keep this course's meanings in both (kit.ts): amber the capacitor,
// cyan pin 3, green the filter, violet a control voltage.

import { svg } from 'didactics/dom';
import { look } from '../../../../models/diagram-art/src/look';
import { fade, mix } from '../../../../models/diagram-art/src/paint';
import type { Pt } from '../../../../models/diagram-art/src/lines';
import type { Ctx } from '../../../../models/diagram-art/src/stage';

export const INK = '#17302a';
export const PALE = '#b9b8d6';

export const LOOK = look({
  paper: ['#eef4e4', '#d6e3cf'], ink: INK, soft: '#47625a', // Circuitry
  dusk: ['#100f1a', '#241d3d'], cream: '#f1f3fa', pale: PALE, // Synthesizers
  grain: 0.42,
});

/** The course's colors as they glow on the dark screen. */
export const LIT = { cap: '#ffb443', out: '#5fdfee', filt: '#93d880', cv: '#b79dff' } as const;

const along = (pts: readonly Pt[]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** Circuitry's trace: a ribbon of `color` between two darker edges, on the vellum. */
export function ribbon(pts: readonly Pt[], color: string, width = 2.6): SVGElement {
  const line = (stroke: string, w: number) => svg('polyline', { points: along(pts), fill: 'none', stroke, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  return svg('g', {}, line(mix(color, '#0c2019', 0.62), width + 1.6), line(color, width));
}

/** Synthesizers' beam: a pale core in a soft halo, on the dark screen. `on` dims it. */
export function beamLine(pts: readonly Pt[], color: string, width = 2.2, on = 1): SVGElement {
  const line = (w: number, stroke: string, opacity: number) => svg('polyline', { points: along(pts), stroke, 'stroke-width': (width * w).toFixed(2), opacity: (opacity * on).toFixed(2) });
  return svg('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
    line(4.4, color, 0.1), line(2.4, color, 0.2), line(1, color, 0.95), line(0.36, '#ffffff', 0.6));
}

/** The same beam along the canvas's current path. */
export function beam(c: Ctx, color: string, width = 2.2, on = 1): void {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineCap = c.lineJoin = 'round';
  for (const [w, paint] of [[5, fade(color, 0.07 * on)], [2.6, fade(color, 0.17 * on)], [1, fade(color, 0.85 * on)], [0.4, mix(color, '#ffffff', 0.6, 0.6 * on)]] as const) {
    c.lineWidth = width * w;
    c.strokeStyle = paint;
    c.stroke();
  }
  c.restore();
}
