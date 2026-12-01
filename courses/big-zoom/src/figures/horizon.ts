// Lesson 2, The Moon on the horizon: matching the size of a Moon on the
// horizon by eye; refraction that squashes, dims and reddens a low Moon; and
// the real change in size over the Moon's elliptical orbit.

import { svg, el } from 'didactics/dom';
import { line, note, polyline, redraw, small, type P } from 'didactics/draw';
import { COL, big, figure, frame, sig, slider } from './kit';

const W = 400;
const rad = (d: number) => (d * Math.PI) / 180;

// ---- Matching the size by eye ----------------------------------------------------------

/** The Moon's radius in the scene, drawing units. */
const SCENE_R = 14;

export const illusionFigure = figure(['measured'], (_ctx, t) => {
  const H = 210;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let r = 20;
  let shown = false;
  const paint = () => {
    const parts: SVGElement[] = [svg('rect', { width: W, height: H, fill: COL.sky })];
    // Left: a Moon low over a ridge of trees and roofs.
    const gy = 168;
    const ridge: P[] = [[0, gy]];
    for (let x = 0; x <= 196; x += 4) ridge.push([x, gy - 6 - 4 * Math.sin(x / 9) - ((x * 7) % 5)]);
    ridge.push([196, H], [0, H]);
    parts.push(svg('circle', { cx: 120, cy: gy - 26, r: SCENE_R, fill: '#e9c99a' }));
    parts.push(svg('path', { d: `M${ridge.map((p) => p.join(',')).join(' L')}Z`, fill: '#07090d' }));
    for (const [x, h] of [[30, 26], [52, 34], [90, 22], [150, 30], [176, 24]] as const) {
      parts.push(svg('path', { d: `M${x - 7},${gy - 6} L${x},${gy - 6 - h} L${x + 7},${gy - 6}Z`, fill: '#07090d' }));
    }
    parts.push(svg('rect', { x: 66, y: gy - 20, width: 22, height: 14, fill: '#07090d' }), svg('path', { d: `M64,${gy - 20} L77,${gy - 30} L90,${gy - 20}Z`, fill: '#07090d' }));
    parts.push(line(200, 10, 200, H - 10, COL.skyLine, 1));
    // Right: a Moon high in empty sky, its size set by the reader.
    parts.push(svg('circle', { cx: 300, cy: 80, r, fill: '#efece4' }));
    parts.push(small(100, 18, 'Rising', { anchor: 'middle', fill: COL.star }), small(300, 18, 'High in the sky', { anchor: 'middle', fill: COL.star }));
    if (shown) {
      parts.push(
        svg('circle', { cx: 300, cy: 80, r: SCENE_R, fill: 'none', stroke: COL.frame, 'stroke-width': 1.5, 'stroke-dasharray': '3 2' }),
        svg('circle', { cx: 120, cy: gy - 26, r: SCENE_R, fill: 'none', stroke: COL.frame, 'stroke-width': 1.5, 'stroke-dasharray': '3 2' }),
        small(300, 80 + Math.max(r, SCENE_R) + 16, 'amber ring: the true size', { anchor: 'middle', fill: COL.frame }),
      );
    }
    redraw(g, ...parts);
    const ratio = r / SCENE_R;
    f.readout.textContent = !shown
      ? 'Make the high Moon on the right look the same size as the rising Moon on the left, judging by eye, then press Measure.'
      : Math.abs(ratio - 1) < 0.04
        ? `You matched them within ${big(Math.abs(ratio - 1) * 100)}%. Most people make the high Moon a little larger than the low one, because the low one looks bigger. Try again on another day; the effect is stronger outdoors.`
        : ratio > 1
          ? `Your high Moon is ${big((ratio - 1) * 100)}% wider than the rising one. The two are drawn the same size: the horizon made the low Moon look larger to you, the effect the lesson is about.`
          : `Your high Moon is ${big((1 - ratio) * 100)}% narrower than the rising one, which is drawn the same size. For most people the drawing's effect is small; outdoors it can be 50% or more.`;
  };
  const s = slider('Size of the high Moon', 8, 30, 0.5, r, (v) => `${sig((v / SCENE_R) * 100, 3)}%`, (v) => { r = v; shown = false; paint(); }, 'moon');
  // The readout shows a percentage, which would give the answer away: hide it until measured.
  const b = el('button.btn', { type: 'button' }, 'Measure') as HTMLButtonElement;
  b.addEventListener('click', () => {
    shown = true;
    paint();
    if (t.goal === 'measured') t.done();
  });
  f.controls.append(s.node, b);
  const out = s.node.querySelector('output');
  if (out) (out as HTMLElement).style.visibility = 'hidden';
  paint();
  return f.node;
});

