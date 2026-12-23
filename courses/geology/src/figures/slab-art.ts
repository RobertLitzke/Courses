// The painting behind the slab figure (quakes.ts), and its geometry: an ocean
// plate bending down at a trench and sinking under a continent, everything
// below the ground to one scale. The plate is cold and blue against hot mantle;
// earthquakes run down inside it, and melt climbs from where it is 100 km down
// to a line of volcanoes.

import { makeRng } from 'didactics/rng';
import type { P } from 'didactics/draw';
import { fade, glow, mix, ramp, shape, stars, sweep, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { blend } from '../../../../models/diagram-art/src/tone';
import { COL } from './kit';
import { dryBrush } from './look';

export const W = 400;
export const H = 330;
/** Pixels a km, the same across and down. */
export const PX = 0.66;
/** Surface heights and sea depths are drawn this many times too big, or the sea would be 3 px deep. */
export const EXAG = 3;
export const SEA_Y = 118;
export const KM_X = (km: number) => 40 + km * PX;
/** The drawing's height of a point `km` above (+) or below (−) sea level, exaggerated. */
export const ELEV_Y = (km: number) => SEA_Y - km * PX * EXAG;
/** Thicknesses in km, true to scale: ocean crust, continental crust, and each whole plate. */
const OCEAN_CRUST = 7;
const LAND_CRUST = 35;
const OCEAN_PLATE = 90;
const LAND_PLATE = 70;
/** Where the shore is, km behind the trench. */
const COAST = 60;
const DEEP = 290;

/** The slab's top, depth in km below the trench at each km behind it, bending from flat to `dip` over the first 120 km. */
export function slabTop(dip: number): P[] {
  const pts: P[] = [];
  let z = 0;
  for (let x = 0; x <= 580 && z < DEEP + 40; x += 4) {
    const d = (Math.min(1, x / 120) * dip * Math.PI) / 180;
    pts.push([x, z]);
    z += Math.tan(d) * 4;
  }
  return pts;
}
/** Where the slab's top is 100 km down: under the volcanoes. */
export const arcAt = (dip: number) => slabTop(dip).find(([, z]) => z >= 100)?.[0] ?? 560;

/** Height of the ground or sea floor, km, at `x` km from the trench: deep sea floor, the trench, the slope up to the shore, the land, the volcanic range. */
export function ground(x: number, arc: number): number {
  if (x < -20) return -5;
  if (x < 0) return -5 - 3 * ((x + 20) / 20);
  if (x < COAST) return -8 + 8.3 * (x / COAST) ** 0.8;
  return 0.3 + 2 * Math.exp(-(((x - arc) / 35) ** 2));
}
export const TRENCH_Y = ELEV_Y(ground(0, 300));
export const MELT_Y = TRENCH_Y + 100 * PX;

/** The line `pts` moved `d` px along its normal, to the lower side. */
function offset(pts: P[], d: number): P[] {
  return pts.map(([x, y], i) => {
    const [ax, ay] = pts[Math.max(0, i - 1)];
    const [bx, by] = pts[Math.min(pts.length - 1, i + 1)];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    return [x - ((by - ay) / len) * d, y + ((bx - ax) / len) * d];
  });
}

const QUAKES = (() => {
  const rng = makeRng(10);
  return Array.from({ length: 70 }, () => ({ s: rng() ** 1.6, off: rng() * 22 + 2, beat: rng() }));
})();

const NIGHT = '#161c36';
const HOT = '#ff8a4c';

function sky(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, SEA_Y, [[0, NIGHT], [0.45, '#3b4a70'], [0.8, '#c9837a'], [1, '#f9c48c']]);
  c.fillRect(0, 0, W, SEA_Y + 4);
  stars(c, W, 60, 26, '#fff3dc', 9);
  glow(c, 26, SEA_Y - 4, 130, '#ffdca0', 0.8, 0.4);
  // Hills far behind the cut.
  const roll = wander(31, 44, 0.6);
  for (const [lift, tone] of [[15, '#7b6785'], [8, '#7d6463']] as const) {
    const pts: [number, number][] = [];
    for (let x = 78; x <= W + 4; x += 4) pts.push([x, SEA_Y - (lift + 5 * roll(x + lift * 9)) * Math.min(1, (x - 78) / 40)]);
    shape(c, [[78, SEA_Y + 4], ...pts, [W + 4, SEA_Y + 4]], tone);
  }
}

