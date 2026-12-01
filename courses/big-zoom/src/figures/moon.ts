// Lesson 1, Photographing the Moon: the terminator, where the Sun is low and
// a crater's wall throws a long shadow; and Galileo's mountain, whose peak
// catches the Sun beyond the shadow line.

import { svg } from 'didactics/dom';
import { line, note, redraw, small, type P } from 'didactics/draw';
import { COL, big, figure, frame, guessFirst, sig, slider } from './kit';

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

export const lightFigure = figure(['low-sun'], (_ctx, t) => {
  const H = 230;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let d = 5;
  const paint = () => {
    const e = sunHeight(CRATER_LON, d);
    const cx = 92;
    const cy = 112;
    const r = 78;
    const parts: SVGElement[] = [svg('rect', { width: W, height: H, fill: COL.sky })];
    // The Moon as it looks from Earth, and where the crater is on it.
    parts.push(
      svg('circle', { cx, cy, r, fill: COL.shadow }),
      svg('path', { d: litPath(cx, cy, r, d), fill: COL.moon }),
      svg('circle', { cx: cx + r * Math.sin(rad(CRATER_LON)), cy: cy - 6, r: 6, fill: 'none', stroke: COL.frame, 'stroke-width': 2 }),
      small(cx, cy + r + 18, `${sig(d, 2)} days after new Moon`, { anchor: 'middle', fill: COL.star }),
      small(cx, 16, 'The Moon from Earth', { anchor: 'middle', fill: COL.star, bold: true }),
    );
    // The crater in profile, sunlight from the right.
    const x0 = 196;
    const x1 = 388;
    const ground = 160;
    const k = (x1 - x0) / (CRATER_W + 24); // px per km
    const fx = (km: number) => x0 + (km + 12) * k;
    const rimH = RIM * k * 4; // heights drawn four times too tall, so the walls show
    const profile: P[] = [[fx(-12), ground], [fx(-4), ground - rimH * 0.3], [fx(0), ground - rimH], [fx(6), ground], [fx(CRATER_W - 6), ground], [fx(CRATER_W), ground - rimH], [fx(CRATER_W + 4), ground - rimH * 0.3], [fx(CRATER_W + 12), ground]];
    parts.push(svg('rect', { x: x0 - 8, y: 24, width: x1 - x0 + 16, height: 168, fill: COL.paper, rx: 4 }));
    const floor = `M${fx(-12)},${ground} ${profile.map((p) => `L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')} L${fx(CRATER_W + 12)},192 L${fx(-12)},192Z`;
    parts.push(svg('path', { d: floor, fill: COL.moon }));
    if (e <= 0) {
      parts.push(svg('path', { d: floor, fill: COL.shadow, opacity: 0.85 }), note((x0 + x1) / 2, 60, 'Night: the Sun has not risen here', { anchor: 'middle', fill: COL.ink, bold: true }));
    } else {
      // The shadow of the east (right-hand) rim on the floor, sunlight coming from the right.
      const len = shadowLength(RIM, e);
      const end = Math.max(fx(6), fx(CRATER_W - 6) - len * k);
      parts.push(svg('path', { d: `M${fx(CRATER_W)},${ground - rimH} L${fx(CRATER_W - 6)},${ground} L${end.toFixed(1)},${ground}Z`, fill: COL.shadow, opacity: 0.85 }));
      if (len * k > fx(CRATER_W - 6) - fx(6)) parts.push(line(fx(6), ground, fx(CRATER_W - 6), ground, COL.shadow, 4));
      // The Sun's grazing ray over the rim.
      const slope = Math.tan(rad(e)) * 4;
      const dx = Math.min(x1 + 8 - fx(CRATER_W), (ground - rimH - 30) / slope);
      parts.push(
        line(fx(CRATER_W) + dx, ground - rimH - dx * slope, fx(CRATER_W), ground - rimH, COL.sun, 2),
        line(fx(CRATER_W), ground - rimH, end, ground, COL.sun, 1, { 'stroke-dasharray': '3 3' }),
      );
      parts.push(note(x1 - 2, 40, `Sun ${sig(e, 2)}° up`, { anchor: 'end', fill: COL.sun, bold: true }));
    }
    parts.push(
      small((x0 + x1) / 2, 206, `A crater ${CRATER_W} km wide, walls ${RIM} km high`, { anchor: 'middle', fill: COL.star }),
      small((x0 + x1) / 2, 218, '(heights drawn four times too tall)', { anchor: 'middle', fill: COL.star, attrs: { opacity: '0.7' } }),
    );
    redraw(g, ...parts);
    const len = e > 0 ? shadowLength(RIM, e) : 0;
    f.readout.textContent = e <= 0
      ? `${sig(d, 2)} days after new Moon the sunrise line has not reached the crater yet: it is still in the dark part of the disc.`
      : `The Sun stands ${sig(e, 2)}° above the crater, so its ${RIM} km wall throws a shadow ${len >= 100 ? big(len) : sig(len, 2)} km long${len > CRATER_W ? ', longer than the crater is wide' : ''}. ${e < 12 ? 'Near the sunrise line every bump throws a long black shadow, and the crater stands out.' : e > 50 ? 'With the Sun this high the shadows are tiny and the crater nearly vanishes, as on a full Moon.' : 'The shadow shortens as the Sun climbs.'}`;
    if (e >= 4 && e <= 15 && t.goal === 'low-sun') t.done();
  };
  const s = slider('Days after new Moon', 1, 14.8, 0.1, d, (v) => `${sig(v, 2)} d`, (v) => { d = v; paint(); }, 'sun');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'The ringed crater sits a little left of the Moon’s centre. On which evening will its walls throw the longest shadows that you can still see?',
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

export const peakFigure = figure(['galileo'], (_ctx, t) => {
  const H = 220;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let h = 2;
  const paint = () => {
    const d = litBeyond(h);
    // A slice through the Moon at the shadow line, seen side on: the Sun to the right, the night side to the left.
    // 1 px = 2 km horizontally; heights ten times exaggerated.
    const kx = 0.5;
    const tx = 330; // the shadow line (the tangent point)
    const ty = 70;
    const surf = (x: number) => ty + ((tx - x) / kx) ** 2 / (2 * MOON_R) * kx * 10;
    const pts: P[] = [];
    for (let x = 10; x <= 395; x += 5) pts.push([x, x > tx ? ty + ((x - tx) / kx) ** 2 / (2 * MOON_R) * kx * 10 : surf(x)]);
    const mx = tx - d * kx;
    const my = surf(mx);
    const peakTop = my - h * kx * 10;
    const parts: SVGElement[] = [svg('rect', { width: W, height: H, fill: COL.sky })];
    parts.push(
      svg('path', { d: `M10,${H} ${pts.map((p) => `L${p[0].toFixed(1)},${Math.min(H, p[1]).toFixed(1)}`).join(' ')} L395,${H}Z`, fill: COL.shadow }),
      svg('path', { d: `M${tx},${ty} ${pts.filter((p) => p[0] >= tx).map((p) => `L${p[0].toFixed(1)},${Math.min(H, p[1]).toFixed(1)}`).join(' ')} L395,${H} L${tx},${H}Z`, fill: COL.moon }),
      line(395, ty, 10, ty, COL.sun, 1.5, { 'stroke-dasharray': '6 4' }),
      small(392, ty - 24, 'Sunlight, grazing the surface', { anchor: 'end', fill: COL.sun, bold: true }),
      line(tx, ty - 4, tx, ty + 30, COL.star, 1, { opacity: 0.6 }),
      small(tx, ty + 42, 'shadow line', { anchor: 'middle', fill: COL.star }),
      small(60, H - 12, 'night side', { anchor: 'middle', fill: COL.star }),
      small(380, H - 12, 'day side', { anchor: 'end', fill: COL.ink }),
    );
    // The mountain: lit at the top if it reaches the grazing ray.
    parts.push(svg('path', { d: `M${mx - 14},${my + 2} L${mx},${peakTop} L${mx + 14},${my + 2}Z`, fill: '#4a4f5c' }));
    parts.push(svg('circle', { cx: mx, cy: peakTop, r: 3.5, fill: COL.sun }));
    parts.push(line(mx, my + 16, tx, my + 16, COL.frame, 1.5), small((mx + tx) / 2, my + 30, `${big(d)} km`, { anchor: 'middle', fill: COL.frame, bold: true }));
    parts.push(note(Math.max(70, mx - 18), peakTop + 16, `${sig(h, 2)} km high`, { anchor: 'end', fill: COL.star }));
    parts.push(small(200, 16, 'Heights drawn ten times too tall', { anchor: 'middle', fill: COL.star, attrs: { opacity: '0.7' } }));
    redraw(g, ...parts);
    const near = Math.abs(d - GALILEO_GAP) < 6;
    f.readout.textContent = `A peak ${sig(h, 2)} km high, ${big(d)} km into the night side, still has the Sun on its top: a point of light in the dark, cut off from the lit part. ${near ? `That is a twentieth of the Moon's width, where Galileo saw such points. In km, his sum gives about ${sig(h, 2)} km.` : `Galileo saw lit points about a twentieth of the Moon’s width out, about ${big(GALILEO_GAP)} km.`}`;
    if (near && t.goal === 'galileo') t.done();
  };
  const s = slider('Height of the mountain', 0.5, 12, 0.1, h, (v) => `${sig(v, 2)} km`, (v) => { h = v; paint(); }, 'sun');
  f.controls.append(s.node);
  paint();
  return f.node;
});
