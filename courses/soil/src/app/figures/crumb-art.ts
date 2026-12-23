// The cut face of a bed, for the crumb marquee: about 5 cm across, so a big
// sand grain is a few units wide and a crumb the size of a pea. The bed is one
// tiling of cells, drawn once and for all from a seed. Packed, the cells meet
// in hairline cracks; crumbly, each shrinks and rounds into a crumb and the
// cracks open into pores. How much of the picture the gaps take follows the
// soil's wide pores, and how high the bed stands follows its density.
//
// Water needs no rule of its own: every crumb wears a film of one thickness,
// so narrow gaps fill with it and wide ones keep air down their middle.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, quiet, ramp, sweep, trace, wander } from '../../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../../models/diagram-art/src/stage';
import { COL } from './kit';
import { grain, torn, WATER, type Pt } from './look';

export const FACE_W = 400;
export const FACE_H = 350;
/** The dark behind words on the sky. */
export const SKY_EDGE = 'rgba(38, 34, 20, 0.6)';

/** Everything the face shows, as numbers, so one state can slide into the next. */
export interface Face {
  /** How well crumbs hold, 0 to 1. */
  crumb: number;
  /** Wide pores, as a share of the soil's volume. */
  wide: number;
  density: number;
  ksat: number;
  /** Rain that did not get in, mm. */
  pooled: number;
  /** Months with roots, 0 to 12. */
  roots: number;
  /** Organic matter, %. */
  om: number;
}

const TOP = 106;
const LOOSEST = 0.9;
/** How thick a film of water a crumb wears, in units: finer where the soil is packed. */
const film = (f: Face) => Math.min(1.7, 0.7 + 5 * f.wide);

// ---- The tiling ------------------------------------------------------------------

interface Cell { at: Pt; edge: Pt[]; seed: number; loose: number; rest: Pt; grains: { pts: Pt[]; fill: string }[]; humus: Pt[][]; tone: number }

function clip(poly: Pt[], mx: number, my: number, nx: number, ny: number): Pt[] {
  const side = (p: Pt) => (p[0] - mx) * nx + (p[1] - my) * ny;
  const out: Pt[] = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const [a, b] = [side(p), side(q)];
    if (a <= 0) out.push(p);
    if (a < 0 !== b < 0) out.push([p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]);
  });
  return out;
}

function tile(): Cell[] {
  const rng = makeRng(41);
  // Big crumbs first, then smaller ones into the room that is left.
  const seeds: Pt[] = [];
  const sizes: number[] = [];
  for (let i = 0; i < 5000; i++) {
    const size = i < 260 ? 25 : i < 1200 ? 17 : 12;
    const p: Pt = [-24 + rng() * 448, TOP + 10 + rng() * 290];
    if (seeds.every((o, j) => Math.hypot((o[0] - p[0]) * 0.92, o[1] - p[1]) > size + sizes[j])) { seeds.push(p); sizes.push(size); }
  }
  return seeds.map((s, i) => {
    let poly: Pt[] = [[-90, TOP], [490, TOP], [490, FACE_H + 50], [-90, FACE_H + 50]];
    seeds.forEach((o, j) => {
      if (j !== i && Math.hypot(o[0] - s[0], o[1] - s[1]) < 130) poly = clip(poly, (s[0] + o[0]) / 2, (s[1] + o[1]) / 2, o[0] - s[0], o[1] - s[1]);
    });
    const at: Pt = [poly.reduce((a, p) => a + p[0], 0) / poly.length, poly.reduce((a, p) => a + p[1], 0) / poly.length];
    const reach = Math.min(...poly.map((p, k) => {
      const q = poly[(k + 1) % poly.length];
      return Math.abs((q[0] - p[0]) * (at[1] - p[1]) - (q[1] - p[1]) * (at[0] - p[0])) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1);
    }));
    const spot = (far: number): Pt => { const a = rng() * 6.283; const d = Math.sqrt(rng()) * reach * far; return [Math.cos(a) * d * 1.12, Math.sin(a) * d]; };
    // The loam's own mix: sand as stones, silt and clay as flecks between them.
    const grains = [
      ...Array.from({ length: 5 }, () => ({ pts: grain(...spot(0.9), 0.9, rng), fill: '#c8683f' })),
      ...Array.from({ length: 7 }, () => ({ pts: grain(...spot(0.95), 1.1, rng), fill: '#a3a877' })),
      ...Array.from({ length: 5 }, () => ({ pts: grain(...spot(0.8), 1.5 + 2.7 * rng() ** 2, rng), fill: mix('#c08a28', '#f0cf86', rng()) })),
    ];
    return { at, edge: poly, seed: i * 7 + 3, loose: 0.3 + rng() * 1.35, rest: spot(1), grains, humus: Array.from({ length: 8 }, () => grain(...spot(0.85), 1.5 + rng() * 2.4, rng)), tone: rng() };
  });
}

