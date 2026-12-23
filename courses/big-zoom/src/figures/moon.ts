// Lesson 1, Photographing the Moon: the terminator, where the Sun is low and
// a crater's wall throws a long shadow; and Galileo's mountain, whose peak
// catches the Sun beyond the shadow line.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { glowLine, pathOf } from '../../../../models/diagram-art/src/lines';
import { big, figure, guessFirst, sig, slider } from './kit';
import { BODY, GOLD, INK, LOOK, clip, halo, moonFace } from './look';

const W = 400;
const rad = (d: number) => (d * Math.PI) / 180;

/** Days from new Moon to new Moon (the synodic month). */
export const SYNODIC = 29.53;
/** The crater's longitude on the Moon's face, degrees, east (right, as we see it) positive. */
export const CRATER_LON = -20;
/** The crater's rim above its floor, km, and its width, km (a crater like Copernicus is about 93 km wide and 3.8 km deep). */
export const RIM = 3;
export const CRATER_W = 60;

/** The longitude on the Moon's face where the Sun stands overhead, `d` days after new Moon (waxing: from the far side round to the centre at full). */
export const subSolar = (d: number) => 180 - (360 * d) / SYNODIC;
/** The Sun's height above the horizon at a point on the Moon's equator at longitude `lon`, degrees (negative: night). */
export const sunHeight = (lon: number, d: number) => 90 - Math.abs(lon - subSolar(d));
/** The length of the shadow a wall `h` km high throws with the Sun `e` degrees up, km. */
export const shadowLength = (h: number, e: number) => h / Math.tan(rad(e));

/** The path of the lit part of a waxing Moon of radius r at (cx, cy), `d` days after new. */
function litPath(cx: number, cy: number, r: number, d: number): string {
  // The sunrise line sits 90° west of the point under the Sun; on the disc it is an ellipse of half-width |r sin t|.
  const t = subSolar(d) - 90;
  const xt = r * Math.sin(rad(t));
  const sweep = xt > 0 ? 0 : 1;
  return `M${cx},${cy - r} A${r},${r} 0 0 1 ${cx},${cy + r} A${Math.abs(xt).toFixed(2)},${r} 0 0 ${sweep} ${cx},${cy - r}Z`;
}

/** Days after new Moon when the Sun stands `e` degrees above the crater (waxing). */
export const dayForHeight = (e: number) => ((180 - (CRATER_LON + 90 - e)) * SYNODIC) / 360;

