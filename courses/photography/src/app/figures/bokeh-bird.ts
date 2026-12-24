// The painted bluebird of the bokeh figure, on its branch: a western bluebird
// built the way a bird is, a round body worked out as a surface under a light,
// then laid with feathers from the tail up, each over the last. Lengths are
// millimeters, x right and y down from where it grips the branch.

import { makeRng } from 'didactics/rng';
import type { Ctx } from '../../../../../models/diagram-art/src/stage';

type V2 = readonly [number, number];
type Rgb = readonly [number, number, number];

const hex = (s: string): Rgb => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const lerp = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: Rgb, a = 1) => `rgba(${c.map((v) => Math.round(Math.max(0, Math.min(255, v)))).join(',')},${a})`;
const step = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A paint's dark, middle and light, by how much light falls on it (0 to 1). */
type Paint = readonly [Rgb, Rgb, Rgb];
const paint = (a: string, b: string, c: string): Paint => [hex(a), hex(b), hex(c)];
const lit = (p: Paint, l: number): Rgb => (l < 0.5 ? lerp(p[0], p[1], Math.max(0, l) * 2) : lerp(p[1], p[2], Math.min(1, (l - 0.5) * 2)));

const BLUE = paint('#14244f', '#2f60b6', '#86b4f2');
const RUST = paint('#5c2410', '#bd5a22', '#f0a05a');
const BELLY = paint('#6b6468', '#b4aaa4', '#f1e7da');
const SLATE = paint('#10162a', '#2a3b62', '#6f8fc4');

// ---- The body: ellipsoids melted together ----------------------------------

const PARTS: readonly (readonly [number, number, number, number, number])[] = [ // x, y, half width, half height, lean
  [19.5, -86, 15.2, 13.4, 0.12], [12, -69, 18.5, 17, 0.3], [11, -47, 24, 26, 0.2], [3, -25, 21, 21, 0.5], [-13, -9, 10.5, 17, 0.62], [-22, 6, 5.5, 14, 0.52],
];
const LEANS = PARTS.map(([x, y, rx, ry, lean]) => ({ x, y, rx, ry, cos: Math.cos(lean), sin: Math.sin(lean), least: Math.min(rx, ry) }));
/** How far inside the body's edge a point is, about, mm (negative outside). */
function inside(x: number, y: number, melt = 2.6): number {
  let s = 0;
  for (let i = 0; i < LEANS.length; i++) {
    const p = LEANS[i];
    const dx = x - p.x, dy = y - p.y;
    const u = (dx * p.cos + dy * p.sin) / p.rx, v = (dy * p.cos - dx * p.sin) / p.ry;
    s += Math.exp(((1 - Math.sqrt(u * u + v * v)) * p.least) / melt);
  }
  return Math.log(s) * melt;
}
/** How much light falls on the body there, 0 to 1, and the way its edge lies. */
function light(x: number, y: number): { d: number; l: number; out: V2 } {
  const height = (d: number) => { const q = 1 - Math.max(0, Math.min(1, d / 25)); return 23 * (1 - q ** 2.2); };
  const d = inside(x, y);
  const [gx, gy] = [inside(x + 0.8, y) - inside(x - 0.8, y), inside(x, y + 0.8) - inside(x, y - 0.8)];
  const [hx, hy] = [(height(inside(x + 1.2, y, 6) - 4) - height(inside(x - 1.2, y, 6) - 4)) / 2.4, (height(inside(x, y + 1.2, 6) - 4) - height(inside(x, y - 1.2, 6) - 4)) / 2.4];
  const len = Math.hypot(hx, hy, 1);
  const key = Math.max(0, (hx * -0.5 + hy * 0.66 + 0.56) / len);
  // The bright sky behind wraps round the edge of the back.
  const rim = Math.max(0, (hx * 0.9 + hy * 0.3 - 0.95) / len) * 0.9;
  const g = Math.hypot(gx, gy) || 1;
  return { d, l: 0.02 + 0.84 * key + rim, out: [-gx / g, -gy / g] };
}

