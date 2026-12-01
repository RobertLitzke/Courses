// Lesson 3, Star trails and the turning Earth: how far a star's image drifts
// across the sensor in one exposure; the arcs a long exposure draws in each
// direction from Seattle; and why the pole star's height is your latitude.

import { svg } from 'didactics/dom';
import { line, note, polyline, redraw, small, type P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { COL, big, figure, frame, sig, slider } from './kit';

const W = 400;
const rad = (d: number) => (d * Math.PI) / 180;

/** How fast the sky turns at the celestial equator, arcseconds a second (360° in a sidereal day). */
export const SKY_RATE = (360 * 3600) / 86164;
/** The P950's equivalent focal lengths are 5.6 times its real ones; its pixels are 1.34 µm. */
export const CROP = 5.6;
export const PIXEL_MM = 0.00134;
/** Arcseconds of sky per pixel at an equivalent focal length `eq` mm. */
export const arcsecPerPixel = (eq: number) => (206265 * PIXEL_MM) / (eq / CROP);
/** How many pixels a star on the celestial equator drifts in `t` seconds at `eq` mm. */
export const drift = (eq: number, t: number) => (SKY_RATE * t) / arcsecPerPixel(eq);

const FOCALS = [24, 50, 100, 200, 500, 1000, 2000];
const SHUTTERS = [1 / 1000, 1 / 500, 1 / 250, 1 / 125, 1 / 60, 1 / 30, 1 / 15, 1 / 8, 1 / 4, 1 / 2, 1, 2, 4, 8, 15, 25, 30];
const shutterText = (t: number) => (t >= 1 ? `${t} s` : `1/${Math.round(1 / t)} s`);

export const driftFigure = figure(['wide-limit'], (_ctx, tk) => {
  const H = 200;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let fi = 0;
  let si = 14;
  const paint = () => {
    const eq = FOCALS[fi];
    const t = SHUTTERS[si];
    const px = drift(eq, t);
    const parts: SVGElement[] = [svg('rect', { width: W, height: H, fill: COL.sky })];
    // A patch of the sensor, 40 × 16 pixels, each drawn 9 units wide.
    const cell = 9;
    const ox = 20;
    const oy = 36;
    const nx = 40;
    const ny = 14;
    for (let i = 0; i <= nx; i++) parts.push(line(ox + i * cell, oy, ox + i * cell, oy + ny * cell, COL.skyLine, 0.5));
    for (let j = 0; j <= ny; j++) parts.push(line(ox, oy + j * cell, ox + nx * cell, oy + j * cell, COL.skyLine, 0.5));
    // The star: a blur about 3 pixels across at 2000 mm (seeing and the lens), well under one pixel at the wide end; streaked by the drift.
    const blurArcsec = 3;
    const blurPx = Math.max(1, blurArcsec / arcsecPerPixel(eq));
    const x0 = ox + 4 * cell;
    const y0 = oy + (ny / 2) * cell;
    const len = Math.min(px, nx - 6) * cell;
    parts.push(line(x0, y0, x0 + len, y0, COL.star, blurPx * cell, { opacity: 0.95 }));
    if (px > nx - 6) parts.push(small(ox + nx * cell - 4, y0 - blurPx * cell / 2 - 6, `→ ${big(px)} px, off this patch`, { anchor: 'end', fill: COL.star }));
    parts.push(
      small(ox, 22, `A patch of the sensor, 40 × 14 pixels, at ${eq} mm`, { fill: COL.star, bold: true }),
      small(ox, oy + ny * cell + 18, `1 pixel = ${sig(arcsecPerPixel(eq), 2)} arcseconds of sky`, { fill: COL.star }),
      small(ox + nx * cell, oy + ny * cell + 18, `500 rule: ${sig(500 / eq, 2)} s`, { anchor: 'end', fill: COL.model }),
    );
    redraw(g, ...parts);
    f.readout.textContent = `At ${eq} mm and ${shutterText(t)}, a star near the celestial equator drifts ${px < 10 ? sig(px, 2) : big(px)} pixel${px >= 0.95 && px < 1.05 ? '' : 's'}. ${px <= 2 ? 'It still looks like a point.' : px <= 5 ? 'Magnified, it is a short dash.' : 'It is a streak.'} The old 500 rule (500 ÷ focal length) allows ${sig(500 / eq, 2)} s here, which on 16 million pixels leaves a ${sig(drift(eq, 500 / eq), 2)}-pixel trail.`;
    if (eq <= 24 && t >= 4 && px <= 2.2 && tk.goal === 'wide-limit') tk.done();
  };
  const sf = slider('Focal length (equivalent)', 0, FOCALS.length - 1, 1, fi, (v) => `${FOCALS[v]} mm`, (v) => { fi = v; paint(); }, 'frame');
  const ss = slider('Shutter speed', 0, SHUTTERS.length - 1, 1, si, (v) => shutterText(SHUTTERS[v]), (v) => { si = v; paint(); }, 'star');
  f.controls.append(sf.node, ss.node);
  paint();
  return f.node;
});

// ---- The arcs of a long exposure ------------------------------------------------------------

/** Seattle's latitude, degrees north. */
export const SEATTLE = 47.6;

/** A star's direction (east, north, up) from latitude `lat` when its declination is `dec` and hour angle `h`, degrees. */
export function horizontal(dec: number, h: number, lat = SEATTLE): [number, number, number] {
  const d = rad(dec);
  const H = rad(h);
  const p = rad(lat);
  return [-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.cos(H) * Math.sin(p), Math.sin(d) * Math.sin(p) + Math.cos(d) * Math.cos(H) * Math.cos(p)];
}

const DIRECTIONS: { name: string; az: number; alt: number }[] = [
  { name: 'North', az: 0, alt: 35 },
  { name: 'East', az: 90, alt: 28 },
  { name: 'South', az: 180, alt: 28 },
  { name: 'Overhead', az: 180, alt: 90 },
];

/** Degrees the sky turns in `hours`. */
export const arcDegrees = (hours: number) => hours * 15.04;

export const trailsFigure = figure(['pole-arcs'], (_ctx, tk) => {
  const H = 300;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  const rng = makeRng(1851);
  const STARS: { dec: number; h0: number; mag: number }[] = [];
  for (let i = 0; i < 1500; i++) {
    const dec = (Math.asin(2 * rng() - 1) * 180) / Math.PI;
    STARS.push({ dec, h0: rng() * 360, mag: rng() });
  }
  STARS.push({ dec: 89.35, h0: 40, mag: 0.99 }); // the pole star, about 0.65° from the pole
  let di = 0;
  let hours = 0.5;
  // The frame at 24 mm: about 74° by 56°, drawn 300 × 225.
  const fw = 300;
  const fh = 225;
  const ox = 50;
  const oy = 20;
  const tx = Math.tan(rad(37));
  const ty = Math.tan(rad(28));
  const paint = () => {
    const dir = DIRECTIONS[di];
    const fwd = [Math.cos(rad(dir.alt)) * Math.sin(rad(dir.az)), Math.cos(rad(dir.alt)) * Math.cos(rad(dir.az)), Math.sin(rad(dir.alt))];
    let right = [fwd[1] * 1 - fwd[2] * 0, fwd[2] * 0 - fwd[0] * 1, 0];
    const rn = Math.hypot(...right);
    right = rn < 1e-6 ? [1, 0, 0] : right.map((x) => x / rn);
    const up = [right[1] * fwd[2] - right[2] * fwd[1], right[2] * fwd[0] - right[0] * fwd[2], right[0] * fwd[1] - right[1] * fwd[0]];
    const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const project = (v: number[]): P | null => {
      const z = dot(v, fwd);
      if (z <= 0.05) return null;
      const x = dot(v, right) / z / tx;
      const y = dot(v, up) / z / ty;
      if (Math.abs(x) > 1.05 || Math.abs(y) > 1.05) return null;
      return [ox + fw / 2 + (x * fw) / 2, oy + fh / 2 - (y * fh) / 2];
    };
    const parts: SVGElement[] = [svg('rect', { width: W, height: H, fill: COL.paper }), svg('rect', { x: ox, y: oy, width: fw, height: fh, fill: COL.sky })];
    const clipId = 'trails-clip';
    const defs = svg('defs');
    const cp = svg('clipPath', { id: clipId });
    cp.append(svg('rect', { x: ox, y: oy, width: fw, height: fh }));
    defs.append(cp);
    parts.push(defs);
    const inner = svg('g', { 'clip-path': `url(#${clipId})` });
    const deg = arcDegrees(hours);
    const steps = Math.max(2, Math.ceil(deg / 1.5));
    for (const s of STARS) {
      const pts: P[] = [];
      let visible = false;
      for (let k = 0; k <= steps; k++) {
        const v = horizontal(s.dec, s.h0 + (deg * k) / steps);
        if (v[2] < 0) { if (pts.length > 1) break; pts.length = 0; continue; }
        const p = project(v);
        if (p) { pts.push(p); visible = true; } else if (pts.length > 1) break;
      }
      if (!visible || !pts.length) continue;
      const w = s.mag > 0.97 ? 2.2 : s.mag > 0.85 ? 1.5 : 0.9;
      if (pts.length === 1) inner.append(svg('circle', { cx: pts[0][0], cy: pts[0][1], r: w, fill: COL.star }));
      else inner.append(polyline(pts, COL.star, w, { opacity: s.mag > 0.85 ? 0.95 : 0.6 }));
    }
    // The ground: everything below the horizon, as a dark band along the bottom of the frame.
    const horizon: P[] = [];
    for (let a = -60; a <= 60; a += 2) {
      const v = [Math.sin(rad(dir.az + a)), Math.cos(rad(dir.az + a)), 0];
      const p = project(v);
      if (p) horizon.push(p);
    }
    if (horizon.length > 1) inner.append(svg('path', { d: `M${horizon.map((p) => p.join(',')).join(' L')} L${ox + fw},${oy + fh + 10} L${ox},${oy + fh + 10}Z`, fill: '#07090d' }));
    parts.push(inner, svg('rect', { x: ox, y: oy, width: fw, height: fh, fill: 'none', stroke: COL.frame, 'stroke-width': 2 }));
    parts.push(note(W / 2, oy + fh + 22, `24 mm, pointing ${dir.name.toLowerCase()}${dir.name === 'Overhead' ? '' : `, ${dir.alt}° up`}, from Seattle (47.6° N)`, { anchor: 'middle', bold: true }));
    parts.push(small(W / 2, oy + fh + 38, `${sig(hours, 2)} h: every star turns ${sig(deg, 2)}° round the pole`, { anchor: 'middle', soft: true }));
    redraw(g, ...parts);
    const what = dir.name === 'North'
      ? 'Pointing north, the stars wheel in circles round the pole star, which barely moves.'
      : dir.name === 'East'
        ? 'Pointing east, the stars rise on long slanting lines, tilted at 90° minus your latitude to the horizon.'
        : dir.name === 'South'
          ? 'Pointing south, the stars arc low from left to right, curving round the south celestial pole, hidden below the ground in front of you.'
          : 'Overhead, the trails are long, gently curved arcs, all turning round the pole star outside the frame to the north.';
    f.readout.textContent = `In ${sig(hours, 2)} hours the Earth turns ${sig(deg, 2)}°, and every star draws an arc of ${sig(deg, 2)}° round the celestial pole. ${what}`;
    if (dir.name === 'North' && hours >= 2 && tk.goal === 'pole-arcs') tk.done();
  };
  const buttons = DIRECTIONS.map((d, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = d.name;
    b.addEventListener('click', () => {
      di = i;
      for (const x of buttons) x.classList.toggle('on', x === b);
      paint();
    });
    return b;
  });
  buttons[0].classList.add('on');
  const row = document.createElement('div');
  row.className = 'chips';
  row.append(...buttons);
  const s = slider('Length of the exposure', 0.05, 2.5, 0.05, hours, (v) => (v < 1 ? `${Math.round(v * 60)} min` : `${sig(v, 2)} h`), (v) => { hours = v; paint(); }, 'star');
  f.controls.append(row, s.node);
  paint();
  return f.node;
});

// ---- The pole star's height is your latitude ----------------------------------------------------

export const poleStill = () => {
  const H = 260;
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig-svg', role: 'img' });
  const c: P = [150, 160];
  const R = 80;
  const lat = rad(SEATTLE);
  // The Earth's axis points up the page; the observer at 47.6° N.
  const o: P = [c[0] + R * Math.cos(lat), c[1] - R * Math.sin(lat)];
  const upDir: P = [Math.cos(lat), -Math.sin(lat)];
  const hz: P = [-upDir[1], upDir[0]]; // along the horizon, toward the north
  const toNorth: P = [hz[0] < 0 ? hz[0] : -hz[0], hz[0] < 0 ? hz[1] : -hz[1]];
  const hzLen = 90;
  const items: SVGElement[] = [
    svg('rect', { width: W, height: H, fill: COL.paper }),
    svg('circle', { cx: c[0], cy: c[1], r: R, fill: COL.earth, opacity: 0.85 }),
    line(c[0] - R - 16, c[1], c[0] + R + 16, c[1], COL.soft, 1, { 'stroke-dasharray': '4 3' }),
    small(c[0] - R - 18, c[1] + 4, 'equator', { anchor: 'end', soft: true }),
    line(c[0], c[1] + R + 14, c[0], c[1] - R - 50, COL.ink, 1.5),
    small(c[0] - 6, c[1] - R - 40, 'axis, toward the pole star', { anchor: 'end', bold: true }),
    line(c[0], c[1], o[0], o[1], COL.ink, 1, { 'stroke-dasharray': '2 3' }),
    note(c[0] + 18, c[1] - 8, `${SEATTLE}°`, { fill: COL.ink, bold: true }),
    // The local horizon: a line touching the Earth at the observer.
    line(o[0] - toNorth[0] * 10, o[1] - toNorth[1] * 10, o[0] + toNorth[0] * hzLen, o[1] + toNorth[1] * hzLen, COL.frame, 2.5),
    small(o[0] + toNorth[0] * 60 - 8, o[1] + toNorth[1] * 60 + 4, 'your horizon, looking north', { anchor: 'end', fill: COL.frame, bold: true }),
    svg('circle', { cx: o[0], cy: o[1], r: 4, fill: COL.ink }),
    small(o[0] + 8, o[1] + 12, 'you, at 47.6° N', { bold: true }),
    // Light from the pole star arrives parallel to the axis.
    line(o[0], o[1], o[0], o[1] - 85, COL.sun, 2),
    small(o[0] + 8, o[1] - 62, 'light from the pole star,', { fill: COL.sun }),
    small(o[0] + 8, o[1] - 50, 'parallel to the axis', { fill: COL.sun }),
    note(o[0] - 26, o[1] - 20, `${SEATTLE}°`, { fill: COL.frame, bold: true }),
  ];
  s.append(...items);
  const node = document.createElement('div');
  node.className = 'fig-body fig-still';
  node.append(s);
  return { node };
};
