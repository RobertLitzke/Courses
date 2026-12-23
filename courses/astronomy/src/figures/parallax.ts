// Lesson 5, How far are the stars?: a near star shifts against far ones as
// the Earth goes round the Sun, by an angle that shrinks with distance.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { sky, tip, wedge } from './atlas';
import { COL, figure, guessFirst, sig, slider } from './kit';
import { BRASS, edge, GOLD, INKS, LOOK, orb, plate, starMark, sunHalo } from './look';

const W = 400;

/** The star's back-and-forth over six months, arcseconds, at `ly` light-years: twice the parallax. */
export const shift = (ly: number) => (2 * 3.2616) / ly;

const NAMED: { name: string; ly: number }[] = [
  { name: 'Proxima Centauri, the nearest star', ly: 4.25 },
  { name: 'Alpha Centauri', ly: 4.37 },
  { name: 'Sirius', ly: 8.6 },
  { name: '61 Cygni, Bessel’s star', ly: 11.4 },
  { name: 'Vega', ly: 25 },
  { name: 'Arcturus', ly: 37 },
];

/** Units across the sky for a second of arc, and the drawing's fixed heights: the chart's edge and the Earth's orbit. */
const PER = 62;
const [EDGE, ORBIT] = [112, 296];
/** Half the width of the Earth's orbit, as drawn. */
const HALF = 50;
/** How high the star stands, for its two lines of sight to land on the edge as far apart as it swings: the drawing's one trick of scale. */
const height = (ly: number) => ORBIT - ((ORBIT - EDGE) * 2 * HALF) / (2 * HALF + shift(ly) * PER);

/** The stars marked beside the drawing, and how far each name is moved to clear the next. */
const SHOWN: [string, number, number][] = [['Proxima', 4.25, 0], ['Sirius', 8.6, 4], ['61 Cygni', 11.4, 0], ['Vega', 25, 1], ['Arcturus', 37, -5]];

export const parallaxFigure = figure(['bessel'], (_ctx, t) => {
  const H = 334;
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  const mid = W / 2;
  // What never moves: the sky, its edge, the Earth's orbit and the stars to look for.
  f.svg.append(
    plate(12, 30, W - 24, EDGE - 30, PER / 2, 30),
    edge(12, W - 12, EDGE, PER / 2),
    ...[-2, -1, 1, 2].map((k) => LOOK.pale(mid + k * PER + 4, EDGE - 6, `${Math.abs(k)}″`)),
    svg('ellipse', { cx: mid, cy: ORBIT, rx: HALF, ry: 11, fill: 'none', stroke: COL.orbit, 'stroke-width': 1 }),
    sunHalo(mid, ORBIT, 8),
    svg('circle', { cx: mid, cy: ORBIT, r: 8, fill: COL.sun }),
    LOOK.soft(12, H - 11, 'Earth’s orbit: 300 million km across'),
    LOOK.soft(W - 12, H - 11, 'not to scale', { anchor: 'end' }),
    g,
    ...SHOWN.flatMap(([name, ly, nudge]) => {
      const y = height(ly);
      return [
        svg('path', { d: `M284,${y} h8 L300,${y + nudge}`, fill: 'none', stroke: INKS.soft, 'stroke-width': 1 }),
        LOOK.soft(304, y + nudge + 4, `${name}, ${ly}`, { edge: LOOK.paper[0] }),
      ];
    }),
    svg('path', { d: `M288,${height(100)} V${height(2)}`, stroke: INKS.soft, 'stroke-width': 1 }),
    LOOK.soft(W - 12, height(2) + 16, 'light-years away', { anchor: 'end' }),
  );
  let ly = 2;
  const paint = () => {
    const sh = shift(ly);
    const px = sh * PER;
    const y = height(ly);
    const [jan, jul] = [mid - HALF, mid + HALF];
    const [a, b] = [mid + px / 2, mid - px / 2];
    // The angle between the two lines of sight, marked at the star.
    const wide = Math.atan2(HALF, ORBIT - y);
    const [ax, ay] = [Math.sin(wide) * 36, Math.cos(wide) * 36];
    redraw(g,
      line(288, y, mid + 14, y, BRASS, 1, { 'stroke-dasharray': '2 3' }),
      svg('circle', { cx: 288, cy: y, r: 3.4, fill: COL.light, stroke: INKS.ink, 'stroke-width': 0.9 }),
      svg('path', { d: `M${mid},${y} L${mid - ax},${y + ay} A36,36 0 0 0 ${mid + ax},${y + ay}Z`, fill: COL.light, opacity: 0.38 }),
      line(jan, ORBIT, a, EDGE, BRASS, 1.8),
      line(jul, ORBIT, b, EDGE, BRASS, 1.8, { 'stroke-dasharray': '6 4' }),
      line(a, EDGE, a, 76, GOLD, 1.2),
      line(b, EDGE, b, 76, GOLD, 1.2, { 'stroke-dasharray': '4 3' }),
      svg('rect', { x: b, y: EDGE, width: Math.max(1, px), height: 5, fill: COL.light, stroke: INKS.ink, 'stroke-width': 0.8 }),
      starMark(b, 68, 6, { night: true, hollow: true }),
      starMark(a, 68, 6, { night: true }),
      LOOK.cream(a + 12, 72, 'January'),
      LOOK.cream(b - 12, 72, 'July', { anchor: 'end' }),
      orb(jan, ORBIT, 7, COL.earth, 90),
      orb(jul, ORBIT, 7, COL.earth, -90),
      LOOK.ink(jan - 12, ORBIT + 4, 'January', { anchor: 'end' }),
      LOOK.ink(jul + 12, ORBIT + 4, 'July'),
      starMark(mid, y, 8),
      LOOK.ink(mid - 15, Math.max(y + 4, EDGE + 22), 'near star', { anchor: 'end', edge: LOOK.paper[0] }),
      LOOK.ink(12, 21, 'The sky, magnified', { as: 'title' }),
      LOOK.ink(W - 12, 21, `swing ${sh >= 1 ? sig(sh, 3) : sig(sh, 2)}″`, { as: 'title', anchor: 'end', color: BRASS }),
    );
    const near = NAMED.find((s) => Math.abs(s.ly - ly) / s.ly < 0.04);
    const coinKm = 0.0225 / ((sh / 3600) * (Math.PI / 180)) / 1000;
    f.readout.textContent = `${near ? `${near.name}, ` : 'A star '}${sig(ly, 3)} light-years away swings ${sig(sh, 2)} seconds of arc (″) over half a year: the width of a coin seen from ${sig(coinKm, 2)} km.${near?.ly === 11.4 ? ' Bessel measured this in 1838.' : ''}`;
    if (Math.abs(ly - 11.4) < 0.5 && t.goal === 'bessel') t.done();
  };
  const s = slider('Distance to the star', { min: 2, max: 100, scale: 'log', step: 0.1, value: ly, show: (v) => `${sig(v, 3)} light-years`, onInput: (v) => { ly = v; paint(); }, color: 'light' });
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'A star 2 light-years away would swing back and forth by 3.3 seconds of arc in six months. Move it twice as far away. What happens to the swing? Guess first.',
    options: ['It halves', 'It drops to a quarter', 'It stays the same'],
    answer: 0,
    sliders: [s],
    after: (guess) => {
      paint();
      f.readout.textContent = `${guess === 0 ? 'Yes: it halves. ' : 'It halves: the angle shrinks in step with distance. '}${f.readout.textContent} Now find Bessel’s star, 61 Cygni, at 11.4 light-years.`;
    },
  });
  return f.node;
});

