// Lesson 25, Did time have a beginning?: the paths of galaxies on a map of
// place against time, a marquee.
//
// What it is for: working out what running the expansion back means: every
// distance shrinks together, the light cones crowd in with them, and in
// Einstein's theory it all reaches nothing at one moment.
//
// A playground: one slider runs the film back. Time runs up the page and place
// across it, as on the light cones of lesson 13; the cones stand for which way
// light can go and are not to scale.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import type { Pt } from '../../../../models/diagram-art/src/lines';
import { glowStroke, smooth } from '../../../../models/diagram-art/src/lines';
import { fade, glow } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { galaxy } from './atlas';
import { figure, frame, sig, slider } from './kit';
import { GOLD, INKS, LOOK, night } from './look';

/** The universe's size, today's being 1, at `gyr` billion years after the start (matter and dark energy, 31% and 69%). */
export function sizeAt(gyr: number): number {
  const k = (1.5 * Math.sqrt(0.69)) / (9.461e18 / 20.8 / 3.156e7 / 1e9);
  return gyr <= 0 ? 0 : (Math.sinh(k * gyr) / Math.sinh(k * 13.8)) ** (2 / 3);
}

const [W, H, TODAY] = [400, 344, 13.8];
/** Time runs up the page, from the start to today. */
const ty = (gyr: number) => 312 - (gyr / TODAY) * 210;
const PLACES = [-3, -2, -1, 0, 1, 2, 3];
const px = (k: number, gyr: number) => 168 + k * 47 * sizeAt(gyr);
/** A galaxy's path from the start to `gyr`, closer steps where it bends most. */
const path = (k: number, from: number, to: number): Pt[] => Array.from({ length: 61 }, (_, i) => { const gyr = from + (to - from) * (i / 60) ** 2; return [px(k, gyr), ty(gyr)]; });

export const convergeFigure = figure(['start'], (_ctx, t) => {
  let gyr = TODAY;
  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);

  function draw(c: Ctx): void {
    art.still(c, 'night', (s) => night(s, W, H, 25));
    const heat = 1 - gyr / TODAY;
    // The young universe, hot and close: a glow at the foot that grows as you near it.
    glow(c, px(0, 0), ty(0), 90 + 130 * heat, '#ff9a55', 0.3 + 0.5 * heat ** 2, 0.55);
    glow(c, px(0, 0), ty(0), 34 + 60 * heat ** 3, '#fff0c8', 0.55 + 0.45 * heat ** 3, 0.7);
    for (const k of PLACES) {
      const color = k === 0 ? GOLD : '#b9c8ff';
      // The film still to run back is bright; what has been undone stays as a faint dashed trace.
      if (gyr < TODAY - 0.05) { c.setLineDash([3, 5]); c.strokeStyle = fade(color, 0.4); c.lineWidth = 1.2; c.stroke(new Path2D(smooth(path(k, gyr, TODAY)))); c.setLineDash([]); }
      if (gyr > 0.02) {
        c.beginPath();
        path(k, 0, gyr).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        glowStroke(c, color, k === 0 ? 2.4 : 1.7, 1);
      }
    }
    // Each galaxy's light cone now: where its light could go next.
    const y = ty(gyr);
    for (const k of PLACES) {
      const [x, r] = [px(k, gyr), 23];
      const fill = c.createLinearGradient(0, y, 0, y - r);
      fill.addColorStop(0, fade(GOLD, 0.5)); fill.addColorStop(1, fade(GOLD, 0.08));
      c.fillStyle = fill; c.beginPath(); c.moveTo(x, y); c.lineTo(x - r, y - r); c.lineTo(x + r, y - r); c.closePath(); c.fill();
      c.strokeStyle = fade(GOLD, 0.75); c.lineWidth = 1; c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x, y); c.lineTo(x + r, y - r); c.stroke();
      c.beginPath(); c.ellipse(x, y - r, r, 4.5, 0, 0, 7); c.stroke();
    }
    if (gyr < 0.05) glow(c, px(0, 0), ty(0), 60, '#ffffff', 1);
  }

  const words = () => {
    const y = ty(gyr);
    const start = gyr < 0.05;
    redraw(g,
      LOOK.cream(14, 24, 'Galaxies’ paths through time', { as: 'title' }), LOOK.pale(14, 41, 'up the page is later; across is place'),
      // Time, up the right-hand side.
      svg('path', { d: `M372,${ty(0)}V${ty(TODAY)}${[0, 5, 10, TODAY].map((v) => `M372,${ty(v)}h6`).join('')}`, stroke: INKS.pale, 'stroke-width': 1.2, fill: 'none' }),
      ...[[TODAY, 'today'], [10, '10 billion'], [5, '5 billion'], [0, 'the start']].map(([v, s]) => LOOK.pale(368, ty(v as number) + 4, s as string, { anchor: 'end', edge: LOOK.dusk[0] })),
      svg('path', { d: `M372,${y}l12,-6v12Z`, fill: GOLD }),
      ...(start ? [] : PLACES.map((k) => galaxy(px(k, gyr), y, 8.5, k === 0 ? GOLD : '#dfe6ff', 0.55, 20 * k))),
      ...(start ? [LOOK.cream(px(0, 0), ty(0) - 62, 'every path meets:', { anchor: 'middle', edge: LOOK.dusk[0] }), LOOK.cream(px(0, 0), ty(0) - 46, 'a singularity', { anchor: 'middle', edge: LOOK.dusk[0] })] : [LOOK.cream(px(0, gyr), y + 24, 'us', { anchor: 'middle', color: GOLD, edge: LOOK.dusk[0] })]),
      ...(gyr > 12 ? [LOOK.cream(14, 59, 'light cones: where light can go next', { color: GOLD })] : []),
    );
  };
  const tell = () => {
    const start = gyr < 0.05;
    f.readout.textContent = start
      ? 'At time zero, in Einstein’s theory, every distance is zero and every path begins at once. The theory can’t say what happened there, or whether “before” means anything.'
      : gyr > 13.7
        ? 'Today, 13.8 billion years after the start. What happens to the distances between galaxies as you run the film back?'
        : `${sig(gyr, 2)} billion years after the start, the galaxies are ${sig(1 / Math.max(sizeAt(gyr), 1e-9), 2)} times closer together than now. Keep going back.`;
    if (start && t.goal === 'start') t.done();
  };
  const show = () => { art.paint(); words(); tell(); };
  const s = slider('Run the film back to', 0, TODAY, 0.01, gyr, (v) => (v < 0.05 ? 'the start' : `${sig(v, 3)} billion years`), (v) => { gyr = v; show(); }, 'light');
  f.controls.append(s.node);
  words();
  tell();
  return f.node;
});
