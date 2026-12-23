// Star trails, the bridge's marquee: the sky from Seattle in the camera's own
// frame, the shutter open as long as the reader likes. What the reader should
// work out: every star draws an arc of the same angle in the same time, round
// one point, so which way you point decides the shape. A playground, no guess.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { glow, trace } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { figure, frame, player, sig, slider } from './kit';
import { GOLD, INK, LAND, night } from './look';
import { SEATTLE, arcDegrees } from './trails';

const rad = (d: number) => (d * Math.PI) / 180;

/** A star's direction (east, north, up) from latitude `lat` when its declination is `dec` and hour angle `h`, degrees. */
export function horizontal(dec: number, h: number, lat = SEATTLE): [number, number, number] {
  const [d, H, p] = [rad(dec), rad(h), rad(lat)];
  return [-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.cos(H) * Math.sin(p), Math.sin(d) * Math.sin(p) + Math.cos(d) * Math.cos(H) * Math.cos(p)];
}

const DIRECTIONS: { name: string; az: number; alt: number; says: string }[] = [
  { name: 'North', az: 0, alt: 26, says: 'Pointing north, the stars wheel in circles round the pole star, which barely moves.' },
  { name: 'East', az: 90, alt: 25, says: 'Pointing east, the stars rise on long slanting lines, tilted at 90° minus your latitude to the horizon.' },
  { name: 'South', az: 180, alt: 25, says: 'Pointing south, the stars arc low from left to right, curving round the south celestial pole, hidden below the ground in front of you.' },
  { name: 'Overhead', az: 180, alt: 90, says: 'Overhead, the trails are long, gently curved arcs, all turning round the pole star outside the frame to the north.' },
];

// The frame at 24 mm: about 74° by 56°, the whole width of the drawing.
const [W, FH, H] = [400, 300, 342];
const [TX, TY] = [Math.tan(rad(37)), Math.tan(rad(28))];

/** Where a direction in the sky falls in the frame when the camera points `dir`; null when it is behind or far outside. */
function camera(dir: { az: number; alt: number }): (v: readonly number[]) => P | null {
  const [a, e] = [rad(dir.az), rad(dir.alt)];
  const fwd = [Math.cos(e) * Math.sin(a), Math.cos(e) * Math.cos(a), Math.sin(e)];
  const right = [Math.cos(a), -Math.sin(a), 0];
  const up = [-Math.sin(e) * Math.sin(a), -Math.sin(e) * Math.cos(a), Math.cos(e)];
  const dot = (p: readonly number[], q: readonly number[]) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  return (v) => {
    const z = dot(v, fwd);
    if (z <= 0.05) return null;
    const [x, y] = [dot(v, right) / z / TX, dot(v, up) / z / TY];
    return Math.abs(x) > 1.1 || Math.abs(y) > 1.1 ? null : [W / 2 + (x * W) / 2, FH / 2 - (y * FH) / 2];
  };
}

const rng = makeRng(1851);
const STARS = Array.from({ length: 1300 }, () => ({ dec: (Math.asin(2 * rng() - 1) * 180) / Math.PI, h0: rng() * 360, mag: rng(), hue: rng() }));
STARS.push({ dec: 89.35, h0: 40, mag: 0.995, hue: 0.5 }); // the pole star, about 0.65° from the pole

