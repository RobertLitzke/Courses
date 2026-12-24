// Lesson D2, Where was the quake: how the rock moves in a P wave and in an S
// wave, and a hidden quake found from the gap between them at three stations.

import { svg } from 'didactics/dom';
import { line, polyline, redraw, type P } from 'didactics/draw';
import { segmented } from 'didactics/ui';
import { COL, figure, slider } from './kit';
import { INK, LOOK } from './look';
import { arrow } from './pieces';

const W = 400;
/** The colors of the two waves, as in the figures of waves through the Earth. */
const [PUSH, SHEAR] = [LOOK.deep(COL.pressure), LOOK.deep(COL.old)];

/** S minus P, seconds, for each km of distance: P at 6 km/s and S at 3.5 km/s. */
export const SP_PER_KM = 1 / 3.5 - 1 / 6;
const STATIONS: { name: string; x: number; y: number }[] = [
  { name: 'A', x: 40, y: 40 },
  { name: 'B', x: 270, y: 60 },
  { name: 'C', x: 130, y: 190 },
];
/** The hidden quake, km east and north of the map's corner. */
const QUAKE: P = [190, 130];
const dist = (a: P, b: { x: number; y: number }) => Math.hypot(a[0] - b.x, a[1] - b.y);

// What it is for: working out where a quake was from the gap between P and S at
// three stations, because the gap is a distance.
export const epicentreFigure = figure(['found'], (_ctx, t) => {
  const H = 250;
  const f = LOOK.frame(W, H, 4);
  f.svg.setAttribute('aria-label', 'Left, a map with three stations and a red marker for your guess. Right, the three stations’ records of one earthquake: the P wave at the left edge, the stronger S wave later, and a red dashed line where S would arrive if the quake were at your marker.');
  const g = svg('g');
  const clip = 'epi-map';
  f.svg.append(svg('defs', {}, svg('clipPath', { id: clip }, svg('rect', { x: 10, y: 54, width: 222, height: 155.4 }))), g);
  let trial: P = [150, 100];
  let circles = false;
  const K = 0.74;
  const [LEFT, FOOT] = [10, 54 + 210 * K];
  const MX = (km: number) => LEFT + km * K;
  const MY = (km: number) => FOOT - km * K;
  const RED = LOOK.deep(COL.heat);
  const paint = () => {
    const parts: SVGElement[] = [
      LOOK.ink(10, 24, 'The map', { as: 'title' }), LOOK.soft(10, 44, 'your spot in red'),
      svg('rect', { x: LEFT, y: MY(210), width: 300 * K, height: 210 * K, fill: '#e4dcc6' }),
    ];
    for (let km = 50; km < 300; km += 50) parts.push(line(MX(km), MY(0), MX(km), MY(210), '#fffaf0', 0.8));
    for (let km = 50; km < 210; km += 50) parts.push(line(MX(0), MY(km), MX(300), MY(km), '#fffaf0', 0.8));
    parts.push(line(MX(0), FOOT + 12, MX(100), FOOT + 12, INK, 1.6), line(MX(0), FOOT + 8, MX(0), FOOT + 16, INK, 1.6), line(MX(100), FOOT + 8, MX(100), FOOT + 16, INK, 1.6), LOOK.soft(MX(100) + 8, FOOT + 16, '100 km'));
    const rings = svg('g', { 'clip-path': `url(#${clip})` });
    if (circles) for (const s of STATIONS) rings.append(svg('circle', { cx: MX(s.x), cy: MY(s.y), r: dist(QUAKE, s) * K, fill: 'none', stroke: SHEAR, 'stroke-width': 1.6 }));
    parts.push(rings);
    for (const s of STATIONS) parts.push(svg('polygon', { points: `${MX(s.x)},${MY(s.y) - 9} ${MX(s.x) - 8},${MY(s.y) + 5} ${MX(s.x) + 8},${MY(s.y) + 5}`, fill: PUSH, stroke: '#fffaf0', 'stroke-width': 1.2 }), LOOK.ink(MX(s.x) + (s.x > 250 ? -11 : 11), MY(s.y) + 5, s.name, { as: 'title', anchor: s.x > 250 ? 'end' : 'start', color: PUSH, edge: '#e4dcc6' }));
    const [tx, ty] = [MX(trial[0]), MY(trial[1])];
    const cross = `M${tx - 13},${ty}h26M${tx},${ty - 13}v26`;
    parts.push(svg('path', { d: cross, stroke: '#fffaf0', 'stroke-width': 4 }), svg('path', { d: cross, stroke: RED, 'stroke-width': 1.8 }), svg('circle', { cx: tx, cy: ty, r: 7, fill: 'none', stroke: RED, 'stroke-width': 2.6 }));
    // The records: P at the left edge of each strip, the recorded S, and where S would be from the trial spot.
    const X0 = 252;
    const X1 = 390;
    const ts = (sec: number) => X0 + (sec / 40) * (X1 - X0);
    STATIONS.forEach((s, k) => {
      const y = 50 + k * 80;
      const real = dist(QUAKE, s) * SP_PER_KM;
      const mine = Math.min(40, dist(trial, s) * SP_PER_KM);
      const trace: P[] = [];
      for (let x = X0; x <= X1; x += 0.7) {
        const sec = ((x - X0) / (X1 - X0)) * 40;
        const pAmp = 5 * Math.exp(-sec / 6);
        const sAmp = sec >= real ? 15 * Math.exp(-(sec - real) / 5) : 0;
        trace.push([x, y + Math.sin(sec * 9) * pAmp + Math.sin(sec * 4.3) * sAmp]);
      }
      const near = Math.abs(ts(mine) - ts(real)) < 24;
      parts.push(
        svg('rect', { x: X0 - 4, y: y - 17, width: X1 - X0 + 8, height: 34, fill: '#ffffff', opacity: 0.5 }),
        LOOK.ink(X0 - 4, y - 23, `Station ${s.name}`, { color: PUSH }), LOOK.soft(X1 + 4, y - 23, `gap ${real.toFixed(1)} s`, { anchor: 'end', color: INK }),
        polyline(trace, INK, 1.1),
        LOOK.ink(ts(0) - 4, y + 31, 'P', { color: PUSH }), LOOK.ink(ts(real), y + 31, 'S', { anchor: 'middle', color: SHEAR }),
        line(ts(mine), y - 19, ts(mine), y + 20, '#fffaf0', 4.4), line(ts(mine), y - 19, ts(mine), y + 20, RED, 2.2, { 'stroke-dasharray': '4 3' }),
        near ? svg('g') : LOOK.soft(Math.min(X1 - 12, Math.max(ts(0) + 24, ts(mine))), y + 31, 'yours', { anchor: 'middle', color: RED }),
      );
    });
    redraw(g, ...parts);
    const off = Math.hypot(trial[0] - QUAKE[0], trial[1] - QUAKE[1]);
    const found = off < 10;
    f.readout.textContent = found
      ? `Found: all three gaps match. The quake was ${Math.round(dist(QUAKE, STATIONS[0]))} km from A, ${Math.round(dist(QUAKE, STATIONS[1]))} km from B and ${Math.round(dist(QUAKE, STATIONS[2]))} km from C, about 8 km for every second of gap.`
      : `From your spot, S would arrive ${STATIONS.map((s) => `${(dist(trial, s) * SP_PER_KM).toFixed(1)} s`).join(', ')} after P at A, B and C. The records say ${STATIONS.map((s) => `${(dist(QUAKE, s) * SP_PER_KM).toFixed(1)} s`).join(', ')}. A gap too long means you are too far from that station.`;
    if (found && t.goal === 'found') t.done();
  };
  const sx = slider('East', 0, 300, 2, trial[0], (v) => `${v} km`, (v) => { trial = [v, trial[1]]; paint(); }, 'heat');
  const sy = slider('North', 0, 210, 2, trial[1], (v) => `${v} km`, (v) => { trial = [trial[0], v]; paint(); }, 'heat');
  const sc = segmented([{ value: 'off', label: 'No circles' }, { value: 'on', label: 'Distance circles' }] as const, 'off', (v) => { circles = v === 'on'; paint(); });
  f.controls.append(sx.node, sy.node, sc);
  paint();
  return f.node;
});