// What the reader should work out: shadows, not brightness, show a crater. Its
// wall throws a long one only while the Sun is low there, just after the
// sunrise line has passed.
export const lightFigure = figure(['low-sun'], (_ctx, t) => {
  const H = 286;
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const g = svg('g');
  const [cx, cy, r] = [96, 132, 80];
  const disk = clip(svg('circle', { cx, cy, r }));
  // The crater in profile, sunlight from the right.
  const [x0, x1, ground] = [204, 388, 176];
  const k = (x1 - x0) / (CRATER_W + 24); // units per km
  const fx = (km: number) => x0 + (km + 12) * k;
  const rimH = RIM * k * 4; // heights drawn four times too tall, so the walls show
  const profile: P[] = [[fx(-12), ground], [fx(-4), ground - rimH * 0.3], [fx(0), ground - rimH], [fx(6), ground], [fx(CRATER_W - 6), ground], [fx(CRATER_W), ground - rimH], [fx(CRATER_W + 4), ground - rimH * 0.3], [fx(CRATER_W + 12), ground]];
  const floor = `${pathOf(profile)} V214 H${x0}Z`;
  const slice = clip(svg('path', { d: floor }));
  const view = clip(svg('rect', { x: x0, y: 40, width: x1 - x0, height: 174 }));
  f.svg.append(disk.node, slice.node, view.node, g);
  let d = 5;
  const paint = () => {
    const e = sunHeight(CRATER_LON, d);
    const up = e > 0;
    const craterX = cx + r * Math.sin(rad(CRATER_LON));
    const len = up ? shadowLength(RIM, e) : 0;
    const end = up ? Math.max(fx(6), fx(CRATER_W - 6) - len * k) : fx(6);
    const slope = Math.tan(rad(Math.max(e, 0.1))) * 4;
    const dx = Math.min(x1 - fx(CRATER_W) + 2, (ground - rimH - 44) / slope);
    const top: P = [fx(CRATER_W), ground - rimH];
    redraw(g,
      LOOK.cream(cx, 26, 'the Moon from Earth', { anchor: 'middle' }),
      LOOK.cream((x0 + x1) / 2, 26, 'the ringed crater, cut across', { anchor: 'middle' }),
      // The Moon as it looks from Earth, and where the crater is on it.
      svg('circle', { cx, cy, r: r + 0.8, fill: '#26304f' }),
      svg('g', { 'clip-path': disk.path }, moonFace(cx, cy, r), svg('path', { d: `M${cx - r - 2},${cy - r - 2} h${2 * r + 4} v${2 * r + 4} h${-2 * r - 4}Z ${litPath(cx, cy, r, d)}`, 'fill-rule': 'evenodd', fill: '#0d1433', opacity: 0.86 })),
      svg('circle', { cx: craterX, cy: cy - 6, r: 7.5, fill: 'none', stroke: '#0a1030', 'stroke-width': 4.6 }), svg('circle', { cx: craterX, cy: cy - 6, r: 7.5, fill: 'none', stroke: GOLD, 'stroke-width': 2.2 }),
      LOOK.cream(cx, cy + r + 24, `${sig(d, 2)} days after new Moon`, { anchor: 'middle' }),
      // The crater.
      svg('path', { d: floor, fill: up ? BODY.moon : '#2b3557' }),
      ...(up ? [
        svg('g', { 'clip-path': view.path },
          // The dark wedge under the grazing ray, and the floor it covers.
          svg('path', { d: `M${top.join(',')} L${fx(CRATER_W - 6)},${ground} L${end.toFixed(1)},${ground}Z`, fill: '#050920', opacity: 0.75 }),
          svg('path', { d: `M${end.toFixed(1)},${ground} H${fx(CRATER_W - 6)} L${top.join(',')} L${fx(CRATER_W - 6)},${ground + 7} H${end.toFixed(1)}Z`, fill: '#0a1030' }),
          glowLine(pathOf([[top[0] + dx, top[1] - dx * slope], top]), GOLD, 2),
          svg('path', { d: pathOf([top, [end, end > fx(6) ? ground : Math.min(ground, top[1] + (top[0] - end) * slope)]]), stroke: GOLD, 'stroke-width': 1.3, 'stroke-dasharray': '4 4' })),
        LOOK.cream(x0 + 4, 60, `Sun ${sig(e, 2)}° up`, { as: 'title', color: GOLD }),
        svg('path', { d: `M${end.toFixed(1)},${ground + 17} H${fx(CRATER_W - 6)} M${end.toFixed(1)},${ground + 13} v8 M${fx(CRATER_W - 6)},${ground + 13} v8`, stroke: '#1a2340', 'stroke-width': 1.6 }),
        LOOK.ink(Math.min((end + fx(CRATER_W - 6)) / 2, x1 - 58), ground + 33, len > CRATER_W - 12 ? 'floor all in shadow' : `shadow ${sig(len, 2)} km`, { anchor: 'middle' }),
      ] : [LOOK.cream((x0 + x1) / 2, 92, 'night: the Sun has', { anchor: 'middle' }), LOOK.cream((x0 + x1) / 2, 107, 'not risen here yet', { anchor: 'middle' })]),
      LOOK.pale((x0 + x1) / 2, 236, `${CRATER_W} km wide, walls ${RIM} km high`, { anchor: 'middle' }),
      LOOK.pale(W - 12, 272, 'Heights, and the slope of the light, drawn four times too steep', { anchor: 'end' }),
    );
    f.readout.textContent = !up
      ? `${sig(d, 2)} days after new Moon the sunrise line has not reached the crater yet: it is still in the dark part of the disk.`
      : `The Sun stands ${sig(e, 2)}° above the crater, so its ${RIM} km wall throws a shadow ${len >= 100 ? big(len) : sig(len, 2)} km long${len > CRATER_W ? ', longer than the crater is wide' : ''}. ${e < 12 ? 'Near the sunrise line every bump throws a long black shadow, and the crater stands out.' : e > 50 ? 'With the Sun this high the shadows are tiny and the crater nearly vanishes, as on a full Moon.' : 'The shadow shortens as the Sun climbs.'}`;
    if (e >= 4 && e <= 15 && t.goal === 'low-sun') t.done();
  };
  const s = slider('Days after new Moon', 1, 14.8, 0.1, d, (v) => `${sig(v, 2)} d`, (v) => { d = v; paint(); }, 'sun');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'The ringed crater sits a little left of the Moon’s center. On which evening will its walls throw the longest shadows that you can still see?',
    options: ['At full Moon, when it is brightest', 'Just after the sunrise line passes it', 'At first quarter, when the Moon is half lit'],
    answer: 1, reveal: 'done',
    sliders: [s],
    after: () => {
      paint();
      f.readout.textContent = `${f.readout.textContent} Move through the month and watch the crater.`;
    },
  });
  return f.node;
});

// ---- Galileo's mountain ----------------------------------------------------------------

/** The Moon's radius, km. */
export const MOON_R = 1737;
/** How far beyond the shadow line a peak `h` km high still catches the Sun, km (the grazing ray is a tangent to the sphere). */
export const litBeyond = (h: number) => Math.sqrt((MOON_R + h) ** 2 - MOON_R ** 2);
/** A twentieth of the Moon's diameter, km: how far out Galileo saw lit points. */
export const GALILEO_GAP = (2 * MOON_R) / 20;

