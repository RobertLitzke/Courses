// Lesson 10, Stripes on the seafloor: a spreading ridge as a tape recorder.
// New crust at the axis takes the field's direction as it cools; spreading
// carries it away on both sides; the field flips on the timescale below.

import { svg } from 'didactics/dom';
import { line, polyline, redraw, type P } from 'didactics/draw';
import { COL, figure, player, slider } from './kit';
import { bed, INK, LOOK, SOFT } from './look';
import { arrow, FILL } from './pieces';

const W = 400;

/** Normal-polarity intervals of the last 5.5 million years, Ma (after Gradstein and others, 2012). */
export const NORMAL: [number, number][] = [
  [0, 0.78], [0.99, 1.07], [1.78, 1.95], [2.58, 3.03], [3.12, 3.21], [3.33, 3.6],
  [4.19, 4.3], [4.49, 4.63], [4.8, 4.9], [5.0, 5.24],
];
export const normalAt = (ma: number) => NORMAL.some(([a, b]) => ma >= a && ma < b);

/** Half-rate of spreading of the Juan de Fuca Ridge, cm a year, roughly. */
const TRUE_RATE = 2.9;
const SPAN = 150; // km each side
const DX = 1; // km

/** Magnetisation along the profile, +1 or -1 (0 where there is no crust yet). */
function crust(rate: number, myr: number): number[] {
  const out: number[] = [];
  const kmPerMyr = rate * 10;
  for (let x = -SPAN; x <= SPAN; x += DX) {
    const age = Math.abs(x) / kmPerMyr;
    if (age > myr) out.push(0);
    else out.push(normalAt(5 - myr + age) ? 1 : -1);
  }
  return out;
}

/** What a ship's magnetometer reads: the stripes blurred by the 2.5 km of water and crust between. */
function anomaly(m: number[]): number[] {
  const h = 4;
  const kernel: number[] = [];
  for (let k = -15; k <= 15; k++) kernel.push(Math.exp(-((k * DX) ** 2) / (2 * h * h)));
  const sum = kernel.reduce((a, b) => a + b, 0);
  return m.map((_, i) => kernel.reduce((acc, w, k) => acc + w * (m[i + k - 15] ?? 0), 0) / sum);
}

// The ship's profile: the true rate, with a little noise.
const SURVEY = anomaly(crust(TRUE_RATE, 5)).map((v, i) => v + 0.08 * Math.sin(i * 0.31) * Math.cos(i * 0.13));

