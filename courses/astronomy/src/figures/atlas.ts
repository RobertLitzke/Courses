// Pieces of the star atlas that several everyday figures share, on top of
// look.ts: a sky's faint graticule and stars, a strip of spectrum, a measured
// bar, a galaxy, and one pick from a row of chips.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { toggles } from './kit';
import { wavelengthColour } from './light';
import { INKS, LINES } from './look';

/** The night's own faint graticule and a few stars, over a whole dusk sheet: the SVG twin of look's `night`. */
export function sky(w: number, h: number, seed = 3, n = 26): SVGElement {
  const [px, py] = [-w * 0.2, -h * 0.5];
  const d: string[] = [];
  for (let r = 120; r < 760; r += 62) d.push(`M${px + r},${py}A${r},${r} 0 0 1 ${px},${py + r}`);
  for (let a = 0.1; a < 1.6; a += 0.14) d.push(`M${px},${py}L${(px + 800 * Math.cos(a)).toFixed(0)},${(py + 800 * Math.sin(a)).toFixed(0)}`);
  const rng = makeRng(seed);
  return svg('g', { 'aria-hidden': 'true' },
    svg('path', { d: d.join(''), fill: 'none', stroke: LINES.night, 'stroke-width': 0.6, opacity: 0.13 }),
    ...Array.from({ length: n }, () => svg('circle', { cx: (rng() * w).toFixed(1), cy: (rng() * h).toFixed(1), r: (0.5 + rng() ** 5).toFixed(2), fill: INKS.cream, opacity: 0.4 })));
}

/** A strip of the spectrum from `a` to `b` nm, faint, over a dark plate. */
export function spectrum(x0: number, x1: number, y: number, h: number, a: number, b: number, opacity = 0.26): SVGElement[] {
  const n = 60;
  const step = (x1 - x0) / n;
  return [
    svg('rect', { x: x0, y, width: x1 - x0, height: h, fill: '#0a1030' }),
    ...Array.from({ length: n }, (_, i) => svg('rect', { x: (x0 + step * i).toFixed(2), y, width: (step + (i < n - 1 ? 0.5 : 0)).toFixed(2), height: h, fill: wavelengthColour(a + ((b - a) * (i + 0.5)) / n), opacity })),
  ];
}

/** An amount as a bar, on a faint track `w` long; `share` is how full. */
export function bar(x: number, y: number, w: number, h: number, share: number, color: string, dusk = false): SVGElement {
  const full = Math.max(0, Math.min(1, share)) * w;
  return svg('g', {},
    svg('rect', { x, y, width: w, height: h, fill: dusk ? '#000000' : '#ffffff', opacity: dusk ? 0.28 : 0.55 }),
    svg('rect', { x, y, width: full.toFixed(1), height: h, fill: color }),
    svg('rect', { x, y, width: w, height: h, fill: 'none', stroke: dusk ? INKS.pale : INKS.ink, 'stroke-width': 0.8, opacity: 0.7 }));
}

/** A small spiral galaxy `r` in half its width, tipped by `flat` and turned by `turn` degrees; `arm` is how thick its arms are, as a share of `r`. */
export function galaxy(x: number, y: number, r: number, color: string, flat = 0.5, turn = -20, arm = 0.13): SVGElement {
  const spiral = (from: number) => Array.from({ length: 29 }, (_, i) => {
    const [a, d] = [from + i * 0.13, r * (0.2 + (0.8 * i) / 28)];
    return `${i ? 'L' : 'M'}${(d * Math.cos(a)).toFixed(1)},${(d * Math.sin(a) * flat).toFixed(1)}`;
  }).join('');
  return svg('g', { transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${turn})` },
    svg('ellipse', { rx: r, ry: r * flat, fill: color, opacity: 0.22 }),
    svg('path', { d: spiral(0) + spiral(Math.PI), fill: 'none', stroke: color, 'stroke-width': Math.max(0.9, r * arm).toFixed(2), 'stroke-linecap': 'round', opacity: 0.9 }),
    svg('ellipse', { rx: r * 0.3, ry: r * 0.3 * Math.max(flat, 0.65), fill: color }));
}

/** Exactly one of a row of chips on; `onPick` gets which. */
export function oneOf(names: readonly string[], first: number, onPick: (i: number) => void) {
  let at = first;
  const row = toggles(names, names.map((_, i) => i === first), (on) => {
    const k = on.findIndex((v, i) => v && i !== at);
    at = k >= 0 ? k : at;
    names.forEach((_, i) => row.set(i, i === at));
    onPick(at);
  });
  return row;
}

/** An angle as a filled slice, `r` out from its corner, between two directions in degrees clockwise from the top. */
export function wedge(x: number, y: number, r: number, from: number, to: number, color: string, opacity = 0.4): SVGElement {
  const at = (d: number) => `${(x + r * Math.sin((d * Math.PI) / 180)).toFixed(1)},${(y - r * Math.cos((d * Math.PI) / 180)).toFixed(1)}`;
  const [a, b] = from < to ? [from, to] : [to, from];
  return svg('path', { d: `M${x.toFixed(1)},${y.toFixed(1)}L${at(a)}A${r},${r} 0 ${b - a > 180 ? 1 : 0} 1 ${at(b)}Z`, fill: color, 'fill-opacity': opacity, stroke: color, 'stroke-width': 1 });
}

/** A short arrow head at (x, y), pointing `turn` degrees clockwise from right. */
export const tip = (x: number, y: number, turn: number, color: string, size = 6): SVGElement =>
  svg('path', { d: `M0,0l${-size * 1.5},${-size * 0.62}v${size * 1.24}Z`, transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${turn.toFixed(1)})`, fill: color });
