// The night scene of slashdot-flow.ts: the readers' town along the top, a
// balancer, six plots for web servers and the database nearest the eye.
// Streets, skyline and plots are painted once; lights and windows each frame.

import { makeRng } from 'didactics/rng';
import type { System, Part } from './diagram';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { LIT, LOOK, spark, tower, type LitKey } from './look';

export const W = 400;
export const H = 404;
const SKY = 92;
const GATE = 122;
const AVENUE = 144;
const FRONT = 219;
const BACK_ST = 274;
/** The order plots are built on, middle first, so any number stands balanced. */
export const PLOTS = [2, 3, 1, 4, 0, 5] as const;
export const plotX = (web: number) => 45 + PLOTS[web] * 62;

type Pt = readonly [number, number];

/** The way a message drives from one part to another. Out on the left of a street, back on its right. */
function route(from: string, to: string): Pt[] {
  const x = plotX(Number((from + to).match(/w(\d)/)?.[1] ?? 0));
  switch (`${from[0]}${to[0]}`) {
    case 'ul': return [[196, SKY], [196, GATE - 5]];
    case 'lu': return [[204, GATE - 5], [204, SKY]];
    case 'lw': return [[196, GATE + 5], [196, AVENUE - 3], [x - 5, AVENUE - 3], [x - 5, 158]];
    case 'wl': return [[x + 23, FRONT - 6], [x + 23, AVENUE + 3], [204, AVENUE + 3], [204, GATE + 5]];
    case 'wd': return [[x + 10, FRONT + 28], [x + 10, BACK_ST - 3], [196, BACK_ST - 3], [196, BACK_ST + 14]];
    default: return [[272, 356], [297, 356], [297, BACK_ST + 3], [x + 18, BACK_ST + 3], [x + 18, FRONT + 28]];
  }
}
const lanes = new Map<string, { pts: Pt[]; at: number[] }>();
function lane(from: string, to: string) {
  const key = `${from}>${to}`;
  let l = lanes.get(key);
  if (!l) {
    const pts = route(from, to);
    const at = [0];
    for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    lanes.set(key, (l = { pts, at }));
  }
  return l;
}
/** How long the street from one part to another is, there and back halved. */
export const streetLength = (from: string, to: string): number => (lane(from, to).at.at(-1)! + lane(to, from).at.at(-1)!) / 2;
/** The point `d` along a lane, and which stretch it is on. */
function along({ pts, at }: { pts: Pt[]; at: number[] }, d: number): [number, number, number] {
  let i = 1;
  while (i < at.length - 1 && at[i] < d) i++;
  const k = Math.max(0, Math.min(1, (d - at[i - 1]) / (at[i] - at[i - 1] || 1)));
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k, i];
}

/** The marked places where requests wait, nearest the door first: 60 above each web server, 40 above the database. */
const webPlace = (x: number, i: number): Pt => [x - 5 + ((i % 6) - 2.5) * 5.6, 209 - Math.floor(i / 6) * 5.3];
const dbPlace = (i: number): Pt => [200 + ((i % 10) - 4.5) * 15.4, 327 - Math.floor(i / 10) * 11];

function street(c: Ctx, pts: readonly Pt[], wide = 15): void {
  c.lineJoin = 'miter';
  for (const [color, w] of [['rgba(168, 192, 226, 0.1)', wide + 4], ['#141f35', wide]] as const) {
    c.strokeStyle = color; c.lineWidth = w;
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  }
}

function town(c: Ctx, rate: number): void {
  c.fillStyle = ramp(c, 0, 0, 0, SKY, [[0, '#111b33'], [0.5, '#263c62'], [1, '#6f8fb5']]);
  c.fillRect(0, 0, W, SKY + 1);
  const rng = makeRng(41);
  for (let x = -6; x < W; ) {
    const [w, h] = [11 + rng() * 17, 13 + rng() * 18];
    c.fillStyle = '#3a557d'; c.fillRect(x, SKY - h, w, h); x += w + 1;
  }
  for (let x = -4; x < W; ) {
    const [w, h] = [14 + rng() * 16, 8 + rng() * 16];
    const wall = x + w > 188 && x < 212 ? 0 : h;
    c.fillStyle = '#16233c'; c.fillRect(x, SKY - wall, w, wall);
    // A window is lit for a reader who is asking: more requests, more lights.
    for (let wy = SKY - wall + 3; wy < SKY - 3; wy += 4.6) for (let wx = x + 3; wx < x + w - 3; wx += 4.4) if (rng() < (0.75 * rate) / 700) { c.fillStyle = fade(LIT.request, 0.6 + rng() * 0.4); c.fillRect(wx, wy, 2.2, 2.6); }
    x += w + 1.5;
  }
}