// ---- Bradley's aberration: running through starlight --------------------------------------------

/** The Earth's speed round the Sun, km a second. */
const EARTH_KMS = 29.8;
/** The tilt Bradley measured, arcseconds. */
export const BRADLEY = 20.5;
/** The telescope's tilt, arcseconds, if light is `ratio` times as fast as the Earth. */
export const tilt = (ratio: number) => (Math.atan(1 / ratio) * 180 * 3600) / Math.PI;

// What it is for: working out light's speed from a tilt: the faster light is
// than the Earth, the less a telescope must lean to keep the light in its tube.
export const aberrationFigure = figure(['speed'], (_ctx, t) => {
  const H = 290;
  const f = LOOK.frame(W, H, 7, LOOK.dusk);
  const g = svg('g');
  const [x, top, L] = [112, 56, 156];
  const [cx, cy, PER] = [302, 140, 2.2];
  f.svg.append(
    sky(W, H, 7, 16), svg('clipPath', { id: 'tube-room' }, svg('rect', { x: 0, y: 34, width: 204, height: H - 34 })),
    LOOK.cream(14, 24, 'A telescope, carried right', { as: 'title' }), LOOK.cream(386, 24, 'A star’s year', { as: 'title', anchor: 'end' }),
    line(14, 226, 190, 226, LOOK.lit(COL.earth), 3),
    line(14, 246, 60, 246, INKS.cream, 1.6), tip(66, 246, 0, INKS.cream), LOOK.cream(74, 250, 'the Earth moves'),
    svg('circle', { cx, cy, r: BRADLEY * PER, fill: 'none', stroke: INKS.cream, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }),
    line(286, 246, 304, 246, INKS.cream, 1.4, { 'stroke-dasharray': '5 4' }), LOOK.cream(310, 250, 'Bradley’s'), LOOK.pale(386, 266, `radius ${BRADLEY}″`, { anchor: 'end' }), g,
  );
  /** log10 of light's speed over the Earth's. */
  let lg = 0.3;
  const paint = () => {
    const ratio = 10 ** lg;
    const arcsec = tilt(ratio);
    const say = arcsec >= 3600 ? `${(arcsec / 3600).toFixed(1)}°` : `${arcsec >= 100 ? Math.round(arcsec).toLocaleString('en-US') : arcsec.toFixed(1)}″`;
    // The telescope at three moments as it moves right, and one packet of light falling straight down through it.
    const drift = L / ratio;
    const lean = (tilt(ratio) / 3600 * Math.PI) / 180;
    const [wx, wy] = [9 * Math.cos(lean), 9 * Math.sin(lean)];
    const tube = (k: number) => {
      const [tx, bx] = [x + (drift * k) / 2, x - drift + (drift * k) / 2];
      const on = k === 2;
      return [
        svg('path', { d: `M${tx - wx},${top - wy}L${bx - wx},${top + L - wy}L${bx + wx},${top + L + wy}L${tx + wx},${top + wy}`, fill: INKS.pale, 'fill-opacity': on ? 0.2 : 0.06, stroke: INKS.cream, 'stroke-width': on ? 1.8 : 1, opacity: on ? 1 : 0.5 }),
        svg('ellipse', { cx: tx, cy: top, rx: 9, ry: 2.6, transform: `rotate(${(lean * 180) / Math.PI} ${tx} ${top})`, fill: 'none', stroke: INKS.cream, 'stroke-width': on ? 1.8 : 1, opacity: on ? 1 : 0.5 }),
      ];
    };
    const light = [0, 1, 2].flatMap((k) => [10, 6].map((r) => svg('circle', { cx: x, cy: top + (L * k) / 2, r, fill: GOLD, opacity: r === 6 ? (k === 2 ? 1 : 0.65) : 0.2 })));
    const r = Math.min(76, arcsec * PER);
    const off = arcsec * PER > 76;
    redraw(g,
      svg('g', { 'clip-path': 'url(#tube-room)' },
        ...[0, 1, 2].flatMap(tube), line(x, 36, x, top + L + 14, GOLD, 1.4, { 'stroke-dasharray': '3 4' }),
        ...(arcsec > 3600 ? [wedge(x, top + L, 60, 0, (lean * 180) / Math.PI, GOLD, 0.35)] : []), ...light),
      LOOK.cream(14, 52, 'starlight', { color: GOLD }), LOOK.cream(14, 67, 'falls', { color: GOLD }),
      LOOK.cream(14, 274, `it must lean ${say}`, { color: GOLD }),
      svg('circle', { cx, cy, r, fill: GOLD, 'fill-opacity': 0.08, stroke: GOLD, 'stroke-width': off ? 1.4 : 2.4, ...(off ? { opacity: 0.6 } : {}) }),
      svg('circle', { cx, cy, r: 2.6, fill: INKS.cream }),
      LOOK.cream(cx, 47, off ? `radius ${say}, off the scale` : `radius ${say}`, { anchor: 'middle', color: GOLD }),
    );
    const kms = ratio * EARTH_KMS;
    const near = Math.abs(arcsec - BRADLEY) < 0.6;
    const fmt = (v: number) => (v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(1));
    f.readout.textContent = `If light is ${fmt(ratio)} times as fast as the Earth (${fmt(kms)} km a second), the telescope must lean ${arcsec >= 3600 ? `${(arcsec / 3600).toFixed(1)}°` : `${arcsec.toFixed(1)}″`} into the motion, and every star swings round a circle of that radius each year. ${near ? `That matches Bradley. Light from the Sun would take ${Math.round((1.496e8 / kms) / 60)} minutes ${Math.round((1.496e8 / kms) % 60)} seconds to reach us.` : arcsec > BRADLEY ? 'Too slow: the circle is bigger than Bradley’s.' : 'Too fast: the circle is smaller than Bradley’s.'}`;
    if (near && t.goal === 'speed') t.done();
  };
  const s = slider('Speed of light, compared with the Earth', 0.3, 5, 0.005, lg, (v) => `${fmt10(v)} times`, (v) => { lg = v; paint(); }, 'light');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'Bradley found every star swinging once a year round a little circle, 20.5 seconds of arc from its middle. Roughly how many times faster than the Earth must light be? Guess first.',
    options: ['About 100 times', 'About 10,000 times', 'About a million times'],
    answer: 1, reveal: 'done',
    sliders: [s],
    after: (guess) => {
      paint();
      f.readout.textContent = `You guessed ${['about 100', 'about 10,000', 'about a million'][guess]} times. Set light’s speed until the star’s yearly circle matches Bradley’s.`;
    },
  });
  return f.node;
});

const fmt10 = (lg: number) => {
  const v = 10 ** lg;
  return v >= 100 ? (Math.round(v / 10 ** Math.floor(Math.log10(v) - 1)) * 10 ** Math.floor(Math.log10(v) - 1)).toLocaleString('en-US') : v.toFixed(v < 10 ? 1 : 0);
};
