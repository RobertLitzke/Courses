// Branch G (gems further).
//
// cutFigure (501): why a cut stone sends light back to the eye. A flat-topped
// stone seen side on, with a pointed back (the pavilion) whose facets slope
// at the angle the reader sets. Five rays enter the top straight down and are
// traced with Snell's law: at each facet a ray escapes if it meets it at less
// than the critical angle, and is reflected entirely if more. Rays that leave
// through the top after two reflections come back to the eye; rays that leak
// through the back are lost. A simplified two-dimensional model with no crown
// facets, so its best angles differ a little from a real brilliant's.
//
// kimberliteStill (502): a section through a craton keel down to the depth
// where diamond is stable, with a carrot-shaped kimberlite pipe rising from
// it to a crater at the surface.
//
// caratStill (504): round brilliants of 0.5, 1, 2 and 3 carats drawn to
// scale from above; the width grows only as the cube root of the weight.

import { svg } from 'didactics/dom';
import { label, line, redraw, still } from 'didactics/draw';
import { COL, choices, figure, frame, guessFirst, slider } from './kit';

const W = 400;
const H = 250;
const rad = (d: number) => (d * Math.PI) / 180;

export const MATERIALS = [
  { name: 'Diamond', n: 2.42 },
  { name: 'Cubic zirconia', n: 2.15 },
  { name: 'Glass', n: 1.54 },
] as const;

/** The critical angle, in degrees, of a material with refractive index n. */
export const critical = (n: number): number => (Math.asin(1 / n) * 180) / Math.PI;

type Pt = [number, number];
export type Fate = 'back' | 'leak' | 'lost';

/**
 * Trace a ray entering the top of a flat-topped stone of half-width 1 straight
 * down at x0 (−1 to 1), with pavilion facets at p degrees. y is up; the top
 * is y = 0. Returns the path, how it ended and the direction it left in.
 */
export function trace(p: number, n: number, x0: number): { path: Pt[]; fate: Fate; out?: Pt } {
  const h = Math.tan(rad(p));
  const segs: [Pt, Pt, 'pav' | 'top'][] = [[[-1, 0], [0, -h], 'pav'], [[0, -h], [1, 0], 'pav'], [[1, 0], [-1, 0], 'top']];
  let pos: Pt = [x0, 0];
  let d: Pt = [0, -1];
  const path: Pt[] = [pos];
  let reflections = 0;
  for (let b = 0; b < 6; b++) {
    let best: { t: number; a: Pt; c: Pt; kind: 'pav' | 'top' } | undefined;
    for (const [a, c, kind] of segs) {
      const ex = c[0] - a[0];
      const ey = c[1] - a[1];
      const den = d[0] * -ey - d[1] * -ex;
      if (Math.abs(den) < 1e-12) continue;
      const rx = a[0] - pos[0];
      const ry = a[1] - pos[1];
      const t = (rx * -ey - ry * -ex) / den;
      const s = (d[0] * ry - d[1] * rx) / den;
      if (t > 1e-9 && s >= -1e-9 && s <= 1 + 1e-9 && (!best || t < best.t)) best = { t, a, c, kind };
    }
    if (!best) break;
    pos = [pos[0] + best.t * d[0], pos[1] + best.t * d[1]];
    path.push(pos);
    const ex = best.c[0] - best.a[0];
    const ey = best.c[1] - best.a[1];
    const L = Math.hypot(ex, ey);
    let nx = -ey / L;
    let ny = ex / L;
    let cosi = -(d[0] * nx + d[1] * ny);
    if (cosi < 0) { nx = -nx; ny = -ny; cosi = -cosi; }
    const sini = Math.sqrt(Math.max(0, 1 - cosi * cosi));
    if (n * sini < 1) {
      // Escapes: refract into the air. The outward normal is −(nx, ny).
      const sinr = n * sini;
      const cosr = Math.sqrt(1 - sinr * sinr);
      const tx = d[0] + cosi * nx;
      const ty = d[1] + cosi * ny;
      const tl = Math.hypot(tx, ty) || 1;
      const out: Pt = [-nx * cosr + (tx / tl) * sinr, -ny * cosr + (ty / tl) * sinr];
      const fate: Fate = best.kind === 'top' ? (reflections <= 2 ? 'back' : 'lost') : 'leak';
      return { path, fate, out };
    }
    if (best.kind === 'top') return { path, fate: 'lost' };
    reflections++;
    d = [d[0] + 2 * cosi * nx, d[1] + 2 * cosi * ny];
  }
  return { path, fate: 'lost' };
}