export const trailsFigure = figure(['pole-arcs'], (ctx, tk) => {
  let di = 0;
  let hours = 0.5;
  const art = stage(W, H, draw, 0.4);
  const f = frame({ drawing: art.node, lines: 5 });
  const live = svg('g');
  art.svg.append(live);

  function draw(c: Ctx): void {
    const dir = DIRECTIONS[di];
    const project = camera(dir);
    art.still(c, 'night', (p) => night(p, W, H));
    const deg = arcDegrees(hours);
    const steps = Math.max(2, Math.ceil(deg / 2));
    c.lineCap = c.lineJoin = 'round';
    for (const s of STARS) {
      const runs: P[][] = [[]];
      for (let k = 0; k <= steps; k++) {
        const v = horizontal(s.dec, s.h0 + (deg * k) / steps);
        const p = v[2] < -0.05 ? null : project(v);
        if (p) runs[runs.length - 1].push(p);
        else if (runs[runs.length - 1].length) runs.push([]);
      }
      const [wide, on] = s.mag > 0.97 ? [2.3, 1] : s.mag > 0.85 ? [1.5, 0.92] : [0.95, 0.3 + 0.4 * s.mag];
      const color = s.hue > 0.86 ? '#ffd9b0' : s.hue < 0.2 ? '#cfdcff' : '#f7f0dd';
      for (const run of runs) {
        if (run.length < 2) continue;
        trace(c, run);
        c.strokeStyle = color;
        if (s.mag > 0.97) { c.globalAlpha = 0.2; c.lineWidth = wide * 3; c.stroke(); }
        c.globalAlpha = on;
        c.lineWidth = wide;
        c.stroke();
      }
    }
    c.globalAlpha = 1;
    if (dir.alt < 80) art.still(c, 'land', (p) => {
      // The land: a wooded ridge a few degrees high, standing on the true horizon.
      const r = makeRng(3 + di);
      const y = (az: number) => project([Math.sin(rad(dir.az + az)), Math.cos(rad(dir.az + az)), 0]) ?? [az < 0 ? -10 : W + 10, FH];
      const level = y(0)[1];
      glow(p, W * 0.72, level, 190, '#8fa0d8', 0.16, 0.3);
      p.fillStyle = LAND;
      p.fillRect(0, level + 6, W, H - level);
      for (let x = -6; x < W + 8; x += 5 + r() * 7) {
        const rise = 5 * Math.sin(x / 47 + di) + 4 * Math.sin(x / 19 + di * 2);
        const tall = 13 + r() * 13;
        const base = level + 4 - Math.max(0, rise);
        p.fillRect(x - 7, base - 2, 14, H - base);
        for (let k = 0; k < 3; k++) {
          const [b, w] = [base - tall * 0.27 * k, tall * (0.27 - 0.065 * k)];
          p.beginPath(); p.moveTo(x - w, b); p.lineTo(x, b - tall * 0.5); p.lineTo(x + w, b); p.fill();
        }
      }
    }, { key: di });
    c.fillStyle = LAND;
    c.fillRect(0, FH, W, H - FH);
  }

  const paint = () => {
    const dir = DIRECTIONS[di];
    const pole = camera(dir)(horizontal(90, 0));
    const deg = arcDegrees(hours);
    const corner = (x: number, y: number, a: number, b: number) => `M${x + 18 * a},${y} H${x} V${y + 18 * b}`;
    redraw(live,
      svg('path', { d: `${corner(8, 8, 1, 1)} ${corner(W - 8, 8, -1, 1)} ${corner(8, FH - 6, 1, -1)} ${corner(W - 8, FH - 6, -1, -1)}`, fill: 'none', stroke: '#f2a23a', 'stroke-width': 2.4 }),
      ...(pole ? [svg('path', { d: `M${pole[0] + 8},${pole[1]} H${pole[0] + 34}`, stroke: '#0a1030', 'stroke-width': 3.6 }), svg('path', { d: `M${pole[0] + 8},${pole[1]} H${pole[0] + 34}`, stroke: GOLD, 'stroke-width': 1.3 }), words(pole[0] + 39, pole[1] + 4, 'the pole star', { color: GOLD })] : []),
      words(12, FH + 17, `every star has turned ${sig(deg, 2)}°`, { as: 'title', color: GOLD, edge: LAND }),
      words(12, FH + 34, `24 mm, pointing ${dir.name === 'Overhead' ? 'straight up' : `${dir.name.toLowerCase()}, ${dir.alt}° up`}, from Seattle (47.6° N)`, { as: 'note', color: INK.pale, edge: LAND }),
    );
    f.readout.textContent = `In ${sig(hours, 2)} hours the Earth turns ${sig(deg, 2)}°, and every star draws an arc of ${sig(deg, 2)}° round the celestial pole. ${dir.says}`;
    art.paint();
    if (dir.name === 'North' && hours >= 2 && tk.goal === 'pole-arcs') tk.done();
  };
  const buttons = DIRECTIONS.map((d, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = d.name;
    b.setAttribute('aria-pressed', String(!i));
    b.classList.toggle('on', !i);
    b.addEventListener('click', () => {
      di = i;
      for (const x of buttons) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }
      paint();
    });
    return b;
  });
  const row = document.createElement('div');
  row.className = 'chips';
  row.append(...buttons);
  const s = slider('Length of the exposure', 0.05, 2.5, 0.05, hours, (v) => (v < 1 ? `${Math.round(v * 60)} min` : `${sig(v, 2)} h`), (v) => { hours = v; paint(); }, 'star');
  f.controls.append(row, player(s, ctx, { seconds: 5 }).node, s.node);
  paint();
  return f.node;
});