/** The bird's color there: blue hood and back, rust breast and shoulder, gray belly. */
function coat(x: number, y: number, l: number, n: number): Rgb {
  const back = -4 - (y + 70) * 0.27;                        // left of this it is blue
  const bib = -66 + (x - 12) * -0.12 + n * 3;                // above this too
  const rust = step(-1.5, 2.5, y - bib) * step(-2, 3, x - back + n * 2);
  const belly = Math.max(step(-27, -13, y + (x - 4) * -0.42 + n * 4) * step(-34, -16, x), step(-12, -4, y));
  const mantle = step(-74, -60, y + n * 5) * step(-10, 2, x + n * 4) * 0.42;
  let c = lerp(lit(BLUE, l), lit(RUST, l), Math.max(rust, mantle * (1 - rust)));
  c = lerp(c, lit(BELLY, l), belly);
  return c;
}

/** The body in four sittings, so that no frame waits long for it. */
function body(): ((c: Ctx) => void)[] {
  const rng = makeRng(11);
  // Underpaint, then feathers from the tail to the head, so each lies over the one behind it.
  const rows: { x: number; y: number }[] = [];
  const under = (from: number, to: number) => (c: Ctx) => { for (let y = from; y < to; y += 0.75) for (let x = -34; x < 38; x += 0.75) {
    const d = inside(x, y);
    if (d < 0.1) continue;
    if (d > 1.4) {
      c.fillStyle = css(coat(x, y, light(x, y).l * 0.86, 0));
      c.fillRect(x - 0.5, y - 0.5, 1.1, 1.1);
    }
    if (rng() < (d < 3 ? 1 : 0.82)) rows.push({ x: x + rng() - 0.5, y: y + rng() - 0.5 });
  } };
  const sort = () => rows.sort((a, b) => (b.y - b.x * 0.35) - (a.y - a.x * 0.35) + (a.x * 7.13 % 1));
  const feathers = (from: number, to: number) => (c: Ctx) => { c.lineCap = 'round'; if (!from) sort(); for (const { x, y } of rows.slice(from * rows.length, to * rows.length)) {
    const { d, l, out } = light(x, y);
    if (d < 0.2) continue;
    const head = 1 - step(-80, -66, y);
    // Feathers lie away from the bill on the head and down the body below it.
    const [bx, by] = [x - 35, y + 86];
    const b = Math.hypot(bx, by) || 1;
    let [dx, dy] = [-0.36 * (1 - head) + (bx / b) * head, 0.93 * (1 - head) + (by / b) * head];
    const edge = Math.max(0, 1 - d / 5) * 0.2;
    dx += out[0] * edge; dy += out[1] * edge;
    const a = Math.atan2(dy, dx) + (rng() - 0.5) * 0.5;
    const long = (1.7 + 2.9 * (1 - head) + (y > -30 ? 2 : 0)) * (0.7 + rng() * 0.6);
    const tone = l + (rng() - 0.5) * 0.24;
    c.strokeStyle = css(coat(x, y, tone, (rng() - 0.5) * 2), 0.8);
    c.lineWidth = (0.28 + rng() * 0.42) * (0.6 + 0.4 * Math.min(1, d / 5));
    c.beginPath(); c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(a) * long * 0.6, y + Math.sin(a) * long * 0.6, x + Math.cos(a + 0.18) * long, y + Math.sin(a + 0.18) * long);
    c.stroke();
  } };
  return [under(-104, -44), under(-44, 24), feathers(0, 0.5), feathers(0.5, 1)];
}

// ---- Flight feathers, one at a time ------------------------------------------