function ground(c: Ctx, webs: number): void {
  c.fillStyle = ramp(c, 0, SKY, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, SKY, W, H - SKY);
  const xs = Array.from({ length: webs }, (_, i) => plotX(i));
  const [lo, hi] = [Math.min(196, ...xs.map((x) => x - 5)), Math.max(204, ...xs.map((x) => x + 23))];
  // Side streets, barely there, so the ground is a town and not a board.
  c.fillStyle = 'rgba(8, 13, 26, 0.17)';
  for (let k = 0; k < 7; k++) c.fillRect(12.5 + k * 62, AVENUE + 8, 3, H);
  for (const y of [182, 250, 341]) c.fillRect(0, y, W, 3);
  // The light of the readers' town, falling off over the first streets.
  c.fillStyle = ramp(c, 0, SKY, 0, SKY + 46, [[0, 'rgba(111, 143, 181, 0.3)'], [1, 'rgba(111, 143, 181, 0)']]);
  c.fillRect(0, SKY, W, 46);
  glow(c, 200, 262, 240, '#5277ad', 0.3, 0.75);
  // Streets, under everything.
  street(c, [[lo - 7, AVENUE], [hi + 7, AVENUE]]);
  street(c, [[Math.min(200, ...xs.map((x) => x + 14)) - 9, BACK_ST], [304, BACK_ST]]);
  street(c, [[200, SKY], [200, AVENUE + 6]]);
  street(c, [[200, BACK_ST - 6], [200, BACK_ST + 18]]);
  street(c, [[297, BACK_ST - 7], [297, 356], [262, 356]], 11);
  for (const x of xs) { street(c, [[x - 5, AVENUE - 7], [x - 5, 160]], 10); street(c, [[x + 23, AVENUE + 6], [x + 23, FRONT]], 8); street(c, [[x + 14, FRONT + 20], [x + 14, BACK_ST + 7]], 15); }
  c.fillStyle = '#141f35';
  c.fillRect(200 - 6.7, AVENUE - 7, 13.4, 13.4); c.fillRect(200 - 6.7, BACK_ST - 6, 13.4, 13); c.fillRect(292, BACK_ST - 6.7, 10, 13.4);
  for (const x of xs) { c.fillRect(x - 9.2, AVENUE - 6.6, 8.4, 13.6); c.fillRect(x + 19.8, AVENUE - 6.6, 6.4, 13.6); c.fillRect(x + 7.3, BACK_ST - 6.8, 13.4, 13); }
  // Plots: a yard of marked places over each web server, an empty one where none stands yet.
  for (let i = 0; i < 6; i++) {
    const x = plotX(i);
    if (i >= webs) {
      c.strokeStyle = 'rgba(180, 200, 230, 0.28)'; c.lineWidth = 1; c.setLineDash([3, 3]); c.strokeRect(x - 24, FRONT, 48, 28); c.setLineDash([]);
      continue;
    }
    c.fillStyle = 'rgba(12, 19, 35, 0.55)'; c.fillRect(x - 23, 157, 36, 56);
    c.fillStyle = 'rgba(180, 200, 230, 0.2)';
    for (let k = 0; k < 60; k++) { const [px, py] = webPlace(x, k); c.fillRect(px - 0.7, py - 0.7, 1.4, 1.4); }
  }
}

/** The gate of the balancer: a low ring the street runs through. */
function gate(c: Ctx): void {
  c.fillStyle = 'rgba(8, 12, 24, 0.45)'; c.beginPath(); c.ellipse(202, GATE + 3, 19, 9, 0, 0, 7); c.fill();
  c.fillStyle = '#47597a'; c.beginPath(); c.ellipse(200, GATE + 1, 17, 8, 0, 0, 7); c.fill();
  c.fillStyle = '#64789c'; c.beginPath(); c.ellipse(200, GATE - 1.5, 17, 8, 0, 0, 7); c.fill();
  c.fillStyle = '#121c30'; c.beginPath(); c.ellipse(200, GATE - 1.5, 11, 4.8, 0, 0, 7); c.fill();
}

