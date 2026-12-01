// Lesson 5, Why stars twinkle and planets don't: how a turbulent layer bends
// a flat wave of starlight into brighter and dimmer patches on the ground,
// and a live pattern of those patches drifting past an opening (an eye's
// pupil or a telescope), collecting the light of a star (one point) and of a
// planet (many points, each casting its own shifted copy of the pattern).

import { svg } from 'didactics/dom';
import { line, polyline, redraw, small, still } from 'didactics/draw';
import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { animate, COL, figure, frame, slider } from './kit';

/** How far the pattern shifts on the ground per arcsecond of direction, in cm: from a layer about 8 km up. */
export const CM_PER_ARCSEC = 8e5 * (Math.PI / 180 / 3600);

interface Wave { kx: number; ky: number; phase: number }

/** The pattern of starlight on the ground: a sum of ripples 5 to 12 cm long, fixed by a seed. */
function waves(seed: number, count = 12): Wave[] {
  const rng = makeRng(seed);
  return Array.from({ length: count }, () => {
    const len = 5 + rng() * 7;
    const a = rng() * Math.PI * 2;
    return { kx: (Math.cos(a) * 2 * Math.PI) / len, ky: (Math.sin(a) * 2 * Math.PI) / len, phase: rng() * Math.PI * 2 };
  });
}

const W = waves(7);
const SCALE = 0.6 / Math.sqrt(W.length / 2);

/** The brightness of starlight at (x, y) cm on the ground, relative to its average, with the pattern moved `drift` cm by the wind. */
export function pattern(x: number, y: number, drift: number): number {
  let s = 0;
  for (const w of W) s += Math.cos(w.kx * (x - drift) + w.ky * y + w.phase);
  return Math.max(0.05, 1 + SCALE * s);
}

/** Points spread evenly over a disc of radius 1. */
const DISC: P[] = [[0, 0], ...Array.from({ length: 6 }, (_, k): P => [0.5 * Math.cos((k * Math.PI) / 3), 0.5 * Math.sin((k * Math.PI) / 3)]), ...Array.from({ length: 12 }, (_, k): P => [0.95 * Math.cos((k * Math.PI) / 6 + 0.26), 0.95 * Math.sin((k * Math.PI) / 6 + 0.26)])];

/** The light an opening `aperture` cm wide collects from an object `size` arcseconds across, at drift `drift`. */
export function collected(size: number, aperture: number, drift: number): number {
  const spread = (size / 2) * CM_PER_ARCSEC;
  const pts = size > 0 ? DISC : DISC.slice(0, 1);
  const holes = aperture > 1 ? DISC : DISC.slice(0, 1);
  let s = 0;
  for (const [px, py] of pts) for (const [hx, hy] of holes) s += pattern(px * spread + (hx * aperture) / 2, py * spread + (hy * aperture) / 2, drift);
  return s / (pts.length * holes.length);
}

/** How much the collected light flickers: its standard deviation over its mean, sampled as the pattern drifts 20 metres past. */
export function flicker(size: number, aperture: number): number {
  const xs = Array.from({ length: 400 }, (_, j) => collected(size, aperture, j * 5));
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length) / mean;
}

const describe = (fl: number) => (fl > 0.3 ? 'flickers hard' : fl > 0.12 ? 'flickers a little' : 'holds steady');

