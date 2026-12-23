// Lesson 3, Star trails and the turning Earth: how far a star's image drifts
// across the sensor in one exposure; the arcs a long exposure draws in each
// direction from Seattle (trails-sky.ts); and why the pole star's height is your latitude.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { big, figure, sig, slider } from './kit';
import { BRASS, GOLD, INK, LOOK, nightFill, orb } from './look';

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

// What the reader should work out: how long the shutter may stay open before a
// star stops being a point depends on how much sky one pixel covers.
export const driftFigure = figure(['wide-limit'], (_ctx, tk) => {
  const H = 246;
  const f = LOOK.frame(W, H, 6);
  const g = svg('g');
  // A patch of the sensor, 40 × 14 pixels, each drawn 9 units wide.
  const [cell, ox, oy, nx, ny] = [9, 20, 40, 40, 14];
  const [wide, tall] = [nx * cell, ny * cell];
  const sky = nightFill(oy, oy + tall);
  const grid: string[] = [];
  for (let i = 0; i <= nx; i++) grid.push(`M${ox + i * cell},${oy}v${tall}`);
  for (let j = 0; j <= ny; j++) grid.push(`M${ox},${oy + j * cell}h${wide}`);
  f.svg.append(sky.node, svg('rect', { x: ox, y: oy, width: wide, height: tall, fill: sky.fill }), g,
    svg('path', { d: grid.join(''), stroke: '#7f95cf', 'stroke-width': 0.6, opacity: 0.38 }), svg('rect', { x: ox, y: oy, width: wide, height: tall, fill: 'none', stroke: '#e0922f', 'stroke-width': 2.4 }));
  let fi = 0;
  let si = 14;
  const paint = () => {
    const eq = FOCALS[fi];
    const t = SHUTTERS[si];
    const px = drift(eq, t);
    // The star: a blur about 3 arcseconds across (the air and the lens), or one pixel, whichever is more; streaked by the drift.
    const blur = Math.max(1, 3 / arcsecPerPixel(eq));
    const [from, row] = [4, 5];
    const [x0, x1] = [from + 0.5 - blur / 2, from + 0.5 + blur / 2 + px];
    const [y0, y1] = [row + 0.5 - blur / 2, row + 0.5 + blur / 2];
    // How much of a pixel the smear covers is how bright it comes out.
    const cover = (a: number, b: number, i: number) => Math.max(0, Math.min(b, i + 1) - Math.max(a, i));
    const lit: SVGElement[] = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const v = cover(x0, x1, i) * cover(y0, y1, j);
      if (v > 0.02) lit.push(svg('rect', { x: ox + i * cell, y: oy + j * cell, width: cell, height: cell, fill: '#fff3d3', opacity: (v ** 0.7).toFixed(2) }));
    }
    const at = (p: number, y: number, len: number) => `M${ox + p * cell},${y - 5} v10 m0,-5 H${ox + Math.min(nx, p + len) * cell} m0,-5 v10`;
    const rule = drift(eq, 500 / eq);
    const [mid, low] = [oy + 2.5 * cell, oy + 11.4 * cell];
    redraw(g, ...lit,
      svg('path', { d: at(from, mid, Math.max(px, 0.3)), fill: 'none', stroke: GOLD, 'stroke-width': 1.8 }),
      LOOK.cream(ox + from * cell, mid - 8, px > nx - from ? `moved ${big(px)} pixels, off this patch` : `moved ${px < 10 ? sig(px, 2) : big(px)} pixels`, { color: GOLD, edge: '#0a1030' }),
      svg('path', { d: at(from, low, rule), fill: 'none', stroke: '#f0a0aa', 'stroke-width': 1.8, 'stroke-dasharray': '4 3' }),
      LOOK.pale(ox + (from + rule) * cell + 10, low + 4, `what the 500 rule allows, ${sig(rule, 2)} pixels`, { color: '#f0a0aa' }),
    );
    top.textContent = `40 × 14 pixels of the sensor, at ${eq} mm`;
    under.textContent = `1 pixel covers ${sig(arcsecPerPixel(eq), 2)} arcseconds of sky`;
    ruled.textContent = `500 rule at ${eq} mm: ${sig(500 / eq, 2)} s`;
    f.readout.textContent = `At ${eq} mm and ${shutterText(t)}, a star near the celestial equator drifts ${px < 10 ? sig(px, 2) : big(px)} pixel${px >= 0.95 && px < 1.05 ? '' : 's'}. ${px <= 2 ? 'It still looks like a point.' : px <= 5 ? 'Magnified, it is a short dash.' : 'It is a streak.'} The old 500 rule (500 ÷ focal length) allows ${sig(500 / eq, 2)} s here, which on 16 million pixels leaves a ${sig(rule, 2)}-pixel trail.`;
    if (eq <= 24 && t >= 4 && px <= 2.2 && tk.goal === 'wide-limit') tk.done();
  };
  const top = LOOK.ink(ox, 26, '');
  const under = LOOK.ink(ox, oy + tall + 26, '');
  const ruled = LOOK.soft(ox, oy + tall + 44, '', { color: '#8f2f42' });
  // The Moon's width is a size the reader knows.
  f.svg.append(top, under, ruled, LOOK.soft(ox, oy + tall + 62, 'The full Moon is about 1,900 arcseconds wide.'));
  const sf = slider('Focal length (equivalent)', 0, FOCALS.length - 1, 1, fi, (v) => `${FOCALS[v]} mm`, (v) => { fi = v; paint(); }, 'frame');
  const ss = slider('Shutter speed', 0, SHUTTERS.length - 1, 1, si, (v) => shutterText(SHUTTERS[v]), (v) => { si = v; paint(); }, 'star');
  f.controls.append(sf.node, ss.node);
  paint();
  return f.node;
});