export const RAYS = [-0.7, -0.35, 0.1, 0.45, 0.8];
/** How many of the five rays come back out of the top. */
export const returned = (p: number, n: number): number => RAYS.filter((x) => trace(p, n, x).fate === 'back').length;

export const cutFigure = figure(['back'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let at = 0;
  let p = 36;
  let guessed = false;
  const cx = 150;
  const top = 62;
  const R = 100;

  const paint = () => {
    const { name, n } = MATERIALS[at];
    const h = Math.tan(rad(p));
    const X = (x: number) => cx + x * R;
    const Y = (y: number) => top - y * R;
    const parts: SVGElement[] = [label(16, 18, `${name}, back facets at ${p}°`, { bold: true })];
    parts.push(svg('polygon', { points: `${X(-1)},${Y(0)} ${X(1)},${Y(0)} ${X(0)},${Y(-h)}`, fill: at === 0 ? '#eef3f7' : at === 1 ? '#f1eef7' : '#eef5ee', stroke: COL.ink, 'stroke-width': 1.2 }));
    parts.push(label(X(-1) - 4, Y(0) + 4, 'top', { size: 'small', soft: true, anchor: 'end' }));
    parts.push(label(X(0.5) + 12, Y(-h / 2) + 12, 'back facet', { size: 'small', soft: true }));
    let back = 0;
    for (const x of RAYS) {
      const { path, fate, out } = trace(p, n, x);
      if (fate === 'back') back++;
      const colour = fate === 'back' ? COL.light : fate === 'leak' ? COL.bad : COL.soft;
      parts.push(line(X(x), top - 34, X(x), top, COL.light, 2));
      for (let i = 1; i < path.length; i++) parts.push(line(X(path[i - 1][0]), Y(path[i - 1][1]), X(path[i][0]), Y(path[i][1]), colour, 1.8));
      if (out) {
        const end = path[path.length - 1];
        parts.push(line(X(end[0]), Y(end[1]), X(end[0]) + out[0] * 34, Y(end[1]) - out[1] * 34, colour, 1.8));
      }
    }
    parts.push(label(286, 70, `${back} of 5 rays`, { bold: true }), label(286, 84, 'come back out of the top', { size: 'small' }));
    parts.push(label(286, 110, `critical angle ${Math.round(critical(n))}°`, { size: 'small' }));
    parts.push(line(286, 132, 304, 132, COL.light, 2.4), label(310, 136, 'back to the eye', { size: 'small' }));
    parts.push(line(286, 148, 304, 148, COL.bad, 2.4), label(310, 152, 'leaks out the back', { size: 'small' }));
    parts.push(line(286, 164, 304, 164, COL.soft, 2.4), label(310, 168, 'trapped, then lost', { size: 'small' }));
    redraw(g, ...parts);
    const leaks = RAYS.filter((x) => trace(p, n, x).fate === 'leak').length;
    const lost = 5 - back - leaks;
    f.readout.textContent = back === 5
      ? `Every ray meets both back facets at more than ${Math.round(critical(n))}°, the critical angle of ${name.toLowerCase()}, so each is reflected entirely and comes back up through the top.`
      : leaks >= lost
        ? `${leaks} of the 5 rays meet a back facet at less than the critical angle, ${Math.round(critical(n))}°, and pass out through the back of the stone.`
        : `${lost} of the 5 rays are reflected from the back but then strike the top at too great a slant to get out, and bounce about inside until they leak away: the back is too shallow.`;
    if (guessed && at === 2 && back === 5) t.done();
  };

  const pick = choices(MATERIALS.map((m) => m.name), (i) => { at = i; paint(); });
  const angle = slider('Back facets slope at', { min: 30, max: 55, step: 0.5, value: p, show: (v) => `${v}°`, onInput: (v) => { p = v; paint(); }, color: 'light' });
  f.controls.append(pick.node, angle.node);
  pick.pick(0);
  guessFirst(t, f, {
    ask: 'Which stone sends light back out of its top over the widest range of cutting angles?',
    options: ['Diamond', 'Glass', 'Both the same'],
    answer: 0,
    why: [
      'Diamond bends light so strongly that its critical angle is only 24°, so almost any light inside that meets a facet at a slant is reflected.',
      'Glass has a critical angle of about 41°, so light escapes through its back unless the facets are cut within a few degrees of the best angle.',
      'The critical angle depends on how strongly the material bends light, and diamond bends it far more than glass.',
    ],
    sliders: [angle],
    hidden: [pick.node, angle.node],
    after: () => { guessed = true; angle.set(44); p = 44; paint(); },
  });
  return f.node;
});