export const twinkleFigure = figure(['steady'], (ctx, t) => {
  const f = frame(400, 290, 3);
  const g = svg('g');
  const cells = svg('g');
  f.svg.append(cells, g);
  let size = 0;
  let aperture = 0.7;
  let drift = 0;
  const trace: [number, number][] = [];
  // The patch of ground shown: 40 by 40 cm, in 1 cm cells.
  const CELL = 1;
  const N = 40;
  const PX = 4.5;
  const rects = Array.from({ length: N * N }, (_, k) => svg('rect', { x: 10 + (k % N) * PX, y: 20 + Math.floor(k / N) * PX, width: PX, height: PX }));
  cells.append(svg('rect', { x: 10, y: 20, width: N * PX, height: N * PX, fill: COL.night }), ...rects);
  const tx = 215;
  const tw = 175;
  const paint = () => {
    rects.forEach((r, k) => {
      const v = pattern(((k % N) - N / 2) * CELL, (Math.floor(k / N) - N / 2) * CELL, drift);
      r.setAttribute('fill', `rgba(255, 242, 192, ${Math.min(1, (v / 2.2) ** 1.5)})`);
    });
    const cx = 10 + (N * PX) / 2;
    const cy = 20 + (N * PX) / 2;
    const cm = PX / CELL;
    const y = (v: number) => 260 - Math.min(2.4, v) * 90;
    const pts = (i: 0 | 1): P[] => trace.map((v, j) => [tx + (j / 120) * tw, y(v[i])]);
    const fs = flicker(0, aperture);
    const fp = flicker(size, aperture);
    redraw(
      g,
      svg('rect', { x: 10, y: 20, width: N * PX, height: N * PX, fill: 'none', stroke: COL.soft }),
      svg('circle', { cx, cy, r: Math.max(1.5, (aperture / 2) * cm), fill: 'none', stroke: COL.you, 'stroke-width': 2 }),
      size > 0 ? svg('circle', { cx, cy, r: (size / 2) * CM_PER_ARCSEC * cm + (aperture / 2) * cm, fill: 'none', stroke: COL.planet, 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }) : null,
      small(10, 14, 'Starlight on the ground, 40 cm across'),
      small(10, 214, 'orange: the opening', { fill: COL.you }),
      size > 0 ? small(10, 228, 'dashed: where the planet\'s patterns spread', { fill: COL.planet }) : null,
      svg('rect', { x: tx, y: 20, width: tw, height: 240, fill: COL.night }),
      small(tx, 14, 'Light collected, over time'),
      line(tx, y(1), tx + tw, y(1), '#3a4363', 1),
      trace.length > 1 ? polyline(pts(0), COL.star, 1.5) : null,
      trace.length > 1 && size > 0 ? polyline(pts(1), COL.planet, 2) : null,
      small(tx + 4, 34, 'star', { fill: COL.star }),
      size > 0 ? small(tx + 4, 48, `${size}″ disc`, { fill: COL.planet }) : null,
    );
    f.readout.textContent = `Through an opening ${aperture < 1 ? `${(aperture * 10).toFixed(0)} mm` : `${aperture.toFixed(0)} cm`} wide, the star ${describe(fs)} (±${Math.round(fs * 100)}%)${size > 0 ? `, and a planet ${size} arcseconds across ${describe(fp)} (±${Math.round(fp * 100)}%)` : ''}. The pattern is shown 50 times slower than it moves.`;
    if (t.goal === 'steady' && size > 0 && aperture < 1 && fp < 0.12) t.done();
  };
  animate(f.node, ctx, (dt) => {
    drift += dt * 50;
    trace.push([collected(0, aperture, drift), collected(size, aperture, drift)]);
    if (trace.length > 121) trace.shift();
    paint();
  });
  f.controls.append(
    slider('Planet\'s width', { min: 0, max: 40, step: 1, value: size, show: (v) => (v === 0 ? 'none' : `${v}″`), onInput: (v) => { size = v; trace.length = 0; paint(); }, color: 'planet' }).node,
    slider('Opening', { min: 0.7, max: 30, scale: 'log', value: aperture, show: (v) => (v < 1 ? `${(v * 10).toFixed(0)} mm, an eye` : `${v.toFixed(0)} cm`), onInput: (v) => { aperture = v; trace.length = 0; paint(); }, color: 'you' }).node,
  );
  paint();
  return f.node;
});

/** A flat wave of starlight crossing a turbulent layer and landing as uneven patches. */
export function patchesStill() {
  const st = still(400, 270);
  const LAYER = 80;
  const GROUND = 220;
  const xs = Array.from({ length: 33 }, (_, k) => 8 + k * 12);
  const bend = (x: number) => 0.09 * Math.sin(x / 22) + 0.05 * Math.sin(x / 9 + 1.3);
  const lands = xs.map((x) => x + (GROUND - LAYER) * bend(x));
  const bright = Array.from({ length: 40 }, (_, k) => {
    const a = k * 10;
    return lands.filter((l) => l >= a && l < a + 10).length;
  });
  st.svg.append(
    svg('rect', { x: 0, y: LAYER - 14, width: 400, height: 28, fill: COL.air, opacity: 0.8 }),
    ...Array.from({ length: 14 }, (_, k) => svg('ellipse', { cx: 14 + k * 29, cy: LAYER + ((k * 7) % 9) - 4, rx: 12, ry: 7, fill: k % 2 ? '#e9b3a0' : '#a9c4e3', opacity: 0.7 })),
    small(392, LAYER - 18, 'turbulent layer, 5 to 10 km up', { anchor: 'end' }),
    ...xs.map((x, k) => polyline([[x, 6], [x, LAYER], [lands[k], GROUND]], COL.ray, 1)),
    ...bright.map((b, k) => svg('rect', { x: k * 10, y: GROUND, width: 10, height: 24, fill: COL.star, opacity: Math.min(1, b / 3) })),
    svg('rect', { x: 0, y: GROUND, width: 400, height: 24, fill: 'none', stroke: COL.soft }),
    small(8, 18, 'starlight arriving as a flat wave'),
    small(8, GROUND + 40, 'on the ground: brighter where rays crowd together, dimmer where they spread'),
  );
  return { node: st.node };
}