/** One feather from its base to its tip, bowed by `bow`, its upper edge catching the light. */
function feather(c: Ctx, [x0, y0]: V2, [x1, y1]: V2, wide: number, bow: number, p: Paint, l: number, edge: Rgb): void {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const len = Math.hypot(dx, dy);
  c.save();
  c.translate(x0, y0);
  c.rotate(Math.atan2(dy, dx));
  const w = wide / 2;
  const vane = () => {
    c.beginPath();
    c.moveTo(0, -w * 0.5);
    c.bezierCurveTo(len * 0.3, -w + bow, len * 0.75, -w + bow, len * 0.96, -w * 0.5);
    c.quadraticCurveTo(len * 1.02, 0, len * 0.93, w * 0.72);
    c.bezierCurveTo(len * 0.7, w * 1.05 + bow, len * 0.3, w + bow, 0, w * 0.5);
    c.closePath();
  };
  c.shadowColor = 'rgba(6,10,24,0.6)';
  c.shadowBlur = wide * 1.3;
  c.shadowOffsetY = wide * 0.5;
  const g = c.createLinearGradient(0, -w, 0, w);
  g.addColorStop(0, css(lit(p, l + 0.2))); g.addColorStop(0.3, css(lit(p, l))); g.addColorStop(0.56, css(lit(p, l - 0.12))); g.addColorStop(1, css(lit(p, l - 0.3)));
  c.fillStyle = g;
  vane(); c.fill();
  c.shadowColor = 'transparent';
  c.clip();
  // Barbs, slanting back from the shaft.
  c.lineWidth = 0.22;
  const rng = makeRng(Math.round(Math.abs(x0 * 31 + y1 * 17)) + 1);
  for (let x = -2; x < len; x += 0.42) {
    c.strokeStyle = css(lit(p, l + (rng() - 0.5) * 0.5), 0.34);
    c.beginPath(); c.moveTo(x, bow * 0.7); c.lineTo(x + w * 0.9, -w * 1.1 + bow * 0.7); c.moveTo(x, bow * 0.7); c.lineTo(x + w * 1.1, w * 1.2 + bow * 0.7); c.stroke();
  }
  c.strokeStyle = css(lit(p, l - 0.5), 0.8); c.lineWidth = 0.4;
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, bow, len * 0.97, 0); c.stroke();
  // The pale outer edge.
  c.strokeStyle = css(edge, 0.6); c.lineWidth = 0.42;
  c.beginPath(); c.moveTo(0, -w * 0.5); c.bezierCurveTo(len * 0.3, -w + bow, len * 0.75, -w + bow, len * 0.96, -w * 0.5); c.quadraticCurveTo(len * 1.02, 0, len * 0.93, w * 0.72); c.stroke();
  c.restore();
}

function tail(c: Ctx): void {
  const edge = hex('#8db7ee');
  for (let i = 0; i < 5; i++) feather(c, [-17 - i * 0.6, 2 + i], [-47 + i * 3.1, 55 + i * 1.6], 7.6, 0.6, i === 4 ? BLUE : SLATE, 0.36 + i * 0.06, edge);
}

function wing(c: Ctx): void {
  const edge = hex('#7fa9e6');
  // Primaries, the dark blade of the folded wing.
  for (let i = 0; i < 6; i++) feather(c, [-14 + i * 0.7, -26 - i * 1.4], [-37 + i * 1.7, 20 - i * 6.2], 5.6, -0.6, SLATE, 0.34 + i * 0.03, edge);
  // Secondaries.
  for (let i = 0; i < 6; i++) feather(c, [-9 + i * 1.6, -38 - i * 0.6], [-25 + i * 3.7, -8 - i * 3], 6.4, -0.8, BLUE, 0.3 + i * 0.045, hex('#8fb8f0'));
  // Coverts: three rows, each shorter.
  for (let i = 0; i < 6; i++) feather(c, [-11 + i * 2.7, -48 - i * 0.7], [-15 + i * 4.1, -31 - i * 1.1], 6.2, -0.5, BLUE, 0.4 + i * 0.05, hex('#9cc2f5'));
  for (let i = 0; i < 5; i++) feather(c, [-10 + i * 2.9, -56 - i * 0.6], [-13 + i * 4, -43.5 - i], 5.8, -0.4, BLUE, 0.46 + i * 0.05, hex('#a8caf6'));
  const rng = makeRng(23);
  for (let i = 0; i < 620; i++) {
    const t = rng();
    const [x, y] = [-11 + t * 18 + (rng() - 0.5) * 5, -67 + rng() * 15 - t * 1.4];
    const { d, l } = light(x, y);
    if (d < 1) continue;
    const warm = step(0.5, 1.1, t + (rng() - 0.5) * 0.7) * 0.75;
    c.strokeStyle = css(lerp(lit(BLUE, l + 0.02 + (rng() - 0.5) * 0.34), lit(RUST, l), warm), 0.75);
    c.lineWidth = 0.5 + rng() * 0.6;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 0.8, y + 2.4, x - 1.8, y + 4.4); c.stroke();
  }
}

