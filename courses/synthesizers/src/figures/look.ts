// The look of Synthesizers: phosphor and front panel.
//
// - Dark ground (dusk): an instrument's screen in a dim room, near black going
//   violet. For anything seen as light: waves, spectra, sound on the move.
// - Light ground (paper): a cool gray faceplate. For charts, block diagrams
//   and stills. Parts are grouped by printed brackets (`group`), and a wave on
//   it runs in its own small dark `scope`, so waves are always light on dark.
// - The material is the beam: a thin pale core in a soft halo of its color. It
//   belongs to signals only; axes, frames and leaders stay thin and flat.
// - Lines: beams 2 to 2.5, printed ink 1.4, grid 0.7. Bars are flat with square feet.
// - Colors mean what COL says, and LIT is the same meaning as it glows on the
//   dark: teal the wave as heard, orange harmonics, violet the filter, red
//   clipping, pink a second tone, green time. Something taken away is the same
//   color, faint.
// - A marquee: one signal followed through one scene, the cause painted above
//   and its spectrum below on the same dark ground, moving only while played.
// - Avoid: neon on everything, fake screws and knobs that do not turn, glow
//   behind words, a red against a green, scopes with nothing to read in them.

import { svg } from 'didactics/dom';
import { look } from '../../../../models/diagram-art/src/look';
import { fade, mix } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';

/** The two grounds' words, as colors to draw with (LOOK's own ink, soft, cream and pale write words). */
export const TONE = { ink: '#1a2033', soft: '#4f576b', cream: '#f1f3fa', pale: '#b9b8d6' } as const;

export const LOOK = look({
  ...TONE,
  paper: ['#e8eaed', '#d4d8de'],
  dusk: ['#100f1a', '#241d3d'],
  grain: 0.38,
});

/** COL's meanings as they glow on the dark ground. */
export const LIT = {
  wave: '#5fdfee', harmonic: '#ff9440', filter: '#b79dff', grit: '#ff7461', second: '#ff86b4', time: '#93d880',
} as const;

/** Stroke the canvas's current path as a beam: halo, color, pale core. `on` (0 to 1) is how brightly it burns. */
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

/** The same beam as SVG, for a `scope` or an everyday drawing on the dark ground. */
export function beamLine(d: string, color: string, width = 2.2, on = 1): SVGElement {
  const line = (w: number, stroke: string, opacity: number) => svg('path', { d, stroke, 'stroke-width': (width * w).toFixed(2), opacity: opacity * on });
  return svg('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
    line(4.4, color, 0.1), line(2.4, color, 0.2), line(1, color, 0.95), line(0.36, '#ffffff', 0.6));
}

const { ink: print } = LOOK;
let made = 0;
/** A small dark screen set in the faceplate, with a faint grid. `traces` are cut off at its edge. */
export function scope(x: number, y: number, w: number, h: number, traces: readonly SVGElement[]): SVGElement {
  const id = `scope-${++made}`;
  const grid = [1, 2, 3].map((i) => `M${x + (w * i) / 4},${y} v${h}`).join(' ') + ` M${x},${y + h / 2} h${w}`;
  return svg('g', {},
    svg('clipPath', { id }, svg('rect', { x, y, width: w, height: h, rx: 7 })),
    svg('rect', { x: x - 2.5, y: y - 2.5, width: w + 5, height: h + 5, rx: 9.5, fill: '#b9bec8' }),
    svg('rect', { x, y, width: w, height: h, rx: 7, fill: '#15132a' }),
    svg('g', { 'clip-path': `url(#${id})` }, svg('path', { d: grid, stroke: TONE.pale, 'stroke-width': 0.7, opacity: 0.2 }), ...traces));
}

/** A printed bracket over a group of parts, its name set into the line, as on a synth's front panel. */
export function group(x: number, y: number, w: number, name: string, color: string = TONE.ink): SVGElement {
  const gap = name.length * 6.9 + 9;
  return svg('g', {},
    svg('path', { d: `M${x},${y + 7} v-7 h8 M${x + 8 + gap},${y} H${x + w} v7`, fill: 'none', stroke: TONE.soft, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }),
    print(x + 15, y + 4.5, name, { color }));
}