let made: { cells: Cell[]; runs: Pt[][]; roots: Pt[][]; threads: Pt[][] } | null = null;

/** The cells, and ways down between them: from joint to joint along the cracks. */
function face() {
  if (made) return made;
  const cells = tile();
  const joints = new Map<string, { at: Pt; to: Set<string> }>();
  const key = (p: Pt) => `${Math.round(p[0])},${Math.round(p[1])}`;
  for (const { edge } of cells) edge.forEach((p, i) => {
    const q = edge[(i + 1) % edge.length];
    for (const [a, b] of [[p, q], [q, p]]) {
      if (!joints.has(key(a))) joints.set(key(a), { at: a, to: new Set() });
      joints.get(key(a))!.to.add(key(b));
    }
  });
  const rng = makeRng(8);
  const down = (x: number): Pt[] => {
    let here = [...joints.values()].filter((j) => Math.abs(j.at[1] - TOP) < 1).sort((a, b) => Math.abs(a.at[0] - x) - Math.abs(b.at[0] - x))[0];
    const out: Pt[] = [here.at];
    while (here.at[1] < FACE_H + 20 && out.length < 40) {
      const next = [...here.to].map((k) => joints.get(k)!).filter((j) => j.at[1] > here.at[1] + 0.5);
      if (!next.length) break;
      here = next[Math.floor(rng() * next.length)];
      out.push(here.at);
    }
    return out;
  };
  const runs = Array.from({ length: 18 }, (_, i) => down(8 + ((i * 153) % 390)));
  // Roots keep clear of the middle of the sky, where a label stands.
  const roots = Array.from({ length: 9 }, (_, i) => down([64, 330, 120, 276, 30, 372, 92, 300, 150][i]));
  // Fungal threads: from crumb to crumb, across the gaps.
  const threads = Array.from({ length: 34 }, () => {
    let c = cells[Math.floor(rng() * cells.length)];
    const pts: Pt[] = [];
    for (let k = 0; k < 4; k++) {
      pts.push([c.at[0] + (rng() - 0.5) * 24, c.at[1] + (rng() - 0.5) * 20]);
      const near = cells.filter((o) => o !== c && Math.hypot(o.at[0] - c.at[0], o.at[1] - c.at[1]) < 58);
      c = near[Math.floor(rng() * near.length)] ?? c;
    }
    return pts;
  });
  return (made = { cells, runs, roots, threads });
}

/** The gap the label points to, just under the surface: where it is, and whether it is wide enough to hold air. */
export function gapAt(f: Face): { at: Pt; air: boolean } {
  let best: Pt = [0, 0];
  for (const run of face().cells) for (const p of run.edge) if (Math.hypot(p[0] - 212, p[1] - TOP - 34) < Math.hypot(best[0] - 212, best[1] - TOP - 34)) best = p;
  return { at: [best[0], FACE_H - ((FACE_H - best[1]) * LOOSEST) / f.density], air: f.wide > 0.19 };
}

// ---- Painting --------------------------------------------------------------------

export function paintFace(c: Ctx, art: Stage, f: Face, run: number): void {
  const { runs } = face();
  const h = LOOSEST / f.density;
  const at = ([x, y]: Pt): Pt => [x, FACE_H - (FACE_H - y) * h];
  const key = [f.crumb, f.wide, f.density, f.om, f.roots, f.pooled].map((v) => v.toFixed(3)).join();
  art.still(c, 'bed', (b) => paintBed(b, f, at), { key });
  const surface = at([0, TOP])[1];

  // Rain: the same shower whatever the bed.
  c.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = ((i * 137.5) % 420) - 4;
    const y = ((((i * 0.618) % 1) + ((i * i * 0.137) % 0.4)) * (surface + 14) + run * 330) % (surface + 14) - 12;
    c.strokeStyle = fade('#a9d4ea', 0.35 + 0.35 * ((i * 7) % 5) / 4);
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x + 2.4, y);
    c.lineTo(x, Math.min(surface, y + 13));
    c.stroke();
  }
  // Water on its way down the gaps: more of it, wider and faster, the wider they are.
  const open = Math.min(1, f.ksat / 45);
  const n = Math.round(3 + 13 * open);
  c.save();
  for (let i = 0; i < n; i++) {
    const pts = runs[i].map(at);
    const loop = 74;
    const drop = 0.5 + 1.8 * open;
    c.setLineDash([drop, loop - drop]);
    c.lineDashOffset = -(run * (10 + 105 * open) + i * 47);
    c.lineJoin = 'round';
    sweep(c, pts);
    c.strokeStyle = WATER.loose;
    c.lineWidth = 1.8 + 3 * open;
    c.stroke();
    c.strokeStyle = fade(WATER.shine, 0.85);
    c.lineWidth = 0.6 + 0.8 * open;
    c.stroke();
  }
  c.restore();
  plinth(c);
}

