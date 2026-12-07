// Lesson 10: a crystal growing in a cavity, seen in section. It starts as a
// small eight-sided seed with two kinds of face: four "cube" faces (the
// square's sides) and four "octahedron" faces (cut across the corners). Each
// face moves outward at its own speed; the slider sets how fast the corner
// faces grow compared with the cube faces. The fast faces grow themselves out
// of existence and the slow ones are left, so the same mineral ends up a cube,
// an octahedron, or both, while the angles between faces never change.
// Growth zones every two steps are drawn as faint outlines inside.
//
// The section is through a cubic crystal along a cube face, where the
// octahedron's faces show as lines at 45°. The geometry is exact for that
// section: corner faces survive while their distance is under √2 times the
// cube faces', cube faces while theirs is under √2 times the corners'.

import { svg } from 'didactics/dom';
import { label, redraw } from 'didactics/draw';
import { COL, figure, frame, guessFirst, slider } from './kit';

export type Habit = 'cube' | 'octahedron' | 'both';

const STEPS = 10;
const R2 = Math.SQRT2;

/** Distances of the cube faces and corner faces from the centre after `t` steps, at speed ratio `r` (corner over cube). */
export const sizes = (r: number, t: number) => ({ cube: 1 + t, octa: 1 + r * t });

/** Which faces are left on the grown crystal. */
export function habit(r: number, t = STEPS): Habit {
  const { cube, octa } = sizes(r, t);
  if (octa >= R2 * cube - 1e-9) return 'cube';
  if (cube >= R2 * octa - 1e-9) return 'octahedron';
  return 'both';
}

/** The section's outline: the square |x|,|y| ≤ cube clipped by |x|+|y| ≤ octa·√2. */
export function outline(cube: number, octa: number): [number, number][] {
  let poly: [number, number][] = [[-cube, -cube], [cube, -cube], [cube, cube], [-cube, cube]];
  const d = octa * R2;
  for (const [nx, ny] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const inside = (p: [number, number]) => nx * p[0] + ny * p[1] <= d + 1e-9;
    const out: [number, number][] = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const ia = inside(a);
      const ib = inside(b);
      if (ia) out.push(a);
      if (ia !== ib) {
        const fa = nx * a[0] + ny * a[1] - d;
        const fb = nx * b[0] + ny * b[1] - d;
        const k = fa / (fa - fb);
        out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
      }
    }
    poly = out;
  }
  return poly;
}

const W = 400;
const H = 240;

export const growerFigure = figure(['both'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let r = 1;
  const seen = new Set<Habit>();

  const paint = () => {
    const cx = 150;
    const cy = 128;
    const final = sizes(r, STEPS);
    // Scale so the grown crystal's widest point (a corner or a face) fits.
    const scale = 96 / Math.min(final.cube, final.octa * R2);
    const pts = (poly: [number, number][]) => poly.map(([x, y]) => `${(cx + x * scale).toFixed(1)},${(cy + y * scale).toFixed(1)}`).join(' ');
    const parts: SVGElement[] = [];
    // Growth zones.
    for (let k = 0; k < STEPS; k += 2) {
      const s = sizes(r, k);
      parts.push(svg('polygon', { points: pts(outline(s.cube, s.octa)), fill: 'none', stroke: COL.soft, 'stroke-width': 0.8, 'stroke-dasharray': '2 3' }));
    }
    const poly = outline(final.cube, final.octa);
    parts.push(svg('polygon', { points: pts(poly), fill: COL.quartz, 'fill-opacity': 0.55, stroke: 'none' }));
    // Each edge of the grown crystal, coloured by which kind of face it is.
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const diag = Math.abs(Math.abs(b[0] - a[0]) - Math.abs(b[1] - a[1])) < 1e-6 && Math.abs(b[0] - a[0]) > 1e-6;
      parts.push(svg('line', {
        x1: cx + a[0] * scale, y1: cy + a[1] * scale, x2: cx + b[0] * scale, y2: cy + b[1] * scale,
        stroke: diag ? COL.octaFace : COL.cubeFace, 'stroke-width': 3.5, 'stroke-linecap': 'round',
      }));
    }
    const h = habit(r);
    parts.push(
      label(16, 18, 'A crystal growing, in section', { bold: true }),
      label(290, 70, 'cube faces', { size: 'small', bold: true, fill: COL.cubeFace }),
      label(290, 86, 'octahedron faces', { size: 'small', bold: true, fill: COL.octaFace }),
      label(290, 112, 'dashed: earlier', { size: 'small', soft: true }),
      label(290, 126, 'outlines', { size: 'small', soft: true }),
      label(290, 170, h === 'cube' ? 'A cube' : h === 'octahedron' ? 'An octahedron' : 'Both kinds of face', { bold: true }),
    );
    redraw(g, ...parts);
    f.readout.textContent = h === 'cube'
      ? 'The corner faces grew fast and grew themselves out: only the slow cube faces are left.'
      : h === 'octahedron'
        ? 'The cube faces grew fast and vanished: only the slow corner faces are left, an octahedron.'
        : r > 1
          ? 'The corner faces grow faster and are shrinking as they go; a little faster still and they vanish.'
          : r < 1
            ? 'The cube faces grow faster and are shrinking as they go; a little faster still and they vanish.'
            : 'Both kinds grow at the same speed, so both stay, each the same length as before.';
    seen.add(h);
    if (seen.has('cube') && seen.has('octahedron')) t.done();
  };

  const s = slider('Corner faces grow, compared with cube faces', {
    min: 0.4, max: 2, step: 0.05, value: r,
    show: (v) => `${v.toFixed(2)} times as fast`,
    onInput: (v) => { r = v; paint(); },
    color: 'you',
  });
  f.controls.append(s.node);
  paint();
  seen.clear();
  guessFirst(t, f, {
    ask: 'Suppose the corner faces grow twice as fast as the square faces. Which faces will the grown crystal have?',
    options: ['Only the corner faces', 'Only the square faces', 'Both, as now'],
    answer: 1,
    why: [
      'Speed carries a face outward, and a face that moves out fastest runs into its neighbours and shrinks to a point.',
      'The fast corner faces grow themselves out, leaving the slow square faces: a cube.',
      'Both stay only while their speeds are close; twice as fast is enough for the corner faces to vanish.',
    ],
    sliders: [],
    hidden: [s.node],
    after: () => { s.set(2); r = 2; paint(); },
  });
  return f.node;
});