/** How lit each window is, easing on and off as work comes and goes. */
const glowOf = new WeakMap<Part, number[]>();
function lights(p: Part): number[] {
  const now = glowOf.get(p) ?? Array.from({ length: p.servers }, () => 0);
  now.forEach((v, i) => (now[i] = v + ((i < p.busy ? 1 : 0) - v) * 0.3));
  glowOf.set(p, now);
  return now;
}

export function drawFlow(c: Ctx, art: Stage, sys: System, webs: number, rate: number, full: boolean): void {
  art.still(c, 'town', (k) => town(k, rate), { key: rate, box: [0, 0, W, SKY + 1] });
  art.still(c, 'ground', (k) => ground(k, webs), { key: webs, box: [0, SKY, W, H - SKY] });
  const db = sys.part('db');

  // The database's yard turns red-edged when every place is taken.
  c.fillStyle = 'rgba(12, 19, 35, 0.6)'; c.fillRect(119, 287, 162, 48);
  if (full) { c.strokeStyle = LIT.error; c.lineWidth = 2; c.strokeRect(119, 287, 162, 48); }
  c.strokeStyle = 'rgba(180, 200, 230, 0.3)'; c.lineWidth = 0.9;
  for (let i = 0; i < db.queue; i++) { const [x, y] = dbPlace(i); c.beginPath(); c.arc(x, y, 3.1, 0, 7); c.stroke(); }

  // Lights in the street, each with the streak of its speed.
  const ends: [number, number, LitKey][] = [];
  c.lineCap = 'round';
  for (const w of sys.wires) {
    const l = lane(w.from, w.to);
    const d = Math.min(1, (sys.now - w.sent) / (w.arrive - w.sent)) * l.at[l.at.length - 1];
    const [x, y, leg] = along(l, d);
    const [x0, y0] = along(l, Math.max(l.at[leg - 1], d - 18));
    c.strokeStyle = fade(LIT[w.what], 0.45); c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x, y); c.stroke();
    ends.push([x, y, w.what]);
  }
  for (const [x, y, what] of ends) {
    spark(c, x, y, what, what === 'error' ? 3.2 : 2.5);
    if (what === 'error') { c.strokeStyle = '#3a0f0c'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 1.6, y - 1.6); c.lineTo(x + 1.6, y + 1.6); c.moveTo(x + 1.6, y - 1.6); c.lineTo(x - 1.6, y + 1.6); c.stroke(); }
  }
  gate(c);

  for (let i = 0; i < webs; i++) {
    const p = sys.part(`w${i}`);
    const x = plotX(i);
    const lit = lights(p);
    const warm = lit.reduce((a, b) => a + b, 0) / lit.length;
    const crowd = p.waiting.length / p.queue;
    if (crowd > 0.1) glow(c, x - 5, 194, 52, LIT.busy, 0.42 * crowd);
    glow(c, x, FRONT + 30, 44, LIT.busy, 0.5 * warm, 0.42);
    p.waiting.forEach((_, k) => spark(c, ...webPlace(x, k), 'busy', 1.75));
    tower(c, { x: x - 24, y: FRONT, w: 48, h: 28, deep: 8, windows: lit });
    // The cooling on the roof.
    c.fillStyle = 'rgba(20, 30, 50, 0.45)'; for (const at of [-12, 2, 16]) c.fillRect(x + at, FRONT - 4.4, 9, 2.4);
  }

  const lit = lights(db);
  const warm = lit.reduce((a, b) => a + b, 0) / lit.length;
  if (db.waiting.length > 4) glow(c, 200, 312, 110, LIT.busy, (0.3 * db.waiting.length) / db.queue, 0.5);
  glow(c, 200, 388, 130, LIT.busy, 0.5 * warm, 0.24);
  db.waiting.forEach((_, k) => spark(c, ...dbPlace(k), 'busy', 3.1));
  tower(c, { x: 130, y: 347, w: 140, h: 38, deep: 15, windows: lit, color: mixHex('#5d7294', LIT.data), drum: true });
}

/** Halfway between two colors, as #rrggbb. */
function mixHex(a: string, b: string): string {
  return `#${mix(a, b, 0.5).match(/\d+/g)!.slice(0, 3).map((v) => Number(v).toString(16).padStart(2, '0')).join('')}`;
}