/** The dark the three numbers stand on. */
function plinth(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 270, 0, 300, [[0, fade('#1e150d', 0)], [1, fade('#1e150d', 0.96)]]);
  c.fillRect(0, 270, FACE_W, FACE_H - 270);
}

function paintBed(c: Ctx, f: Face, at: (p: Pt) => Pt): void {
  const { cells, roots, threads } = face();
  const surface = at([0, TOP])[1];
  // A quiet evening sky, low light behind the bed.
  c.fillStyle = ramp(c, 0, 0, 0, surface, [[0, '#2f3a2a'], [1, '#8b9455']]);
  c.fillRect(0, 0, FACE_W, surface + 14);
  glow(c, 292, surface, 170, '#f3e9a6', 0.5, 0.42);

  // Air in the gaps: light from above, reaching deeper the wider they are.
  const reach = 70 + 700 * f.wide;
  c.fillStyle = ramp(c, 0, surface, 0, surface + reach, [[0, fade('#d3e3d8', 0)], [12 / reach, '#d3e3d8'], [0.5, '#8ca59c'], [1, '#3d4a44']]);
  c.fillRect(0, surface, FACE_W, FACE_H - surface);

  shoots(c, f, surface);

  // Crumbs. The gaps take the soil's share of wide pores, as the eye would see it on a cut face.
  const gap = Math.max(0, f.wide - 0.085);
  const round = Math.min(1, 0.12 + 1.1 * f.crumb);
  const humus = (f.om - 1) / 7;
  // Only the cells in sight: the rest lie past the sides or under the numbers.
  const seen = cells.filter((o) => o.at[0] > -26 && o.at[0] < FACE_W + 26 && at(o.at)[1] < 326);
  const shapes = seen.map((cell) => {
    const [ox, oy] = at(cell.at);
    const k = 1 - gap * cell.loose * (1.05 + 0.1 * f.crumb);
    // A crumb comes to rest against its neighbors, so some gaps close and others open wider.
    const [mx, my] = [ox + cell.rest[0] * (1 - k), oy + (Math.abs(cell.rest[1]) * 0.8 + 3) * (1 - k)];
    const pts = cell.edge.map(at).map(([x, y]): Pt => [mx + (x - ox) * k, my + (y - oy) * k]);
    return { cell, mx, my, k, pts: torn(pts, cell.seed, 1.5 + 1.1 * f.crumb, round) };
  });
  // Every crumb's film of water, laid first so that films in a narrow gap meet.
  c.lineJoin = 'round';
  for (const { pts } of shapes) {
    trace(c, pts); c.closePath();
    c.strokeStyle = WATER.loose;
    c.lineWidth = film(f) * 2;
    c.stroke();
  }
  for (const { cell, mx, my, k, pts } of shapes) {
    const body = mix2('#a57b52', '#4b3322', humus * 0.9 + (cell.tone - 0.5) * 0.16);
    // Two torn layers: the crumb's shaded edge, and its face, lit from above.
    trace(c, pts); c.closePath();
    c.fillStyle = mix2(body, '#1b110a', 0.2 + 0.32 * f.crumb); c.fill();
    c.save();
    c.clip();
    const inner = pts.map(([x, y]): Pt => [mx + (x - mx) * (0.97 - 0.05 * f.crumb) - 0.5, my + (y - my) * (0.97 - 0.07 * f.crumb) - 1.6 * f.crumb]);
    trace(c, inner); c.closePath();
    c.fillStyle = ramp(c, 0, my - 22, 0, my + 22, [[0, mix(body, '#f3d9a8', 0.06 + 0.26 * f.crumb)], [0.5, body], [1, mix(body, '#1b110a', 0.05 + 0.25 * f.crumb)]]);
    c.fill();
    c.translate(mx, my);
    c.scale(k, k);
    for (const g of cell.grains) { trace(c, g.pts); c.closePath(); c.fillStyle = g.fill; c.fill(); }
    cell.humus.slice(0, Math.round(1 + humus * 7)).forEach((p) => { trace(c, p); c.closePath(); c.fillStyle = '#24170d'; c.fill(); });
    c.restore();
  }

  // Fungal threads, strung from crumb to crumb where nothing has cut them.
  c.lineCap = 'round';
  threads.slice(0, Math.round(threads.length * Math.max(0, f.crumb - 0.1))).forEach((t) => {
    sweep(c, t.map(at));
    c.strokeStyle = fade('#f4ecd2', 0.5); c.lineWidth = 0.8; c.stroke();
  });

  // Roots follow the gaps, and stop short where those are tight.
  const deep = Math.min(1, (0.25 + 0.75 * (f.roots / 12)) * (0.35 + 3.2 * Math.max(0, f.wide - 0.08)) * 1.25);
  const n = f.roots * 0.75;
  for (let i = 0; i < Math.ceil(n); i++) root(c, roots[i].map(at), deep * Math.min(1, n - i), i);

  puddle(c, f, surface);
  quiet(c, 0, surface, FACE_W, FACE_H - surface, '#1e150d', 0.1, 60);
}