// ---- Refraction near the horizon -------------------------------------------------------

/** How far the air lifts something seen `h` degrees above the horizon, arcminutes (Bennett's formula, standard air). */
export const refraction = (h: number) => 1 / Math.tan(rad(h + 7.31 / (h + 4.4)));
/** The Moon's width, arcminutes (an average). */
export const MOON_ARCMIN = 31;
/** The Moon's apparent height as a fraction of its width, with its centre `h` degrees up. */
export const squashAt = (h: number) => {
  const half = MOON_ARCMIN / 120;
  return (MOON_ARCMIN - (refraction(Math.max(-0.5, h - half)) - refraction(h + half))) / MOON_ARCMIN;
};
/** How many times as much air light crosses at `h` degrees up as straight up (Kasten and Young). */
export const airmass = (h: number) => 1 / (Math.sin(rad(Math.max(h, 0))) + 0.50572 * (Math.max(h, 0) + 6.07995) ** -1.6364);
/** Dimming at `h` degrees up compared with overhead, in stops, on a clear night (about 0.2 magnitudes per air mass). */
export const dimming = (h: number) => (0.2 * (airmass(h) - 1)) / 0.753;

export const squashFigure = figure(['low'], (_ctx, t) => {
  const H = 210;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let h = 6;
  const paint = () => {
    const q = squashAt(h);
    const X = airmass(h);
    // Colour: blue is lost faster than red through the air (per air mass, in magnitudes).
    const keep = (k: number) => 10 ** (-0.4 * k * (X - 1));
    const rgb = [keep(0.12), keep(0.2), keep(0.32)];
    const top = Math.max(...rgb);
    const colour = `rgb(${rgb.map((c) => Math.round(240 * (c / top) ** 0.6)).join(',')})`;
    const parts: SVGElement[] = [svg('rect', { width: W, height: H, fill: COL.sky })];
    const gy = 180;
    const k = 14; // px per degree
    const cy = gy - h * k;
    const R = 3.6 * k * (MOON_ARCMIN / 60); // the Moon drawn 3.6 times its true size against the scale, so its shape shows
    parts.push(
      svg('ellipse', { cx: 200, cy: Math.min(cy, gy - R * q + 2), rx: R, ry: R * q, fill: colour }),
      svg('circle', { cx: 200, cy: Math.min(cy, gy - R * q + 2), r: R, fill: 'none', stroke: COL.frame, 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0.8 }),
      svg('rect', { x: 0, y: gy, width: W, height: H - gy, fill: '#07090d' }),
      line(0, gy, W, gy, COL.skyLine, 1),
      ...[0, 2, 4, 6, 8, 10].map((d) => small(388, gy - d * k + 3, `${d}°`, { anchor: 'end', fill: COL.star, attrs: { opacity: '0.7' } })),
      small(12, 18, 'The Moon drawn larger than its scale, so its shape shows', { fill: COL.star, attrs: { opacity: '0.7' } }),
      small(12, 32, 'amber ring: its shape without the air', { fill: COL.frame }),
    );
    redraw(g, ...parts);
    f.readout.textContent = `With its centre ${sig(h, 2)}° above the horizon, the air lifts the Moon’s lower edge ${sig(refraction(Math.max(0, h - 0.26)), 2)} arcminutes and its upper edge less, so it looks ${big((1 - q) * 100)}% shorter than it is wide. Its light crosses ${sig(X, 2)} times as much air as from overhead, losing about ${sig(dimming(h), 2)} stops, more of the blue than the red.`;
    if (h <= 1 && t.goal === 'low') t.done();
  };
  const s = slider('Height of the Moon above the horizon', 0.3, 10, 0.1, h, (v) => `${sig(v, 2)}°`, (v) => { h = v; paint(); }, 'moon');
  f.controls.append(s.node);
  paint();
  return f.node;
});

// ---- The Moon's distance through the month -----------------------------------------------

/** Days from one perigee to the next (the anomalistic month). */
export const ANOMALISTIC = 27.55;
/** The Moon's mean distance, km, and its orbit's eccentricity (an average; it varies from about 0.03 to 0.08). */
export const MEAN_KM = 384400;
export const ECC = 0.055;
/** The Moon's diameter, km. */
export const MOON_KM = 3474;
/** Arcseconds per pixel at 2000 mm on the P950 (357 mm real focal length, 1.34 µm pixels). */
export const ARCSEC_PER_PX = 0.774;

/** The Moon's distance from the Earth `d` days after perigee, km (Kepler's equation, solved by iteration). */
export function moonDistance(d: number, e = ECC): number {
  const M = (2 * Math.PI * d) / ANOMALISTIC;
  let E = M;
  for (let i = 0; i < 12; i++) E = M + e * Math.sin(E);
  return MEAN_KM * (1 - e * Math.cos(E));
}
/** The Moon's width at 2000 mm on the P950, pixels, from `km` away. */
export const moonPixels = (km: number) => ((MOON_KM / km) * 206265) / ARCSEC_PER_PX;

