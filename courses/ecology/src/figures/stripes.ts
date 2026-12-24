// Branch T1, Stripes on the rocks: a month of mixed tides like the Salish
// Sea's, built from five tidal rhythms, and how long each height on the rock
// spends out of water.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { block, deep, path, rule, spot, thread } from './chart';
import { COL, figure, slider } from './kit';
import { LOOK } from './look';
import { shape } from './shapes';

const W = 400;

/** Five main tidal rhythms: period in hours, size in metres and a starting phase. Sizes roughly as at Port Townsend. */
export const RHYTHMS = [
  { name: 'M2', hours: 12.42, m: 0.75, phase: 0 },
  { name: 'S2', hours: 12.0, m: 0.2, phase: 0.6 },
  { name: 'N2', hours: 12.66, m: 0.15, phase: 1.9 },
  { name: 'K1', hours: 23.93, m: 0.75, phase: 0.3 },
  { name: 'O1', hours: 25.82, m: 0.42, phase: 2.4 },
] as const;

/** Mean water level above the lowest normal low tide, m. */
export const MEAN = 1.4;

/** Tide height at `h` hours into the month, metres above the lowest normal low tide. */
export const tide = (h: number) => MEAN + RHYTHMS.reduce((s, r) => s + r.m * Math.cos((2 * Math.PI * h) / r.hours + r.phase), 0);

const HOURS = 30 * 24;
const STEP = 0.25;
const series = Array.from({ length: HOURS / STEP }, (_, i) => tide(i * STEP));

/** Share of a month a point at `height` spends out of the water. */
export const dryShare = (height: number) => series.filter((v) => v < height).length / series.length;

/** The bands on a sheltered Salish Sea rock, roughly, by height above the lowest normal low tide. */
export const BANDS = [
  { name: 'Black lichen and periwinkles', from: 2.8, to: 4, color: '#2b2b2b' },
  { name: 'Acorn barnacles', from: 2.0, to: 2.8, color: '#d8d0bc' },
  { name: 'Mussels and rockweed', from: 1.0, to: 2.0, color: '#4a4f6a' },
  { name: 'Sea stars, anemones and red algae', from: 0, to: 1.0, color: '#b0506a' },
  { name: 'Kelp, surfgrass and coralline algae', from: -1, to: 0, color: '#6e7f2e' },
] as const;

export const bandAt = (h: number) => BANDS.findIndex((b) => h >= b.from && h < b.to);

/** What grows in a band, as marks of its own kind across a box. */
function growth(i: number, x: number, y: number, w: number, h: number): SVGElement[] {
  const rng = makeRng(i * 17 + 3);
  const many = (n: number, draw: (px: number, py: number) => SVGElement) => Array.from({ length: n }, () => draw(x + 4 + rng() * (w - 8), y + 4 + rng() * (h - 8)));
  if (i === 0) return many(60, (px, py) => spot(px, py, 0.9 + rng() * 1.8, '#1d201d', { opacity: 0.85 }));
  if (i === 1) return many(46, (px, py) => svg('circle', { cx: px, cy: py, r: 2.6, fill: '#f4efdd', stroke: '#8b826c', 'stroke-width': 1.2 }));
  if (i === 2) return many(58, (px, py) => svg('ellipse', { cx: px, cy: py, rx: 4.4, ry: 2.2, fill: rng() < 0.7 ? '#2d3857' : '#767a30', transform: `rotate(${Math.round(rng() * 180)} ${px.toFixed(1)} ${py.toFixed(1)})` }));
  if (i === 3) return [...many(26, (px, py) => spot(px, py, 2.4, rng() < 0.5 ? '#a13c57' : '#6fae86')), ...[[0.28, 0.4], [0.7, 0.6]].map(([a, b]) => shape('star', x + a * w, y + b * h, 21, '#d5702b'))];
  return many(22, (px, py) => thread([[px, py + 5], [px + 3, py], [px + 8, py - 5]], rng() < 0.75 ? '#6f7f26' : '#d98ba6', 3));
}

