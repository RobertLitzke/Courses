// Newton's picture of the unequal tide, painted: the Earth seen from the side,
// turning under two bulges of water that lean with the Moon. Seattle's circle
// of latitude is ruled across it. The depth of water where that circle meets
// each bulge is marked 1 and 2, and the same two marks stand on the chart of
// Seattle's water below.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { GlobePainter, globeView, xyz } from 'didactics/globe';
import { axes } from '../../../../models/diagram-art/src/axes';
import { fade, glow, ramp, trace } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx, type Stage } from '../../../../models/diagram-art/src/stage';
import coast from '../data/land.json';
import { equilibrium, SEATTLE_LAT, twoHighs } from './inequality-model';
import { figure, player, slider } from './kit';
import { INK, LOOK, NIGHT, type Pt } from './look';
import { rule, run } from './pieces';

const [W, H] = [400, 366];
const RAD = Math.PI / 180;
const LAND = coast.rings.map((ring) => ring.map(([lo, la]) => xyz(lo, la)));
const SEATTLE_LON = -122.3;
/** The Earth in the drawing, how far off the Moon is drawn, and where the chart's ground starts. */
const [CX, CY, R, FAR, BED] = [142, 124, 70, 212, 238];
/** A lunar day: the hours for the Earth to turn back under the Moon. */
const LUNAR = 24.84;

/** How deep the water is drawn at an angle round the Earth: 10 units at the thin waist, 40 at the top of a bulge. */
const depthAt = (a: number, dec: number) => 10 + 30 * Math.cos((a - dec) * RAD) ** 2;

const ringAt = (out: (a: number) => number): Pt[] => {
  const pts: Pt[] = [];
  for (let a = 0; a <= 360; a += 3) pts.push([CX + out(a) * Math.cos(a * RAD), CY - out(a) * Math.sin(a * RAD)]);
  return pts;
};
const moonAt = (dec: number): Pt => [CX + FAR * Math.cos(dec * RAD), CY - FAR * Math.sin(dec * RAD)];

function ground(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, BED, [[0, '#08293a'], [1, '#0f4657']]);
  c.fillRect(0, 0, W, BED);
  c.fillStyle = ramp(c, 0, BED, 0, H, [[0, '#0a3140'], [1, '#062029']]);
  c.fillRect(0, BED, W, H - BED);
  c.fillStyle = fade(INK.cream, 0.35);
  c.fillRect(0, BED, W, 1);
}

function scene(c: Ctx, art: Stage, dec: number, hour: number) {
  art.still(c, 'ground', ground);
  // The water, in flat washes: one for the waist, then one for each third of a bulge's height.
  [[40, '#4fb3bf'], [30, '#3797a8'], [20, '#27798d'], [10, '#1b5d72']].forEach(([top, fill]) => {
    trace(c, ringAt((a) => R + Math.min(top as number, depthAt(a, dec))));
    c.fillStyle = fill as string;
    c.fill();
  });
  trace(c, ringAt((a) => R + depthAt(a, dec)));
  c.strokeStyle = '#d6f1ee';
  c.lineWidth = 2;
  c.stroke();
  // The Earth, turning east under it: at hour 0 Seattle is at the right, under the Moon.
  const g = new GlobePainter(c, globeView({ cx: CX, cy: CY, r: R, lon: SEATTLE_LON - (hour / LUNAR) * 360 - 90, lat: 0 }));
  g.disc('#123f55');
  g.rings(LAND, { fill: '#a9bda2', stroke: '#e3ecd8', width: 0.6 });
  g.graticule(30, { stroke: '#eaf5ee', width: 0.5, alpha: 0.2 });
  c.save();
  c.beginPath();
  c.arc(CX, CY, R, 0, 7);
  c.clip();
  const round = c.createRadialGradient(CX - 14, CY - 20, R * 0.3, CX, CY, R);
  round.addColorStop(0, 'rgba(4, 24, 34, 0)');
  round.addColorStop(1, 'rgba(4, 24, 34, 0.5)');
  c.fillStyle = round;
  c.fillRect(CX - R, CY - R, 2 * R, 2 * R);
  c.restore();
  g.limb({ stroke: '#f0f7ec', width: 1.2 });
  const [mx, my] = moonAt(dec);
  glow(c, mx, my, 40, NIGHT.moon, 0.3);
  c.fillStyle = '#d9d0ee';
  c.beginPath();
  c.arc(mx, my, 13, 0, 7);
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = 'rgba(92, 74, 142, 0.32)';
  for (const [x, y, r] of [[-4, -4, 4.6], [4, -1, 3.4], [-2, 5, 3], [6, 6, 2.2]]) {
    c.beginPath();
    c.arc(mx + x, my + y, r, 0, 7);
    c.fill();
  }
  c.restore();
}