// What it is for: working out how fast a ridge spreads by stretching the known
// flips of the field until the bands match a ship's survey.
export const ridgeFigure = figure(['matched'], (ctx, t) => {
  const H = 300;
  const f = LOOK.frame(W, H, 4);
  f.svg.setAttribute('aria-label', 'Top, the magnetic field a ship measures across a ridge: a dotted survey line and the red line of your ridge. Middle, the sea floor in section, with dark and pale bands spreading out from the ridge on both sides. Bottom, the directions of the field through the last 5.5 million years.');
  const g = svg('g');
  f.svg.append(g);
  let rate = 6;
  let myr = 5;
  const X = (km: number) => 200 + (km / SPAN) * 188;
  const [DARK, PALE] = [COL.oceanCrust, '#efe6d3'];
  const RED = LOOK.deep(COL.heat);
  const band = (x0: number, x1: number, y: number, h: number, up: boolean) => svg('rect', { x: x0.toFixed(1), y, width: (x1 - x0 + 0.3).toFixed(1), height: h, fill: up ? DARK : PALE });
  const paint = () => {
    const m = crust(rate, myr);
    const a = anomaly(m);
    const MID = 74;
    const prof = (v: number[]): P[] => v.map((val, i) => [X(-SPAN + i * DX), MID - val * 27]);
    const [SEA, FLOOR, DEEP] = [130, 150, 176];
    const stripes: SVGElement[] = [];
    let start = 0;
    for (let i = 1; i <= m.length; i++) {
      if (i === m.length || m[i] !== m[start]) {
        if (m[start] !== 0) stripes.push(band(X(-SPAN + start * DX), X(-SPAN + i * DX), FLOOR, DEEP - FLOOR, m[start] > 0));
        start = i;
      }
    }
    const spread = 10 + rate * 5;
    // The timescale, youngest at the left.
    const TX = (ma: number) => 12 + (ma / 5.5) * 376;
    const TY = 254;
    redraw(g,
      LOOK.ink(12, 22, 'The field a ship measures', { as: 'title' }),
      svg('rect', { x: X(-SPAN), y: MID - 34, width: X(SPAN) - X(-SPAN), height: 68, fill: '#ffffff', opacity: 0.45 }),
      line(X(-SPAN), MID, X(SPAN), MID, INK, 0.8, { opacity: 0.35 }),
      polyline(prof(SURVEY), INK, 1.8, { 'stroke-dasharray': '1.5 3.5', 'stroke-linecap': 'round' }),
      polyline(prof(a), RED, 2.4),
      svg('path', { d: 'M216,18h18', stroke: INK, 'stroke-width': 2, 'stroke-dasharray': '1.5 3.5', 'stroke-linecap': 'round' }), LOOK.soft(240, 22, 'survey', { color: INK }),
      svg('path', { d: 'M296,18h18', stroke: RED, 'stroke-width': 2.4 }), LOOK.soft(320, 22, 'your ridge', { color: RED }),
      svg('rect', { y: SEA, width: W, height: FLOOR - SEA, fill: FILL.water }), line(0, SEA, W, SEA, LOOK.deep(COL.water), 1.2),
      svg('path', { d: `M${X(0) - 15},${SEA - 5}h30l-5,7h-20Z M${X(0) - 4},${SEA - 5}v-6h8v6Z`, fill: INK }),
      bed([[0, FLOOR], [W, FLOOR]], [[0, DEEP + 24], [W, DEEP + 24]], COL.lid, 3, 0.4),
      ...stripes, line(0, FLOOR, W, FLOOR, INK, 1.6),
      svg('path', { d: `M${X(0) - 24},${DEEP + 24}Q${X(0) - 4},${DEEP + 6} ${X(0) - 3},${FLOOR - 4}h6Q${X(0) + 4},${DEEP + 6} ${X(0) + 24},${DEEP + 24}Z`, fill: COL.heat }),
      arrow(X(0) - 34, DEEP + 12, X(0) - 34 - spread, DEEP + 12, '#fffaf0', 3), arrow(X(0) + 34, DEEP + 12, X(0) + 34 + spread, DEEP + 12, '#fffaf0', 3),
      LOOK.ink(X(0), DEEP + 40, 'ridge', { anchor: 'middle', color: RED }),
      LOOK.soft(X(-SPAN), DEEP + 40, `${SPAN} km`), LOOK.soft(X(SPAN), DEEP + 40, `${SPAN} km`, { anchor: 'end' }),
      line(0, DEEP + 24, W, DEEP + 24, INK, 0.8),
      LOOK.ink(12, TY - 8, 'the field through time'), 
      svg('rect', { x: 212, y: TY - 18, width: 14, height: 11, fill: DARK }), LOOK.soft(231, TY - 8, 'as today', { color: INK }),
      svg('rect', { x: 300, y: TY - 18, width: 14, height: 11, fill: PALE, stroke: SOFT, 'stroke-width': 0.8 }), LOOK.soft(319, TY - 8, 'reversed', { color: INK }),
      band(TX(0), TX(5.5), TY, 13, false), ...NORMAL.map(([s0, s1]) => band(TX(s0), TX(Math.min(5.5, s1)), TY, 13, true)),
      svg('rect', { x: TX(0), y: TY, width: TX(5.5) - TX(0), height: 13, fill: 'none', stroke: INK, 'stroke-width': 0.8 }),
      ...(myr < 4.95 ? [svg('path', { d: `M${TX(5 - myr)},${TY - 3}v19`, stroke: RED, 'stroke-width': 2.6 })] : []),
      ...[0, 1, 2, 3].map((ma) => LOOK.soft(Math.max(16, TX(ma)), TY + 28, `${ma}`, { anchor: 'middle' })), LOOK.soft(W - 12, TY + 28, 'million years ago', { anchor: 'end' }),
    );
    const match = myr >= 4.95 && Math.abs(rate - TRUE_RATE) <= 0.25;
    f.readout.textContent = myr < 4.95
      ? `${myr.toFixed(1)} million years of spreading at ${rate.toFixed(1)} cm a year on each side. Each band was made at the axis and carried outward; both sides are mirror images.`
      : match
        ? `At ${rate.toFixed(1)} cm a year on each side, your stripes reproduce the survey: the ridge has been spreading at about that rate for 5 million years.`
        : `At ${rate.toFixed(1)} cm a year the stripes are ${rate > TRUE_RATE ? 'too wide' : 'too narrow'} for the survey. The same flips, spread at a different rate, give the same pattern stretched or squeezed.`;
    if (match && t.goal === 'matched') t.done();
  };
  const time = slider('Time spreading', 0, 5, 0.05, myr, (v) => `${v.toFixed(1)} million years`, (v) => { myr = v; paint(); }, 'old');
  const speed = slider('Spreading on each side', 1, 8, 0.05, rate, (v) => `${v.toFixed(1)} cm a year`, (v) => { rate = v; paint(); }, 'heat');
  f.controls.append(player(time, ctx).node, time.node, speed.node);
  paint();
  return f.node;
});