// What the reader should work out: how far out in the dark a lit point sits
// gives the height of the mountain under it, from the curve of the Moon alone.
export const peakFigure = figure(['galileo'], (_ctx, t) => {
  const H = 292;
  const f = LOOK.frame(W, H, 5, LOOK.dusk);
  const g = svg('g');
  // A slice through the Moon at the shadow line, seen side on: the Sun to the
  // right, the night side to the left. Heights ten times too tall.
  const [kx, tx, ty] = [1.12, 318, 84];
  const surf = (x: number) => ty + (((tx - x) / kx) ** 2 / (2 * MOON_R)) * kx * 10;
  const line = (from: number, to: number) => { const pts: P[] = []; for (let x = from; x <= to; x += 4) pts.push([x, surf(x)]); pts.push([to, surf(to)]); return pathOf(pts); };
  const goal = tx - GALILEO_GAP * kx;
  f.svg.append(
    svg('path', { d: `M0,${ty} H${tx} ${line(0, tx).replace('M', 'L').split('L').slice(1).reverse().map((p) => `L${p}`).join('')}Z`, fill: '#050920', opacity: 0.55 }),
    svg('path', { d: `${line(0, tx)} V${H} H0Z`, fill: '#2b3557' }),
    svg('path', { d: `${line(tx, W)} V${H} H${tx}Z`, fill: BODY.moon }),
    svg('path', { d: line(tx, W), fill: 'none', stroke: '#ffffff', 'stroke-width': 2.4 }),
    glowLine(`M${W},${ty} H${tx}`, GOLD, 2.4), svg('path', { d: `M${tx},${ty} H0`, stroke: GOLD, 'stroke-width': 1.6, 'stroke-dasharray': '7 5' }),
    LOOK.cream(W - 10, 26, 'sunlight, grazing the surface', { anchor: 'end', color: GOLD }), svg('path', { d: `M368,34 V${ty - 6}`, stroke: GOLD, 'stroke-width': 1.3 }),
    LOOK.pale(10, 26, 'heights drawn ten'), LOOK.pale(10, 41, 'times too tall'),
    LOOK.ink(W - 10, H - 14, 'day side', { anchor: 'end', color: '#1a2340' }), LOOK.pale(12, H - 14, 'night side'),
    svg('path', { d: `M${tx},${ty + 3} V${H - 46}`, stroke: '#1a2340', 'stroke-width': 1.3 }), LOOK.cream(tx - 6, H - 14, 'the terminator', { anchor: 'end' }), svg('path', { d: `M${tx},${H - 46} V${H - 8}`, stroke: INK.cream, 'stroke-width': 1.3 }),
    // Where Galileo saw his lit points.
    svg('path', { d: `M${goal},${ty - 4} V${surf(goal) + 24}`, stroke: INK.cream, 'stroke-width': 1.3, 'stroke-dasharray': '3 4', opacity: 0.8 }),
    LOOK.cream(goal, ty - 25, 'Galileo’s points:', { anchor: 'middle' }), LOOK.cream(goal, ty - 10, 'a twentieth of the width', { anchor: 'middle' }),
    g);
  let h = 2;
  const paint = () => {
    const d = litBeyond(h);
    const mx = tx - d * kx;
    const my = surf(mx);
    const top = my - h * kx * 10;
    const w = 9 + h * 1.5;
    const y = Math.min(my + 30, H - 60);
    redraw(g,
      svg('path', { d: `M${mx - w},${surf(mx - w) + 1} L${mx - w * 0.36},${top + (my - top) * 0.42} L${mx},${top} L${mx + w * 0.42},${top + (my - top) * 0.46} L${mx + w},${surf(mx + w) + 1} L${mx},${my + 3}Z`, fill: '#4c5985' }),
      svg('path', { d: `M${mx},${top} L${mx + w * 0.42},${top + (my - top) * 0.46} L${mx + w},${surf(mx + w) + 1} L${mx + w * 0.2},${my + 2} L${mx + w * 0.1},${top + (my - top) * 0.5}Z`, fill: '#1a2340', opacity: 0.35 }),
      halo(mx, top, 16, GOLD, 1.7), svg('circle', { cx: mx, cy: top, r: 4, fill: '#fff6dc' }),
      svg('path', { d: `M${mx.toFixed(1)},${y} H${tx} M${mx.toFixed(1)},${y - 5} v10 M${tx},${y - 5} v10`, stroke: GOLD, 'stroke-width': 2.4 }),
      LOOK.cream((mx + tx) / 2, y + 19, `${big(d)} km out`, { anchor: 'middle', color: GOLD, as: 'title' }),
      LOOK.cream(mx - 12, top + 20, `${sig(h, 2)} km high`, { anchor: 'end', edge: '#0f1739' }),
    );
    const near = Math.abs(d - GALILEO_GAP) < 6;
    f.readout.textContent = `A peak ${sig(h, 2)} km high, ${big(d)} km into the night side, still has the Sun on its top: a point of light in the dark, cut off from the lit part. ${near ? `That is a twentieth of the Moon's width, where Galileo saw such points. In km, his sum gives about ${sig(h, 2)} km.` : `Galileo saw lit points about a twentieth of the Moon’s width out, about ${big(GALILEO_GAP)} km.`}`;
    if (near && t.goal === 'galileo') t.done();
  };
  const s = slider('Height of the mountain', 0.5, 12, 0.1, h, (v) => `${sig(v, 2)} km`, (v) => { h = v; paint(); }, 'sun');
  f.controls.append(s.node);
  paint();
  return f.node;
});