function face(c: Ctx): void {
  // Dark lores, from the bill to the eye.
  c.save();
  c.filter = 'blur(1.6px)';
  c.fillStyle = 'rgba(12,18,40,0.72)';
  c.beginPath(); c.ellipse(29.5, -87.4, 5.6, 2.1, -0.06, 0, 7); c.fill();
  c.restore();
  // The bill: short, slim, the upper half just over the lower.
  c.beginPath(); c.moveTo(32, -89.6); c.bezierCurveTo(36.6, -89.8, 41.4, -88, 44.6, -84.9); c.bezierCurveTo(43.9, -84.5, 43.2, -84.6, 42.5, -84.9); c.lineTo(32, -85.8); c.closePath();
  const g = c.createLinearGradient(0, -91, 0, -84.5);
  g.addColorStop(0, '#6d7484'); g.addColorStop(0.35, '#2a2d36'); g.addColorStop(1, '#101116');
  c.fillStyle = g; c.fill();
  c.beginPath(); c.moveTo(32, -85.7); c.lineTo(42.5, -84.8); c.bezierCurveTo(39.4, -83.1, 36, -82.6, 32, -83); c.closePath(); c.fillStyle = '#17181e'; c.fill();
  c.strokeStyle = 'rgba(150,158,176,0.6)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(33.4, -83.6); c.quadraticCurveTo(37.4, -83.4, 40.6, -84.5); c.stroke();
  c.fillStyle = '#07080b'; c.beginPath(); c.ellipse(35.2, -88, 1.1, 0.5, 0.1, 0, 7); c.fill();
  // Feathers coming down over its base.
  const rng = makeRng(5);
  for (let i = 0; i < 40; i++) {
    const y = -91 + rng() * 9;
    c.strokeStyle = css(lit(BLUE, 0.3 + rng() * 0.3), 0.8); c.lineWidth = 0.5;
    c.beginPath(); c.moveTo(31 + rng() * 2, y); c.lineTo(28 + rng() * 2, y + (y + 86.5) * 0.12); c.stroke();
  }
  // The eye: dark brown, wet, with the sky in it.
  const [ex, ey] = [23.2, -88.6];
  c.fillStyle = 'rgba(10,16,36,0.85)'; c.beginPath(); c.ellipse(ex, ey, 4.1, 3.7, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(168,198,240,0.4)'; c.lineWidth = 0.36; c.beginPath(); c.arc(ex, ey, 3.75, 0.4, 2.4); c.stroke();
  const e = c.createRadialGradient(ex + 0.8, ey + 1.2, 0.2, ex, ey, 3.6);
  e.addColorStop(0, '#5a3522'); e.addColorStop(0.55, '#1c0f0b'); e.addColorStop(1, '#050406');
  c.fillStyle = e; c.beginPath(); c.arc(ex, ey, 3.2, 0, 7); c.fill();
  c.fillStyle = 'rgba(190,214,250,0.45)'; c.beginPath(); c.ellipse(ex - 0.2, ey - 1.9, 2, 0.75, 0, 0, 7); c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex + 1.15, ey - 1.35, 0.82, 0, 7); c.fill();
}