export const tiltFigure = figure(['tilted'], (ctx, t) => {
  let dec = 0;
  let hour = 0; // hours of a lunar day, 0 to 24.84
  const art: Stage = stage(W, H, (c) => scene(c, art, dec, hour), 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale } = LOOK;
  const edge = { edge: 'rgba(6, 34, 46, 0.62)' };
  const lat = SEATTLE_LAT;
  const violet = NIGHT.moon;
  const mark = '#ffd9a0';
  const pc = (h: number) => `${Math.round((h + 1 / 3) * 100)}%`;
  const A = axes(LOOK, { dusk: true, x: 46, y: 274, w: 338, h: 62, across: { from: 0, to: LUNAR, marks: [[0, '0 h'], [6, '6 h'], [12, '12 h'], [18, '18 h'], [24, '24 h']] }, up: { from: -1 / 3, to: 0.96, marks: [[-1 / 3, '0%'], [2 / 3, '100%']] } });
  const paint = () => {
    const turned = (hour / LUNAR) * 360;
    const y = CY - R * Math.sin(lat * RAD);
    const half = R * Math.cos(lat * RAD);
    const front = Math.sin(turned * RAD) < 0; // the half of the day it faces us
    const here = equilibrium(lat, dec, turned);
    const curve: Pt[] = [];
    for (let h = 0; h <= LUNAR; h += 0.12) curve.push([h, equilibrium(lat, dec, (h / LUNAR) * 360)]);
    const [h1, h2] = twoHighs(lat, dec);
    const [mx, my] = moonAt(dec);
    // The water over Seattle's circle where it meets each bulge: the two high waters of the day.
    const gauge = (a: number, name: string): SVGElement[] => {
      const [u, v] = [Math.cos(a * RAD), -Math.sin(a * RAD)];
      const out = R + depthAt(a, dec);
      return [
        run([[CX + R * u, CY + R * v], [CX + out * u, CY + out * v]], mark, 4),
        cream(CX + (out + 11) * u, CY + (out + 11) * v + 4, name, { anchor: 'middle', color: mark, ...edge }),
      ];
    };
    redraw(g,
      rule(CX, CY - R - 18, CX, CY + R + 18, INK.cream, 1, { 'stroke-dasharray': '3 3', opacity: 0.7 }),
      pale(CX + 6, CY + R + 32, 'axis', edge),
      rule(CX - R, CY, CX + R, CY, INK.cream, 1, { 'stroke-dasharray': '2 3', opacity: 0.8 }),
      cream(CX - R + 10, CY + 15, 'equator', edge),
      rule(CX, CY, mx - 15 * Math.cos(dec * RAD), my + 15 * Math.sin(dec * RAD), violet, 1.4, { 'stroke-dasharray': '4 3' }),
      cream(392, my + (dec > 14 ? 31 : -21), `Moon, ${Math.abs(dec)}°${dec ? (dec > 0 ? ' N' : ' S') : ''}`, { anchor: 'end', color: violet, ...edge }),
      rule(CX - half, y, CX + half, y, mark, 1.8),
      ...gauge(lat, '1'), ...gauge(180 - lat, '2'),
      svg('circle', { cx: CX + half * Math.cos(turned * RAD), cy: y, r: 5.4, fill: front ? mark : '#0f4657', stroke: front ? '#0f4657' : mark, 'stroke-width': 1.8 }),
      cream(CX, y - 9, 'Seattle', { anchor: 'middle', ...edge }),
      pale(12, 24, 'Bulges drawn far thicker than life', edge),
      cream(12, 258, 'Water over Seattle through one turn, share of a full bulge'),
      ...A.ground, A.curve(curve, NIGHT.salt),
      rule(A.X(hour), 274, A.X(hour), 336, INK.cream, 1, { 'stroke-dasharray': '2 2' }),
      ...[[0, h1, '1'], [LUNAR / 2, h2, '2']].map(([h, v, name]) => cream(A.X(h as number) + (h ? 0 : 8), A.Y(v as number) - 9, `${name}: ${pc(v as number)}`, { anchor: h ? 'middle' : 'start', color: mark, ...edge })),
      A.dot(hour, here, mark, 5),
    );
    art.paint();
    const moon = dec === 0 ? 'The Moon is over the equator.' : `The Moon is ${Math.abs(dec)}° ${dec > 0 ? 'north' : 'south'} of the equator.`;
    const verdict = Math.abs(h1 - h2) < 0.02
      ? 'Seattle passes under both bulges at the same depth: two equal high waters.'
      : `Seattle passes under the ${h1 > h2 ? 'near' : 'far'} bulge's thick part, then the other's thin edge: high waters ${pc(Math.max(h1, h2))} and ${pc(Math.min(h1, h2))} of a full bulge.`;
    f.readout.textContent = `${moon} ${verdict}`;
    if (Math.abs(dec) >= 20 && t.goal === 'tilted') t.done();
  };
  const tilt = slider('Moon north or south', -28, 28, 1, dec, (v) => (v === 0 ? '0°' : `${Math.abs(v)}° ${v > 0 ? 'N' : 'S'}`), (v) => { dec = v; paint(); }, 'moon');
  const clock = slider('Hours', 0, LUNAR, 0.04, hour, (v) => `${v.toFixed(1)} h`, (v) => { hour = v; paint(); }, 'ink');
  const play = player(clock, ctx, { seconds: 8 });
  f.controls.append(tilt.node, play.node, clock.node);
  paint();
  return f.node;
});
