// Lesson 5, How far are the stars?: a near star shifts against far ones as
// the Earth goes round the Sun, by an angle that shrinks with distance.

import { svg } from 'didactics/dom';
import { line, redraw, small } from 'didactics/draw';
import { COL, figure, frame, guessFirst, sig, slider } from './kit';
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

export const aberrationFigure = figure(['speed'], (_ctx, t) => {
  const H = 260;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  /** log10 of light's speed over the Earth's. */
  let lg = 0.3;
  const paint = () => {
    const ratio = 10 ** lg;
    const arcsec = tilt(ratio);
    const parts: SVGElement[] = [svg('rect', { width: W, height: H, fill: COL.sky })];
    // Strobe: the telescope at three moments as it moves right, and one packet of light falling straight down through it.
    const L = 150;
    const top = 50;
    const bottom = top + L;
    const drift = L / ratio; // how far the Earth moves while light falls the tube's length
    const xl = 150; // where the light falls
    for (let k = 0; k <= 2; k++) {
      const moved = (drift * k) / 2;
      const op = k === 2 ? 1 : 0.35;
      // The tube at this moment, its top leaning forward into the motion; the light on its axis.
      parts.push(svg('line', { x1: xl + moved, y1: top, x2: xl - drift + moved, y2: bottom, stroke: '#cfd6ea', 'stroke-width': 12, 'stroke-linecap': 'round', opacity: op * 0.5 }));
      parts.push(svg('circle', { cx: xl, cy: top + (L * k) / 2, r: 4, fill: COL.light, opacity: op }));
    }
    const x0 = xl - drift;
    parts.push(
      line(x0 + drift, 20, x0 + drift, bottom + 20, COL.light, 1, { 'stroke-dasharray': '2 4' }),
      small(xl - 6, 30, 'starlight falls straight down', { fill: COL.light, anchor: 'end' }),
      svg('path', { d: `M${x0 + drift + 30},${bottom + 26}h50l-6,-4m6,4l-6,4`, fill: 'none', stroke: '#fff', 'stroke-width': 1.5 }),
      small(x0 + drift + 30, bottom + 42, 'the Earth moves', { fill: '#fff' }),
    );
    // The star's little yearly circle, to scale in arcseconds, against Bradley's.
    const ccx = 320;
    const ccy = 120;
    const PER = 2.2; // px per arcsecond
    const r = Math.min(70, arcsec * PER);
    parts.push(
      svg('circle', { cx: ccx, cy: ccy, r: BRADLEY * PER, fill: 'none', stroke: '#fff', 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0.7 }),
      svg('circle', { cx: ccx, cy: ccy, r, fill: 'none', stroke: COL.light, 'stroke-width': 2 }),
      svg('circle', { cx: ccx, cy: ccy, r: 2, fill: '#fff' }),
      ...(arcsec * PER > 70 ? [small(ccx, ccy - 76, `radius ${arcsec >= 3600 ? `${(arcsec / 3600).toFixed(1)}°` : `${Math.round(arcsec)}″`}: off the scale`, { anchor: 'middle', fill: COL.light })] : []),
      small(ccx, ccy + 88, `dashed: Bradley’s, radius ${BRADLEY}″`, { anchor: 'middle', fill: '#fff' }),
      small(ccx, 18, 'A star’s path over a year', { anchor: 'middle', fill: '#fff', bold: true }),
    );
    redraw(g, ...parts);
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