/** A root down a way through the gaps, thinning to its tip, with fine hairs near the end. */
function root(c: Ctx, way: Pt[], deep: number, seed: number): void {
  const long = Math.max(2, 1 + (way.length - 1) * deep);
  const pts = way.slice(0, Math.floor(long));
  const [a, b] = [way[Math.floor(long) - 1], way[Math.min(way.length - 1, Math.floor(long))]];
  const part = long % 1;
  pts.push([a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part]);
  // Cut the corners: a root bends round a crumb, it does not turn at it.
  const line = smooth([pts[0], ...pts.slice(1).map((p, i): Pt => [(p[0] + pts[i][0]) / 2, (p[1] + pts[i][1]) / 2]), pts[pts.length - 1]]);
  const rng = makeRng(seed + 90);
  c.lineCap = 'round';
  const side: [number, number, number, number][] = [];
  for (let i = 4; i < line.length - 1; i += 3) side.push([...(line[i] as [number, number]), (rng() - 0.5) * 22, 4 + rng() * 9]);
  c.strokeStyle = fade(COL.root, 0.75); c.lineWidth = 0.9;
  for (const [x, y, dx, dy] of side) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dx * 0.7, y + dy * 0.2, x + dx, y + dy); c.stroke(); }
  for (const [color, more] of [['#5b4327', 1.6], [COL.root, 0]] as const) {
    c.strokeStyle = color;
    for (let i = 1; i < line.length; i++) {
      c.lineWidth = 1 + 3.2 * (1 - i / line.length) + more;
      c.beginPath(); c.moveTo(...(line[i - 1] as [number, number])); c.lineTo(...(line[i] as [number, number])); c.stroke();
    }
  }
}

/** Points along a smooth run past `pts`. */
function smooth(pts: Pt[]): Pt[] {
  const out: Pt[] = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let j = 1; j <= 4; j++) {
      const t = j / 4;
      out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t * t + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t ** 3)) as unknown as Pt);
    }
  }
  return out;
}

/** What is growing: a seedling for every root. */
function shoots(c: Ctx, f: Face, y: number): void {
  const { roots } = face();
  const n = f.roots * 0.75;
  for (let i = 0; i < Math.ceil(n); i++) {
    const x = roots[i][0][0];
    const s = Math.min(1, n - i) * (0.7 + ((i * 7) % 5) * 0.06);
    const lean = ((i * 5) % 7) - 3;
    c.save();
    c.translate(x, y + 5);
    c.scale(s, s);
    c.lineCap = 'round';
    c.strokeStyle = '#86a94a'; c.lineWidth = 3.4;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(lean * 0.3, -20, lean, -36); c.stroke();
    for (const side of [-1, 1]) {
      c.fillStyle = side < 0 ? '#9cc058' : '#c3dc7c';
      c.beginPath(); c.moveTo(lean, -35);
      c.bezierCurveTo(lean + side * 5, -50, lean + side * 19, -50, lean + side * 22, -40);
      c.bezierCurveTo(lean + side * 17, -33, lean + side * 7, -33, lean, -35);
      c.fill();
    }
    c.restore();
  }
}

/** Rain that can't get in stands on the bed. Its depth is not to scale: 5 mm would already hide the seedlings. */
function puddle(c: Ctx, f: Face, y: number): void {
  if (f.pooled < 0.5) return;
  const deep = 3 + 3.6 * Math.sqrt(f.pooled);
  const wave = wander(6, 50);
  const line: Pt[] = Array.from({ length: 41 }, (_, i) => [i * 10, y + 4 - deep + wave(i * 10) * 0.8]);
  c.beginPath();
  sweep(c, line); c.lineTo(FACE_W, y + 6); c.lineTo(0, y + 6); c.closePath();
  c.fillStyle = ramp(c, 0, y - deep, 0, y + 6, [[0, fade('#7db9dc', 0.85)], [1, fade(WATER.loose, 0.92)]]);
  c.fill();
  sweep(c, line);
  c.strokeStyle = WATER.shine; c.lineWidth = 1.3; c.stroke();
}

/** Two #rrggbb colors mixed, as #rrggbb. */
function mix2(a: string, b: string, k: number): string {
  const [p, q] = [a, b].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const t = Math.max(0, Math.min(1, k));
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}
