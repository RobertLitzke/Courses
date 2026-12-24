// Lesson 2, The Moon on the horizon: matching the size of a Moon on the
// horizon by eye; refraction that squashes, dims and reddens a low Moon; and
// the real change in size over the Moon's elliptical orbit.

import { svg, el } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { big, figure, sig, slider } from './kit';
import { BODY, BRASS, GOLD, INK, LAND, LOOK, firs, halo, moonFace, nightFill, orb } from './look';

const W = 400;
const rad = (d: number) => (d * Math.PI) / 180;

// ---- Matching the size by eye ----------------------------------------------------------

/** The Moon's radius in the scene, drawing units. */
const SCENE_R = 14;

// What the reader should find out: whether the same Moon looks bigger to them
// beside the land than alone in the sky, by matching the two by eye.
export const illusionFigure = figure(['measured'], (_ctx, t) => {
  const [H, GY, X1, X2, Y2] = [256, 206, 104, 300, 96];
  const f = LOOK.frame(W, H, 5, LOOK.dusk);
  const g = svg('g');
  const Y1 = GY - 34;
  f.svg.append(
    halo(X1, Y1, 60, '#f1c48d', 0.7), moonFace(X1, Y1, SCENE_R, '#ecca98'),
    firs(0, 198, GY, H, 8),
    svg('path', { d: `M138,${GY + 3} v-15 l14,-10 14,10 v15Z`, fill: LAND }), svg('rect', { x: 148, y: GY - 9, width: 5, height: 6, fill: '#ffcf83' }),
    svg('path', { d: `M199,0 V${H}`, stroke: INK.pale, 'stroke-width': 0.8, opacity: 0.6 }),
    LOOK.cream(X1, 26, 'rising', { as: 'title', anchor: 'middle' }), LOOK.cream(X2, 26, 'high in the sky', { as: 'title', anchor: 'middle' }), g);
  let r = 20;
  let shown = false;
  const paint = () => {
    const ring = (x: number, y: number) => svg('circle', { cx: x, cy: y, r: SCENE_R + 1, fill: 'none', stroke: '#ffb03d', 'stroke-width': 2.2, 'stroke-dasharray': '5 3' });
    redraw(g,
      halo(X2, Y2, 60, '#dfe5f5', 0.4), moonFace(X2, Y2, r, '#efece4'),
      ...(shown ? [ring(X2, Y2), ring(X1, Y1), LOOK.cream(X2, Y2 + 52, 'dashed ring: the rising', { anchor: 'middle', color: '#ffb03d' }), LOOK.cream(X2, Y2 + 67, 'Moon’s size, on both', { anchor: 'middle', color: '#ffb03d' })] : []),
    );
    const ratio = r / SCENE_R;
    f.readout.textContent = !shown
      ? 'Make the high Moon on the right look the same size as the rising Moon on the left, judging by eye, then press Measure.'
      : Math.abs(ratio - 1) < 0.04
        ? `You matched them within ${big(Math.abs(ratio - 1) * 100)}%. Most people make the high Moon a little larger than the low one, because the low one looks bigger. Try again on another day; the effect is stronger outdoors.`
        : ratio > 1
          ? `Your high Moon is ${big((ratio - 1) * 100)}% wider than the rising one. A match by width would be the same size: beside the land the low Moon tends to look larger, the effect the lesson is about.`
          : `Your high Moon is ${big((1 - ratio) * 100)}% narrower than the rising one. For most people the drawing's effect is small; outdoors it can be 50% or more.`;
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

// What the reader should work out: the camera does see something change in a
// low Moon, but it is shorter, redder and dimmer, not bigger.
export const squashFigure = figure(['low'], (_ctx, t) => {
  const [H, GY, K, CX] = [276, 232, 18.5, 188]; // K: units per degree of height
  const f = LOOK.frame(W, H, 6, LOOK.dusk);
  const g = svg('g');
  const R = 4 * K * (MOON_ARCMIN / 60); // drawn 4 times its true size against the scale, so its shape shows
  f.svg.append(
    ...[0, 2, 4, 6, 8, 10].flatMap((d) => [svg('path', { d: `M${W},${GY - d * K} h-8`, stroke: INK.cream, 'stroke-width': 1.3 }), LOOK.pale(W - 12, GY - d * K + 4, d === 10 ? '10° up' : `${d}°`, { anchor: 'end' })]),
    LOOK.cream(12, H - 28, 'dashed: its shape without the air', { color: '#ffb03d' }),
    LOOK.pale(12, H - 11, 'the Moon drawn 4 times too big for the scale'));
  f.svg.append(g);
  f.svg.insertBefore(svg('rect', { x: 0, y: GY, width: W, height: H - GY, fill: LAND }), f.svg.firstChild);
  let h = 6;
  const paint = () => {
    const q = squashAt(h);
    const X = airmass(h);
    // Color: blue is lost faster than red through the air (per air mass, in magnitudes).
    const keep = (k: number) => 10 ** (-0.4 * k * (X - 1));
    const rgb = [keep(0.12), keep(0.2), keep(0.32)];
    const top = Math.max(...rgb);
    const color = `#${rgb.map((c) => Math.round(240 * (c / top) ** 0.6).toString(16).padStart(2, '0')).join('')}`;
    const cy = Math.min(GY - h * K, GY - R * q - 1);
    const short = big((1 - q) * 100);
    const [lost, x] = [dimming(h), CX + R + 14];
    redraw(g,
      halo(CX, cy, R * 2.1, color, 0.5),
      svg('g', { transform: `translate(${CX},${cy.toFixed(1)}) scale(1,${q.toFixed(4)})` }, moonFace(0, 0, R, color)),
      svg('circle', { cx: CX, cy: cy.toFixed(1), r: R, fill: 'none', stroke: '#ffb03d', 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }),
      svg('path', { d: `M0,${GY} H${W - 34}`, stroke: INK.cream, 'stroke-width': 1.3 }),
      svg('path', { d: `M${x},${(cy - R * q).toFixed(1)} V${(cy + R * q).toFixed(1)} m-4,0 h8 M${x - 4},${(cy - R * q).toFixed(1)} h8`, stroke: INK.cream, 'stroke-width': 1.6 }),
      LOOK.cream(x + 9, cy, `${short}% shorter`), LOOK.cream(x + 9, cy + 15, 'than wide'),
      LOOK.cream(12, cy - 3, `${sig(X, 2)} times the air`), LOOK.cream(12, cy + 12, `${sig(lost, 2)} stops dimmer`),
    );
    f.readout.textContent = `With its center ${sig(h, 2)}° above the horizon, the air lifts the Moon’s lower edge ${sig(refraction(Math.max(0, h - 0.26)), 2)} arcminutes and its upper edge less, so it looks ${short}% shorter than it is wide. Its light crosses ${sig(X, 2)} times as much air as from overhead, losing about ${sig(lost, 2)} stops, more of the blue than the red.`;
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

// What the reader should work out: the Moon's width in the frame follows its
// distance through the month, and the widest day is the nearest one, perigee.
export const orbitFigure = figure(['perigee'], (_ctx, t) => {
  const H = 340;
  const f = LOOK.frame(W, H, 5);
  const g = svg('g');
  const far = moonPixels(moonDistance(ANOMALISTIC / 2));
  // Left: the orbit, drawn far more oval than it is (eccentricity 0.4 instead of 0.055).
  const [ex, a, cx, cy] = [0.4, 74, 98, 122];
  const b = a * Math.sqrt(1 - ex * ex);
  const fx = cx - a * ex; // the Earth at a focus; perigee on the left
  // Right: the 2000 mm frame (4608 × 3456 pixels) with the Moon in it.
  const [fw, ox, oy] = [172, 216, 54];
  const fh = fw * (3456 / 4608);
  const k = fw / 4608;
  const sky = nightFill(oy, oy + fh);
  const plot = axes(LOOK, { x: 52, y: 242, w: 336, h: 56,
    across: { from: 0, to: ANOMALISTIC, marks: [0, 7, 14, 21], name: 'days after perigee' }, up: { from: 2250, to: 2600, marks: [2300, 2500], name: 'width in the frame, pixels' } });
  const month: P[] = [];
  for (let day = 0; day <= ANOMALISTIC; day += 0.25) month.push([day, moonPixels(moonDistance(day))]);
  f.svg.append(sky.node,
    LOOK.ink(12, 24, 'the orbit'), LOOK.soft(12, 39, 'drawn far more oval than it is'),
    svg('ellipse', { cx, cy, rx: a, ry: b, fill: 'none', stroke: INK.ink, 'stroke-width': 1.3 }),
    LOOK.soft(cx - a - 8, cy + b + 12, 'perigee', {}), svg('path', { d: `M${cx - a + 2},${cy + b} L${cx - a},${cy + 8}`, stroke: INK.soft, 'stroke-width': 1 }),
    LOOK.soft(cx + a + 12, cy + b + 12, 'apogee', { anchor: 'end' }), svg('path', { d: `M${cx + a - 4},${cy + b} L${cx + a},${cy + 8}`, stroke: INK.soft, 'stroke-width': 1 }),
    LOOK.ink(ox, 24, 'at 2000 mm on the P950'), LOOK.ink(ox, 39, 'ring: its size at apogee', { color: BRASS }),
    svg('rect', { x: ox, y: oy, width: fw, height: fh, fill: sky.fill }),
    ...plot.ground, plot.curve(month, INK.soft, 1.8), plot.curve([[0, far], [ANOMALISTIC, far]], BRASS, 1.3, '5 4'), g,
    svg('circle', { cx: ox + fw / 2, cy: oy + fh / 2, r: (far * k) / 2, fill: 'none', stroke: '#0a1030', 'stroke-width': 3, opacity: 0.5 }),
    svg('circle', { cx: ox + fw / 2, cy: oy + fh / 2, r: (far * k) / 2, fill: 'none', stroke: '#ffb03d', 'stroke-width': 1.8, 'stroke-dasharray': '5 4' }),
    svg('rect', { x: ox, y: oy, width: fw, height: fh, fill: 'none', stroke: '#e0922f', 'stroke-width': 2.4 }));
  let d = 10;
  const paint = () => {
    const km = moonDistance(d);
    const px = moonPixels(km);
    const M = (2 * Math.PI * d) / ANOMALISTIC;
    let E = M;
    for (let i = 0; i < 30; i++) E = M + ex * Math.sin(E);
    const [mx, my] = [cx - a * Math.cos(E), cy + b * Math.sin(E)];
    redraw(g,
      svg('path', { d: `M${fx},${cy} L${mx.toFixed(1)},${my.toFixed(1)}`, stroke: BRASS, 'stroke-width': 2.4 }),
      orb(fx, cy, 10, BODY.earth, 320), svg('circle', { cx: mx, cy: my, r: 7, fill: BODY.moon, stroke: INK.ink, 'stroke-width': 1.3 }),
      LOOK.ink(cx + 6, Math.sin(E) > 0 ? cy - 16 : cy + 24, `${big(km)} km`, { anchor: 'middle', edge: '#dcdee0' }),
      moonFace(ox + fw / 2, oy + fh / 2, (px * k) / 2),
      LOOK.ink(ox + fw / 2, oy + fh + 20, `${big(px)} pixels across`, { as: 'title', anchor: 'middle' }),
      svg('path', { d: `M${plot.X(d).toFixed(1)},${plot.Y(px).toFixed(1)} V298`, stroke: BRASS, 'stroke-width': 1.3 }),
      plot.dot(d, px, GOLD, 6),
    );
    const near = d < 0.6 || d > ANOMALISTIC - 0.6;
    f.readout.textContent = `${sig(d, 2)} days after perigee the Moon is ${big(km)} km away and ${big(px)} pixels wide at 2000 mm, ${big((px / far - 1) * 100)}% wider than at apogee. ${near ? 'This is perigee: the largest Moon of the month, which a full Moon here would make a "supermoon".' : ''}`;
    if (near && t.goal === 'perigee') t.done();
  };
  const s = slider('Days after perigee', 0, ANOMALISTIC, 0.05, d, (v) => `${sig(v, 3)} d`, (v) => { d = v; paint(); }, 'moon');
  f.controls.append(s.node);
  paint();
  return f.node;
});