const LEN = 34;
/** A block of rock as a net of lines, moved by a wave: `dx` and `dy` push each point. */
function net(y0: number, color: string, dx: (x: number) => number, dy: (x: number) => number): SVGElement[] {
  const [x0, x1, h] = [14, 330, 54];
  const at = (x: number, k: number): P => [x + dx(x), y0 + (k * h) / 4 + dy(x)];
  const out: SVGElement[] = [];
  const xs = Array.from({ length: LEN + 1 }, (_, i) => x0 + (i * (x1 - x0)) / LEN);
  out.push(svg('polygon', { points: [...xs.map((x) => at(x, 0)), ...xs.slice().reverse().map((x) => at(x, 4))].map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '), fill: '#dccfb4' }));
  for (const x of xs) out.push(line(...at(x, 0), ...at(x, 4), color, 1.5));
  for (let k = 0; k <= 4; k++) out.push(polyline(xs.map((x) => at(x, k)), color, k % 4 ? 0.8 : 1.5));
  return out;
}

/**
 * A still: the same block of rock with a P wave and with an S wave passing
 * through it. It is for seeing that P moves rock along its path and S across it.
 */
export const wavesStill = () => {
  const { node, svg: s } = LOOK.still(W, 262);
  const ph = (x: number) => ((x - 14) / 316) * Math.PI * 4;
  const both = (x: number, y: number, up: boolean, color: string) => (up ? [arrow(x, y, x, y - 17, color, 2.2), arrow(x, y, x, y + 17, color, 2.2)] : [arrow(x, y, x - 17, y, color, 2.2), arrow(x, y, x + 17, y, color, 2.2)]);
  s.append(
    LOOK.ink(12, 24, 'P wave', { as: 'title', color: PUSH }), LOOK.ink(72, 24, 'rock is squeezed and stretched along the path'),
    ...net(38, PUSH, (x) => 7.5 * Math.sin(ph(x)), () => 0),
    LOOK.soft(93, 109, 'squeezed', { anchor: 'middle', color: INK }), LOOK.soft(172, 109, 'stretched', { anchor: 'middle', color: INK }), LOOK.soft(251, 109, 'squeezed', { anchor: 'middle', color: INK }),
    ...both(366, 64, false, PUSH), LOOK.soft(366, 90, 'moves', { anchor: 'middle' }), LOOK.soft(366, 104, 'this way', { anchor: 'middle' }),
    line(12, 126, W - 12, 126, INK, 0.8, { opacity: 0.3 }),
    LOOK.ink(12, 150, 'S wave', { as: 'title', color: SHEAR }), LOOK.ink(72, 150, 'rock is shaken across the path'),
    ...net(172, SHEAR, () => 0, (x) => 9 * Math.sin(ph(x))),
    ...both(366, 192, true, SHEAR), LOOK.soft(366, 226, 'moves', { anchor: 'middle' }), LOOK.soft(366, 240, 'this way', { anchor: 'middle' }),
    LOOK.ink(14, 254, 'both waves travel'), arrow(130, 250, 208, 250, INK, 2.6),
  );
  s.setAttribute('aria-label', 'The same block of rock, drawn as a net, twice. In the P wave its lines bunch up and spread out along the way the wave travels. In the S wave they shift up and down, across the way it travels.');
  return { node };
};