function mantle(c: Ctx) {
  c.fillStyle = ramp(c, 0, SEA_Y, 0, H, [[0, mix(COL.mantle, COL.heat, 0.3)], [0.5, mix(COL.mantle, COL.heat, 0.5)], [1, mix(COL.heat, '#120f1b', 0.36)]]);
  c.fillRect(0, SEA_Y, W, H - SEA_Y);
  glow(c, 330, 240, 130, '#ffd3a0', 0.45, 0.6);
  glow(c, 40, H, 150, '#ffb070', 0.45, 0.5);
  const rng = makeRng(8);
  c.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const [x, y] = [rng() * W - 20, 205 + rng() * 120];
    c.strokeStyle = fade(rng() > 0.5 ? '#ffe0b8' : '#8f2f2a', 0.1 + rng() * 0.14);
    c.lineWidth = 1 + rng() * 2.4;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 22, y - 5, x + 48, y + 3);
    c.stroke();
  }
}

/** The scene at a dip; `run` is seconds of motion so far, and `was` where the volcanoes stood at first. */
export function paintSlab(c: Ctx, s: Stage, dip: number, run: number, was: number): void {
  const top = slabTop(dip);
  const arc = arcAt(dip);
  const plateTop: P[] = [
    ...[-62, -40, -20, -10].map((x): P => [KM_X(x), ELEV_Y(ground(x, arc))]),
    ...top.map(([x, z]): P => [KM_X(x), TRENCH_Y + z * PX]),
  ];
  s.still(c, 'sky', sky, { box: [0, 0, W, SEA_Y + 6] });
  s.still(c, 'mantle', mantle, { box: [0, SEA_Y, W, H - SEA_Y] });

  // Hot mantle dragged round by the slab feeds the wedge above it.
  const [ax, ay] = [KM_X(arc), ELEV_Y(ground(arc, arc))];
  glow(c, ax, MELT_Y - 6, 62, '#ffe0a0', 0.75, 0.7);

  // The plate: stiff cold mantle under a thin dark crust, warming as it sinks.
  const body: P[] = [...plateTop, ...offset(plateTop, OCEAN_PLATE * PX).reverse()];
  shape(c, body, ramp(c, 0, SEA_Y, 0, H, [[0, blend(COL.lid, '#cfdcf2', 0.12)], [0.4, blend(COL.lid, NIGHT, 0.34)], [1, blend(COL.lid, NIGHT, 0.5)]]));
  sweep(c, offset(plateTop, OCEAN_PLATE * PX - 1));
  c.strokeStyle = fade(HOT, 0.55);
  c.lineWidth = 2.4;
  c.stroke();
  shape(c, [...plateTop, ...offset(plateTop, OCEAN_CRUST * PX).reverse()], blend(COL.oceanCrust, '#120f1b', 0.2));

  // Pale chevrons on the plate, pointed the way it goes and carried along while it moves.
  const mid = offset(plateTop, 36);
  c.lineCap = c.lineJoin = 'round';
  for (let k = 0; k < 7; k++) {
    const i = Math.floor(6 + k * 14 + ((run * 7) % 14));
    if (i + 1 >= mid.length) continue;
    const [[x, y], [x2, y2]] = [mid[i], mid[i + 1]];
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(y2 - y, x2 - x));
    c.strokeStyle = fade('#eaf0ff', 0.5);
    c.lineWidth = 2.4;
    for (const dx of [0, 7]) {
      c.beginPath();
      c.moveTo(dx - 4, -6);
      c.lineTo(dx + 2, 0);
      c.lineTo(dx - 4, 6);
      c.stroke();
    }
    c.restore();
  }

  // The continent's edge: beds of crust on stiff mantle, each stopped by the slab.
  const slabAt = (x: number) => {
    for (let i = 1; i < plateTop.length; i++) {
      const [[x0, y0], [x1, y1]] = [plateTop[i - 1], plateTop[i]];
      if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
    }
    return H + 50;
  };
  const land: P[] = Array.from({ length: 190 }, (_, i): P => [KM_X(i * 3), ELEV_Y(ground(i * 3, arc))]);
  const under = (d: number): P[] => land.map(([x, y]) => [x, Math.min(y + d * PX, slabAt(x))]);
  shape(c, [...land, ...under(LAND_PLATE).reverse()], blend(COL.lid, '#e6cbb8', 0.2));
  const tones = [blend(COL.landCrust, '#ffe9bd', 0.3), blend(COL.landCrust, '#a4582f', 0.2), COL.landCrust, blend(COL.landCrust, '#7a3f34', 0.4)];
  for (let i = tones.length - 1; i >= 0; i--) shape(c, [...land, ...under(((i + 1) * LAND_CRUST) / tones.length).reverse()], tones[i]);
  for (let i = 1; i < tones.length; i++) dryBrush(c, under((i * LAND_CRUST) / tones.length), '#fff0cc', i + 4, 0.7);

  // The sea over the ocean plate and the slope.
  const sea: P[] = [[0, SEA_Y], [KM_X(COAST), SEA_Y], ...[...plateTop.filter(([x]) => x < KM_X(0)), ...land.filter(([x]) => x <= KM_X(COAST - 2))].reverse()];
  shape(c, sea, ramp(c, 0, SEA_Y, 0, SEA_Y + 16, [[0, blend(COL.water, '#8fd0e0', 0.25)], [1, blend(COL.water, '#0d2f4a', 0.5)]]));
  c.fillStyle = fade('#fff0d2', 0.9);
  c.fillRect(0, SEA_Y - 0.8, KM_X(COAST) - 1, 1.6);

  // The depth that sets everything: 100 km below the trench.
  c.setLineDash([5, 5]);
  c.strokeStyle = fade('#fff0cc', 0.8);
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(0, MELT_Y);
  c.lineTo(W, MELT_Y);
  c.stroke();
  c.setLineDash([]);

  // Earthquakes, inside the top of the slab.
  for (const q of QUAKES) {
    const at = offset(plateTop, q.off * PX)[Math.min(top.length - 1, Math.floor(q.s * (top.length - 1))) + 4];
    if (!at || at[1] > H) continue;
    const beat = run ? Math.max(0, Math.sin((run * 0.8 + q.beat) * 6.3)) ** 6 : 0;
    if (beat > 0.05) glow(c, at[0], at[1], 12, '#ffd9b0', beat);
    c.fillStyle = '#ff6f55';
    c.strokeStyle = fade('#3a0d10', 0.7);
    c.lineWidth = 0.8;
    c.beginPath();
    c.arc(at[0], at[1], 2.7 + beat, 0, 7);
    c.fill();
    c.stroke();
  }

  // Melt climbing to the volcano: a glowing thread, with fat drops that rise while the picture moves.
  const climb = (k: number): P => [ax + 5 * Math.sin(k * 5.5) * (1 - k), MELT_Y + (ay - 2 - MELT_Y) * k];
  const thread = Array.from({ length: 21 }, (_, i) => climb(i / 20));
  for (const [w, a] of [[11, 0.2], [5, 0.45], [2.2, 1]] as const) {
    sweep(c, thread);
    c.strokeStyle = fade(w > 4 ? HOT : '#ffe2a0', a);
    c.lineWidth = w;
    c.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const [x, y] = climb((i / 3 + run * 0.22) % 1);
    c.fillStyle = '#ffd27a';
    c.beginPath();
    c.ellipse(x, y, 4, 5.6, 0, 0, 7);
    c.fill();
  }
  // Where the volcanoes stood at the first dip, as a dashed outline.
  if (Math.abs(was - arc) > 12) {
    const [wx, wy] = [KM_X(was), ELEV_Y(ground(was, arc)) + 1];
    c.setLineDash([3, 3]);
    c.strokeStyle = fade('#fff6e2', 0.85);
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(wx - 15, wy);
    c.lineTo(wx - 3, wy - 20);
    c.lineTo(wx + 3, wy - 20);
    c.lineTo(wx + 15, wy);
    c.stroke();
    c.setLineDash([]);
  }
  // The volcanoes: one in the cut, two behind it.
  for (const [dx, h, tone] of [[-19, 15, '#6d4f52'], [20, 14, '#6d4f52'], [0, 25, '#4b3238']] as const) {
    const [x, y] = [ax + dx, ay + 3];
    shape(c, [[x - h * 0.8, y], [x - 3, y - h], [x + 3, y - h], [x + h * 0.8, y]], tone);
    shape(c, [[x - h * 0.8, y], [x - 3, y - h], [x - 0.5, y - h], [x - h * 0.3, y]], fade('#ffb58a', 0.35));
  }
  glow(c, ax, ay - 22, 20, '#ffcf8a', 0.95);
  c.fillStyle = '#ffe9b8';
  c.fillRect(ax - 2.6, ay - 23, 5.2, 2);
}
