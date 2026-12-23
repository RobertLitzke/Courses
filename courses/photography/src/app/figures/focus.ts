// Lesson figures about focus: the one distance a lens is sharp at, the band
// either side of it that still looks sharp, and what the aperture does to that
// band. The cone figure shows why, with the picture it gives; depth.ts shows the
// same in a whole scene.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { stage, type Stage } from '../../../../../models/diagram-art/src/stage';
import { P950, apertureLabel, blurCircle, depthOfField, fromEquivalent, sharpEnough } from '../../core/camera';
import { AXIS, H, LENS, OPEN, PRINT, RULE, SENSOR, W, paintCone, type View } from './cone-art';
import { apertureSlider, distance, figure, slider } from './kit';
import { GLOW, LOOK } from './look';

/** What the lens is set to: 200 mm equivalent, focused on a bird 8 m away. */
const FOCUS = 8;
const FOCAL = fromEquivalent(P950, 200);
/** Print units to the whole frame's width: the print is the middle of it, 3.5 times enlarged. */
const FRAME = PRINT.w * 3.5;

/** The blur disc, in print units, of a point `d` metres away. */
const discAt = (n: number, d: number) => (blurCircle(FOCAL, n, FOCUS, d) / P950.sensor.w) * FRAME;

/**
 * Where the rays cross behind the lens, in the drawing, for a point `d` metres
 * away with the lens focused at FOCUS. Chosen so the cone cuts the sensor in a
 * disc exactly as wide as the print shows it. The real crossing moves by under
 * a millimetre; everything else about it (which side, how it grows) is true.
 */
export function crossing(d: number): number {
  const spread = discAt(2.8, 1e6) / (2 * OPEN);
  return (SENSOR - LENS) / (1 + ((d - FOCUS) / d) * spread);
}

/**
 * The reader should be able to work out why a thing off the focused distance
 * is soft (its rays cross before or behind the sensor and land as a disc) and
 * why a narrower aperture makes it sharp (a thinner cone, a smaller disc).
 * A marquee: one small light moved in depth, the camera cut open above, and
 * below it the picture, with the same disc in it at the same size. Only
 * defocus is drawn; diffraction has its own figure.
 */
export const coneFigure = figure(['sharp-again'], (ctx, t) => {
  const units = ctx.save.units;
  let at = 25;
  let n = 2.8;

  /** From the right edge: near is by the lens, far is out to the right, as the slider runs. */
  const x = (m: number) => 222 - 208 * (Math.log(Math.min(40, Math.max(1.5, m)) / 1.5) / Math.log(40 / 1.5));
  const view = (): View => {
    const { near, far } = depthOfField(P950, FOCAL, n, FOCUS);
    return {
      x: x(at), focusX: x(FOCUS), band: [x(far), x(near)], n,
      half: OPEN * (2.8 / n), disc: discAt(n, at) / 2, meet: crossing(at), far: discAt(n, 1e6) / 2, limit: ((sharpEnough(P950) / P950.sensor.w) * FRAME) / 2,
      sharp: blurCircle(FOCAL, n, FOCUS, at) <= sharpEnough(P950),
    };
  };
  const art: Stage = stage(W, H, (c) => paintCone(c, art, view()));
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale } = LOOK;

  const paint = () => {
    const v = view();
    const cm = Math.abs(at - FOCUS) / FOCUS < 0.03 ? 0 : at < FOCUS ? -1 : 1;
    const zone = x(depthOfField(P950, FOCAL, n, FOCUS).far) - 8;
    const lx = Math.min(LENS - 74, Math.max(26, v.x));
    const along = (u: number) => W - u;
    redraw(
      g,
      cream(along(lx), AXIS - 26, distance(at, units), { anchor: 'middle', color: GLOW.light }),
      cream(along(LENS + 4), 16, apertureLabel(n), { anchor: 'middle', color: GLOW.aperture }),
      cream(along(SENSOR + 4), 14, 'sensor', { anchor: 'middle', color: GLOW.sensor }),
      pale(along(LENS + 56), AXIS + 78, cm === 0 ? 'rays cross on the sensor' : cm > 0 ? 'rays cross too soon' : 'rays cross too late', { anchor: 'middle' }),
      pale(along(zone), RULE - 9, 'looks sharp', { color: GLOW.focus }),
      pale(along(14), RULE + 20, distance(40, units), { anchor: 'end' }),
      cream(along(v.focusX), RULE + 20, `focused at ${distance(FOCUS, units)}`, { anchor: 'middle', color: GLOW.focus }),
      pale(along(222), RULE + 20, distance(1.5, units)),
      cream(306, 310, v.sharp ? 'inside the ring: sharp' : 'wider than the ring: soft', { anchor: 'middle', edge: 'rgba(16,20,28,0.7)' }),
      pale(PRINT.x + 8, PRINT.y + 18, 'the picture, enlarged', { edge: 'rgba(16,20,28,0.6)' }),
    );
    art.paint();
    art.svg.setAttribute('aria-label', `A light ${distance(at, units)} away, through a lens focused at ${distance(FOCUS, units)}, lands on the sensor as ${v.sharp ? 'a point' : 'a disc'}; below, the picture that gives.`);
    const where = `The light is ${distance(at, units)} away`;
    f.readout.textContent = cm === 0
      ? `${where}, where the lens is focused. Its rays cross on the sensor, so it is a point at any aperture. Move it nearer or farther.`
      : v.sharp
        ? `${where}, off the focus, but ${apertureLabel(n)} makes its cone so thin that the disc passes for a point. It looks sharp.`
        : `${where}, ${at < FOCUS ? 'nearer' : 'farther'} than the focus. The sensor cuts its cone ${at < FOCUS ? 'before' : 'after'} the rays cross, so it lands as a disc. ${n < 8 ? 'Narrow the aperture.' : 'Move it closer to the focus.'}`;
    if (v.sharp && Math.abs(at - FOCUS) > 0.5 && t.goal === 'sharp-again') t.done();
  };

  f.controls.append(
    slider('Light at', { min: 1.5, max: 40, scale: 'log', value: at, show: (v) => distance(v, units), onInput: (v) => { at = v; paint(); }, color: 'light' }).node,
    apertureSlider(n, (v) => { n = v; paint(); }).node,
  );
  paint();
  return f.node;
});

// The same thing in a scene, aperture, focus and zoom together: depth.ts.
export { apertureFigure } from './depth';