// ---- The pole star's height is your latitude ----------------------------------------------------

/** Seattle's latitude, degrees north. */
export const SEATTLE = 47.6;
/** Degrees the sky turns in `hours`. */
export const arcDegrees = (hours: number) => hours * 15.04;

/** What the reader should see: two lines tilted together. The horizon leans away from the axis by the same angle as you stand up from the equator. */
export const poleStill = () => {
  const [H, cx, cy, R] = [316, 138, 200, 90];
  const st = LOOK.still(W, H);
  const lat = rad(SEATTLE);
  // The Earth's axis points up the page; the observer at 47.6° N.
  const o: P = [cx + R * Math.cos(lat), cy - R * Math.sin(lat)];
  const north: P = [-Math.sin(lat), -Math.cos(lat)]; // along the horizon, toward the north
  const arc = (x: number, y: number, r: number, a: number, b: number) => `M${x + r * Math.cos(a)},${y - r * Math.sin(a)} A${r},${r} 0 0 0 ${x + r * Math.cos(b)},${y - r * Math.sin(b)}`;
  const wedge = (x: number, y: number, r: number, a: number, b: number) => `${arc(x, y, r, a, b)} L${x},${y}Z`;
  const tilt = Math.PI - (Math.PI / 2 - lat); // the horizon's own direction, from the right, counterclockwise
  const [hx, hy] = [o[0] + north[0] * 118, o[1] + north[1] * 118];
  st.svg.append(
    orb(cx, cy, R, '#7fa6d4', 30),
    svg('path', { d: `M${cx},${H - 8} V22`, stroke: INK.ink, 'stroke-width': 1.8 }), svg('path', { d: `M${cx - 5},30 L${cx},18 L${cx + 5},30Z`, fill: INK.ink }),
    LOOK.ink(cx - 12, 24, 'the Earth’s axis', { anchor: 'end' }), LOOK.soft(cx - 12, 39, 'to the pole star', { anchor: 'end' }),
    svg('path', { d: `M${cx - R - 14},${cy} H${cx + R + 30}`, stroke: INK.ink, 'stroke-width': 1.3, 'stroke-dasharray': '6 4' }), LOOK.soft(cx + R + 36, cy + 4, 'the equator'),
    svg('path', { d: wedge(cx, cy, 36, 0, lat), fill: '#e0922f', opacity: 0.5 }), svg('path', { d: arc(cx, cy, 36, 0, lat), fill: 'none', stroke: '#5c3805', 'stroke-width': 2.4 }),
    svg('path', { d: `M${cx},${cy} L${o.join(',')}`, stroke: INK.ink, 'stroke-width': 1.3 }),
    LOOK.ink(cx + 41, cy - 10, `${SEATTLE}°`, { as: 'title', edge: '#a9c0dc' }),
    // The local horizon: a line touching the Earth at the observer.
    svg('path', { d: wedge(...o, 50, Math.PI / 2, tilt), fill: '#e0922f', opacity: 0.5 }), svg('path', { d: arc(...o, 50, Math.PI / 2, tilt), fill: 'none', stroke: '#5c3805', 'stroke-width': 2.4 }),
    LOOK.ink(o[0] - 24, o[1] - 58, `${SEATTLE}°`, { as: 'title', anchor: 'middle' }),
    svg('path', { d: `M${o[0] - north[0] * 12},${o[1] - north[1] * 12} L${hx},${hy}`, stroke: INK.ink, 'stroke-width': 2.4 }),
    LOOK.ink(12, hy + 10, 'your horizon,'), LOOK.soft(12, hy + 25, 'looking north'),
    // Light from the pole star arrives parallel to the axis.
    svg('path', { d: `M${o[0]},18 V${o[1] - 5}`, stroke: '#ffffff', 'stroke-width': 5 }), svg('path', { d: `M${o[0]},18 V${o[1] - 5}`, stroke: BRASS, 'stroke-width': 2.4 }),
    svg('circle', { cx: o[0], cy: o[1], r: 5.6, fill: INK.ink, stroke: '#ffffff', 'stroke-width': 1.6 }),
    LOOK.ink(o[0] + 14, 32, 'light from the pole star,', { color: BRASS }), LOOK.ink(o[0] + 14, 47, 'parallel to the axis', { color: BRASS }),
    LOOK.ink(o[0] + 20, o[1] - 8, 'you, in Seattle,'), LOOK.soft(o[0] + 20, o[1] + 7, 'at 47.6° north'),
    LOOK.soft(W - 12, H - 30, 'The two marked angles', { anchor: 'end' }), LOOK.soft(W - 12, H - 15, 'are the same.', { anchor: 'end' }),
  );
  return { node: st.node };
};