export function kimberliteStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 270);
  s.append(label(16, 18, 'How diamonds reach the surface', { bold: true }));
  const y0 = 56;
  const km = (d: number) => y0 + d;
  s.append(svg('rect', { x: 16, y: y0, width: 368, height: 40, fill: '#c9b99a' }));
  s.append(svg('rect', { x: 16, y: km(40), width: 368, height: 160, fill: '#8f957f' }));
  s.append(line(16, km(150), 384, km(150), COL.ink, 1, { 'stroke-dasharray': '4 3' }));
  for (const [x, y] of [[160, 168], [178, 186], [230, 166], [262, 186], [300, 174]]) s.append(svg('polygon', { points: `${x},${km(y) - 4} ${x + 4},${km(y)} ${x},${km(y) + 4} ${x - 4},${km(y)}`, fill: '#ffffff', stroke: COL.ink, 'stroke-width': 0.6 }));
  // The pipe: a narrow crack from depth widening into a carrot near the top.
  s.append(svg('path', { d: `M196,${km(200)} L198,${km(60)} Q200,${km(16)} 226,${y0} L170,${y0} Q196,${km(16)} 194,${km(60)} Z`, fill: '#3b4a3a', stroke: COL.ink, 'stroke-width': 0.6 }));
  s.append(svg('path', { d: `M206,${km(140)} l0,-34 m-5,8 l5,-8 l5,8`, fill: 'none', stroke: COL.hot, 'stroke-width': 2 }));
  const tag = (x: number, y: number, a: string, b: string, anchor?: 'middle' | 'end') => s.append(
    label(x, y, a, { bold: true, size: 'small', anchor }), label(x, y + 12, b, { size: 'small', soft: true, anchor }));
  tag(234, y0 - 16, 'kimberlite pipe', 'a carrot-shaped plug');
  s.append(label(24, km(24), 'crust, 40 km', { size: 'small', bold: true }));
  tag(24, km(62), 'the old keel of a continent', 'cold, thick and stiff');
  tag(216, km(100), 'kimberlite magma rises', 'in hours to days');
  s.append(label(24, km(144), 'diamond stable below about 150 km', { size: 'small' }));
  tag(24, km(176), 'diamonds, formed deep', 'often billions of years ago');
  s.append(label(16, 266, 'Not to scale across: the pipe is drawn far wider than it is.', { size: 'small', soft: true }));
  return { node };
}

export function caratStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 190);
  s.append(label(16, 18, 'Round diamonds, from above, to scale', { bold: true }));
  // A 1 ct round brilliant is about 6.5 mm across; width grows as the cube root of weight.
  const mm = 9;
  const stones = [0.5, 1, 2, 3];
  let x = 40;
  stones.forEach((ct) => {
    const d = 6.5 * Math.cbrt(ct);
    const r = (d * mm) / 2;
    x += r;
    const cy = 92;
    s.append(svg('circle', { cx: x, cy, r, fill: '#eef3f7', stroke: COL.ink, 'stroke-width': 1 }));
    s.append(svg('polygon', { points: Array.from({ length: 8 }, (_, i) => { const a = rad(i * 45 + 22.5); return `${(x + r * 0.55 * Math.cos(a)).toFixed(1)},${(cy + r * 0.55 * Math.sin(a)).toFixed(1)}`; }).join(' '), fill: 'none', stroke: '#9fb0bf', 'stroke-width': 0.8 }));
    s.append(label(x, 150, `${ct} carat`, { bold: true, size: 'small', anchor: 'middle' }), label(x, 163, `${d.toFixed(1)} mm`, { size: 'small', soft: true, anchor: 'middle' }));
    x += r + 26;
  });
  s.append(label(16, 182, 'Three times the weight is only about 1.4 times as wide.', { size: 'small', soft: true }));
  return { node };
}