/**
 * What the reader should be able to work out: a band on the rock is a share
 * of the month spent dry, so a little height makes a great difference. The
 * rock and the tides stand on one scale; the marker's line cuts the tides,
 * and every hour it stands above the water is tinted.
 */
export const tideFigure = figure(['zones'], (_ctx, t) => {
  const f = LOOK.frame(W, 278, 4);
  const [still, g] = [svg('g'), svg('g')];
  f.svg.append(still, g);
  const { ink, soft } = LOOK;
  let height = 2.5;
  const seen = new Set<number>();
  // Height scale shared by the rock and the tide chart.
  const Y = (m: number) => 218 - ((m + 1) / 5) * 184;
  const [x0, w] = [126, 260];
  const X = (i: number) => x0 + (i / series.length) * w;
  still.append(
    path(`M36,${Y(4)} H100 q6,20 1,46 q7,40 0,80 q5,30 -1,58 H36 Z`, COL.rock),
    ...BANDS.flatMap((b, i) => [block(36, Y(b.to), 64, Y(b.from) - Y(b.to), b.color, { opacity: 0.34 }), ...growth(i, 36, Y(b.to), 64, Y(b.from) - Y(b.to))]),
    ...[-1, 0, 1, 2, 3, 4].map((m) => soft(31, Y(m) + 4, `${m < 0 ? '−' : ''}${Math.abs(m)} m`, { anchor: 'end' })),
    ink(36, 22, 'The rock'), ink(x0, 22, 'A month of tides'),
    block(x0, Y(4), w, Y(-1) - Y(4), '#ffffff', { opacity: 0.4 }),
    path(`M${x0},${Y(-1)} L${series.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' L')} L${x0 + w},${Y(-1)} Z`, COL.water, { opacity: 0.38 }),
    thread(series.map((v, i) => [X(i), Y(v)] as const), COL.sea, 1),
    rule(x0, Y(-1), x0 + w, Y(-1), LOOK.color.ink, 1.3),
    soft(x0 + w, 236, '30 days', { anchor: 'end' }),
  );
  const paint = () => {
    const b = bandAt(height);
    const dry = dryShare(height);
    const share = dry < 1 && dry > 0.995 ? 'over 99%' : dry > 0 && dry < 0.005 ? 'under 1%' : `${Math.round(dry * 100)}%`;
    // Hours in the air, as one shape between the marker's line and the water.
    let bared = '';
    series.forEach((v, i) => { if (v < height) bared += `M${X(i).toFixed(1)},${Y(height).toFixed(1)}V${Y(v).toFixed(1)}`; });
    redraw(g,
      svg('path', { d: bared, stroke: COL.heat, 'stroke-width': 0.6, 'stroke-opacity': 0.5 }),
      rule(36, Y(height), x0 + w, Y(height), COL.heat, 1.8),
      spot(68, Y(height), 6, COL.heat, { stroke: '#ffffff', 'stroke-width': 1.6 }),
      ink(8, 260, `${share} of the month dry`, { color: deep(COL.heat) }),
      block(x0 + 40, 249, w - 40, 14, COL.water, { opacity: 0.5 }), block(x0 + 40, 249, (w - 40) * dry, 14, COL.heat, { opacity: 0.85 }),
    );
    if (b >= 0) seen.add(b);
    f.readout.textContent = `${Math.abs(height).toFixed(1)} m ${height < -0.05 ? 'below' : 'above'} the lowest normal low tide: out of the water ${share} of the month. ${b >= 0 ? `This is the band of ${BANDS[b].name.toLowerCase()}.` : ''} ${dry === 1 ? 'No tide this month reaches it: only spray wets it.' : dry === 0 ? 'No tide this month bares it.' : dry > 0.85 ? 'Wet only at the highest tides and in spray.' : dry < 0.03 ? 'Bared only at the lowest tides of the month.' : ''}`;
    if (seen.size >= 4) t.done();
  };
  const hs = slider('Height on the rock', -0.9, 3.9, 0.1, height, (v) => `${v < -0.05 ? '−' : ''}${Math.abs(v).toFixed(1)} m`, (v) => { height = v; paint(); }, 'heat');
  f.controls.append(hs.node);
  paint();
  return f.node;
});