/** Feet, gripping the branch, whose top is at y = 0. */
function feet(c: Ctx): void {
  c.lineCap = 'round';
  for (const x of [-3.5, 9]) {
    for (const [dark, w] of [['#0c0b0d', 2.3], ['#3a353a', 1.2]] as const) {
      c.strokeStyle = dark;
      c.lineWidth = w;
      const o = w < 2 ? -0.4 : 0;
      c.beginPath(); c.moveTo(x + 1 + o, -12); c.lineTo(x + o, -1.6); c.stroke();
      for (const k of [-3.4, 0, 3.4]) { c.beginPath(); c.moveTo(x + o, -1.8 + o); c.quadraticCurveTo(x + k * 0.9 + 1.4 + o, -2.6 + o, x + k + 2 + o, 2.4); c.stroke(); }
    }
    c.strokeStyle = '#08080a'; c.lineWidth = 0.9;
    for (const k of [-3.4, 0, 3.4]) { c.beginPath(); c.moveTo(x + k + 2, 2.4); c.quadraticCurveTo(x + k + 2.4, 4.4, x + k + 1.4, 5.6); c.stroke(); }
  }
}

// ---- The branch ----------------------------------------------------------------

/** A limb through points, `w0` to `w1` thick: gray weathered bark laid along it, round under the light. */
function limb(c: Ctx, pts: readonly V2[], w0: number, w1: number, seed: number): void {
  const rng = makeRng(seed);
  const n = 90;
  const run: [number, number, number][] = [];
  const at = (t: number): V2 => {
    const u = t * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(u));
    const k = u - i;
    const p = (j: number) => pts[Math.max(0, Math.min(pts.length - 1, j))];
    const f = (a: number, b: number, d: number, e: number) => 0.5 * (2 * b + (d - a) * k + (2 * a - 5 * b + 4 * d - e) * k * k + (3 * b - a - 3 * d + e) * k * k * k);
    return [f(p(i - 1)[0], p(i)[0], p(i + 1)[0], p(i + 2)[0]), f(p(i - 1)[1], p(i)[1], p(i + 1)[1], p(i + 2)[1])];
  };
  const knob = Array.from({ length: 12 }, () => rng());
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const bump = 1 + 0.16 * Math.sin(t * 31 + seed) * knob[Math.floor(t * 11)] + 0.09 * Math.sin(t * 77);
    const [x, y] = at(t);
    run.push([x, y, ((w0 + (w1 - w0) * t) / 2) * bump]);
  }
  const normal = (i: number): V2 => {
    const [a, b] = [run[Math.max(0, i - 1)], run[Math.min(n, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  };
  c.beginPath();
  run.forEach(([x, y, r], i) => { const [nx, ny] = normal(i); if (i) c.lineTo(x - nx * r, y - ny * r); else c.moveTo(x - nx * r, y - ny * r); });
  for (let i = n; i >= 0; i--) { const [x, y, r] = run[i]; const [nx, ny] = normal(i); c.lineTo(x + nx * r, y + ny * r); }
  c.closePath();
  c.fillStyle = '#4d423d';
  c.fill();
  c.save();
  c.clip();
  c.lineCap = 'round';
  const bark = paint('#1d1719', '#6e6058', '#dccbb6');
  const strokes = Math.round(26 * (w0 + w1) * (pts.length / 3) * 2.4);
  for (let k = 0; k < strokes; k++) {
    const i = Math.floor(rng() * (n - 3));
    const v = rng() * 2 - 1;
    const [a, b, d] = [run[i], run[i + 1], run[Math.min(n, i + 2 + Math.floor(rng() * 4))]];
    const [nx, ny] = normal(i);
    const l = 0.42 - v * 0.5 - v * v * 0.12 + (rng() - 0.5) * 0.42;
    const mossy = v < 0 && rng() < 0.16;
    c.strokeStyle = css(mossy ? lerp(lit(bark, l), hex('#a9b06a'), 0.5) : lit(bark, l), 0.72);
    c.lineWidth = 0.3 + rng() * 0.75;
    const w = (rng() - 0.5) * 0.12;
    c.beginPath(); c.moveTo(a[0] + nx * a[2] * v, a[1] + ny * a[2] * v);
    c.quadraticCurveTo(b[0] + nx * b[2] * (v + w), b[1] + ny * b[2] * (v + w), d[0] + nx * d[2] * v, d[1] + ny * d[2] * v);
    c.stroke();
  }
  c.restore();
}

/** Beard lichen and crusts on the branch. */
function lichen(c: Ctx, x: number, y: number, size: number, seed: number): void {
  const rng = makeRng(seed);
  c.lineCap = 'round';
  for (let i = 0; i < size * 16; i++) {
    const a = Math.PI * (0.05 + rng() * 0.9) + (rng() < 0.3 ? Math.PI : 0);
    const r = size * (0.35 + rng() * 0.75) * (a > Math.PI ? 0.5 : 1);
    const [x0, y0] = [x + (rng() - 0.5) * size, y + (rng() - 0.5) * size * 0.3];
    c.strokeStyle = css(lerp(hex('#5b6b4c'), hex('#dbe6b6'), rng() ** 1.3), 0.8);
    c.lineWidth = 0.25 + rng() * 0.4;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + Math.cos(a) * r * 0.7 + (rng() - 0.5) * 2, y0 + Math.sin(a) * r * 0.5, x0 + Math.cos(a) * r, y0 + Math.sin(a) * r); c.stroke();
  }
}

/** The branch's drops of water, mm: they hang at its underside. */
export const DROPS: readonly V2[] = [[-63, 19.5], [44, 6.2], [93, 0.5], [118, 34.5], [-112, 30]];

/** The bird on its branch, in the order it is painted, a sitting at a time. */
export const birdParts = (): ((c: Ctx) => void)[] => [(c) => {
  tail(c);
  const main: V2[] = [[-190, 28], [-130, 20], [-80, 12], [-30, 7], [15, 5.5], [60, 0], [110, -10], [165, -31], [200, -42]];
  limb(c, [[70, -1], [92, 14], [120, 31], [158, 40]], 5.2, 1.8, 7);
  limb(c, [[-120, 18], [-108, -8], [-112, -36], [-101, -62]], 5.4, 1.6, 9);
  limb(c, [[-110, -28], [-124, -46], [-131, -66]], 2.4, 1.1, 12);
  limb(c, [[122, 32], [140, 26], [160, 27]], 2.2, 1, 15);
  limb(c, main, 17, 4.6, 3);
  limb(c, [[118, -11], [130, -30], [147, -50]], 3.4, 1.3, 21);
  lichen(c, -86, 6, 9, 1); lichen(c, -140, 14, 11, 2); lichen(c, 72, -4, 6, 3); lichen(c, -109, -30, 6, 4); lichen(c, 134, -20, 5, 6); lichen(c, 104, 22, 5, 8);
  // The bird's own shadow where it sits.
  c.save(); c.filter = 'blur(3px)'; c.fillStyle = 'rgba(16,10,14,0.5)'; c.beginPath(); c.ellipse(0, 6, 26, 4, -0.06, 0, 7); c.fill(); c.restore();
  feet(c);
}, ...body(), (c) => {
  // The wing's shadow on the flank.
  c.save(); c.globalCompositeOperation = 'source-atop'; c.filter = 'blur(7px)'; c.strokeStyle = 'rgba(50,16,12,0.55)'; c.lineWidth = 4; c.beginPath(); c.moveTo(9, -52); c.quadraticCurveTo(4, -34, -14, -12); c.stroke(); c.restore();
  wing(c);
  face(c);
}];