export const orbitFigure = figure(['perigee'], (_ctx, t) => {
  const H = 230;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let d = 10;
  const small_ = moonPixels(moonDistance(ANOMALISTIC / 2));
  const paint = () => {
    const km = moonDistance(d);
    const px = moonPixels(km);
    const parts: SVGElement[] = [svg('rect', { width: W, height: H, fill: COL.paper })];
    // Left: the orbit, drawn far more oval than it is (eccentricity 0.4 instead of 0.055).
    const ex = 0.4;
    const a = 70;
    const b = a * Math.sqrt(1 - ex * ex);
    const cx = 100;
    const cy = 112;
    const fx = cx - a * ex; // the Earth at a focus; perigee on the left
    const M = (2 * Math.PI * d) / ANOMALISTIC;
    let E = M;
    for (let i = 0; i < 30; i++) E = M + ex * Math.sin(E);
    const mx = cx - a * Math.cos(E);
    const my = cy - b * Math.sin(E);
    parts.push(
      svg('ellipse', { cx, cy, rx: a, ry: b, fill: 'none', stroke: COL.orbit, 'stroke-width': 1.5 }),
      svg('circle', { cx: fx, cy, r: 7, fill: COL.earth }),
      line(fx, cy, mx, my, COL.soft, 1, { 'stroke-dasharray': '3 3' }),
      svg('circle', { cx: mx, cy: my, r: 5, fill: COL.moon, stroke: COL.ink, 'stroke-width': 0.8 }),
      small(cx - a, cy + 22, 'perigee', { anchor: 'middle', soft: true }),
      small(cx + a, cy + 22, 'apogee', { anchor: 'middle', soft: true }),
      small(cx, 24, 'The orbit, drawn far more oval', { anchor: 'middle', bold: true }),
      small(cx, 36, 'than it is', { anchor: 'middle', bold: true }),
    );
    // Right: the 2000 mm frame (4608 × 3456 px) with the Moon in it.
    const fw = 160;
    const fh = fw * (3456 / 4608);
    const ox = 220;
    const oy = 70;
    const k = fw / 4608;
    parts.push(
      svg('rect', { x: ox, y: oy, width: fw, height: fh, fill: COL.sky }),
      svg('circle', { cx: ox + fw / 2, cy: oy + fh / 2, r: (px * k) / 2, fill: COL.moon }),
      svg('circle', { cx: ox + fw / 2, cy: oy + fh / 2, r: (small_ * k) / 2, fill: 'none', stroke: COL.frame, 'stroke-width': 1.2, 'stroke-dasharray': '3 2' }),
      svg('rect', { x: ox, y: oy, width: fw, height: fh, fill: 'none', stroke: COL.frame, 'stroke-width': 2 }),
      small(ox + fw / 2, oy - 26, 'At 2000 mm on the P950', { anchor: 'middle', bold: true }),
      small(ox + fw / 2, oy - 12, 'amber ring: the Moon at apogee', { anchor: 'middle', fill: COL.frame }),
      note(ox + fw / 2, oy + fh + 18, `${big(px)} pixels across`, { anchor: 'middle', bold: true }),
    );
    // Below: the width through the month.
    const gx = (day: number) => 220 + (day / ANOMALISTIC) * 160;
    const gyv = (p: number) => 222 - ((p - 2250) / 400) * 18;
    const pts: P[] = [];
    for (let day = 0; day <= ANOMALISTIC; day += 0.25) pts.push([gx(day), gyv(moonPixels(moonDistance(day)))]);
    parts.push(polyline(pts, COL.soft, 1.2), svg('circle', { cx: gx(d), cy: gyv(px), r: 2.5, fill: COL.ink }));
    redraw(g, ...parts);
    const near = d < 0.6 || d > ANOMALISTIC - 0.6;
    f.readout.textContent = `${sig(d, 2)} days after perigee the Moon is ${big(km)} km away and ${big(px)} pixels wide at 2000 mm, ${big((px / small_ - 1) * 100)}% wider than at apogee. ${near ? 'This is perigee: the largest Moon of the month, which a full Moon here would make a "supermoon".' : ''}`;
    if (near && t.goal === 'perigee') t.done();
  };
  const s = slider('Days after perigee', 0, ANOMALISTIC, 0.05, d, (v) => `${sig(v, 3)} d`, (v) => { d = v; paint(); }, 'moon');
  f.controls.append(s.node);
  paint();
  return f.node;
});
