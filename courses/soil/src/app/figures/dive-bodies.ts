// The bodies of the dive, painted at any size: each is clear flesh with the
// light behind it, bright at the rim, as a microscope shows them. Lengths are
// in units of the picture unless a name says µm.

import { makeRng } from 'didactics/rng';
import { SIZE } from '../../core/rhizosphere';
import { fade, mix, sweep } from '../../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../../models/diagram-art/src/stage';
import { burrowY, trackX } from './dive-place';
import type { Pt } from './look';

/** Bacteria in the clay red of the lesson's words, grazers in its water blue and silt green, ammonium in the green of growth. */
export const HUE = { bacterium: '#ff9468', protozoan: '#8fe0e4', nematode: '#d5dfa0', sugar: '#ffd98a', nitrogen: '#a6f26a', clay: '#b0502c' } as const;

const made = new Map<string, HTMLCanvasElement | null>();
/** A picture painted once and copied after. */
function kept(name: string, w: number, h: number, draw: (c: Ctx) => void): HTMLCanvasElement | null {
  let k = made.get(name);
  if (k === undefined) {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [w, h];
    const c = canvas.getContext?.('2d') ?? null;
    if (c) draw(c);
    made.set(name, (k = c ? canvas : null));
  }
  return k;
}

/** A rod with round ends, `l` by `w`, about (0, 0). */
const rod = (c: Ctx, l: number, w: number) => { c.beginPath(); c.arc(-l / 2 + w / 2, 0, w / 2, Math.PI / 2, -Math.PI / 2); c.arc(l / 2 - w / 2, 0, w / 2, -Math.PI / 2, Math.PI / 2); c.closePath(); };

const RATIO = SIZE.bacterium.wide / SIZE.bacterium.long;
const ease = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Soft noise, 0 to 1, over a lattice of its own. */
function cloud(seed: number): (x: number, y: number) => number {
  const rng = makeRng(seed);
  const at = Array.from({ length: 1024 }, () => rng());
  return (x, y) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [ease(0, 1, x - i), ease(0, 1, y - j)];
    const g = (a: number, b: number) => at[((a & 31) + (b & 31) * 32) & 1023];
    return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v;
  };
}

/** One bacterium `px` pixels long on a canvas 1.6 times that, worked out pixel by pixel as clear flesh lit from behind. Kinds: bent, straight, about to divide, short. */
const cell = (px: number, lit: number, kind: number) => kept(`b${px}-${lit}-${kind}`, Math.round(px * 1.6), px, (c) => {
  const [w, h] = [Math.round(px * 1.6), px];
  const pic = c.createImageData(w, h);
  const n = cloud(kind + 31);
  const [bend, pinch, stub] = [[0.34, 0, 0], [0.06, 0, 0], [0.12, 0.42, 0], [0.1, 0, 0.09]][kind];
  const soft = 1.6 / px;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i + 0.5 - w / 2) / px;
    const y = (j + 0.5 - h / 2) / px - bend * (x * x - 0.07);
    const half = (RATIO / 2) * (1 - pinch * Math.exp(-((x / 0.075) ** 2)) + 0.05 * (n(x * 5 + 9, 3) - 0.5));
    const t = Math.hypot(Math.max(0, Math.abs(x) - (0.5 - stub - RATIO / 2)), y) / half;
    const z = Math.sqrt(Math.max(0, 1 - t * t));
    // The coil of DNA down the middle, pale; the flesh, mottled; stored grains, bright.
    const fold = n(x * 11 + 40, y * 13) * 0.55 + n(x * 26, y * 30 + 7) * 0.45;
    const coil = 0.7 * ease(0.26, 0.8, fold + 0.3 * ease(0.85, 0.1, t) - 0.18 + (kind === 2 ? -0.5 * Math.exp(-((x / 0.08) ** 2)) : 0));
    const mottle = n(x * 60 + 3, y * 60) * 0.5 + n(x * 28, y * 28) * 0.5;
    const store = ease(0.8, 0.9, n(x * 22 + 70, y * 22 + 5)) * z;
    const rim = ease(0.72, 0.95, t);
    const line = Math.exp(-(((t - 0.8) / 0.045) ** 2));
    const shine = Math.exp(-(((y / half + 0.52) / 0.13) ** 2)) * ease(0.42, 0.26, Math.abs(x)) * 0.5;
    const glow = lit ? 1 : 0.42;
    const rgb = [
      0.4 + 0.3 * z * mottle + 0.3 * coil * z + 0.5 * rim + 0.32 * store + shine - 0.16 * line,
      0.115 + 0.17 * z * mottle + 0.3 * coil * z + 0.33 * rim + 0.25 * store + shine - 0.1 * line,
      0.06 + 0.1 * z * mottle + 0.17 * coil * z + 0.19 * rim + 0.14 * store + shine * 0.9 - 0.06 * line,
    ];
    const inside = ease(1 + soft / half, 1 - soft / half, t);
    const slime = Math.exp(-Math.max(0, t - 1) * 3.4) * 0.26 * ease(2.3, 1.2, t);
    const a = inside * (0.86 + 0.12 * rim) + (1 - inside) * slime;
    const k = (j * w + i) * 4;
    const out = lit ? [1, 0.5, 0.26] : [0.42, 0.32, 0.3];
    for (let q = 0; q < 3; q++) pic.data[k + q] = 255 * Math.min(1, inside * rgb[q] * glow + (1 - inside) * out[q]);
    pic.data[k + 3] = 255 * a;
  }
  c.putImageData(pic, 0, 0);
});

export function drawBacterium(c: Ctx, x: number, y: number, turn: number, long: number, k: number, o: { lit: number; near: number; wag: number | null; seed: number }): void {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  if (o.wag !== null && k > 2.4) {
    // The flagella it swims with, wound into one tail that turns like a screw.
    const n = 6 * k;
    c.strokeStyle = `rgba(255,214,186,${Math.min(0.62, k / 18)})`; c.lineWidth = Math.max(0.5, 0.05 * k); c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i <= 40; i++) { const t = i / 40; c.lineTo(-long * 0.48 - t * n, Math.sin(t * 17 + o.wag * 34) * 0.34 * k * Math.min(1, t * 5)); }
    c.stroke();
  }
  const px = long * 2 > 70 ? 256 : long * 2 > 18 ? 64 : 16;
  const pic = cell(px, o.lit > 0.35 ? 1 : 0, [0, 1, 0, 1, 3, 1, o.wag === null ? 2 : 0][Math.floor(o.seed) % 7]);
  if (pic) c.drawImage(pic, -long * 0.8, -long * 0.5, long * 1.6, long);
  c.restore();
}

export function drawSpeck(c: Ctx, x: number, y: number, kind: 'sugar' | 'nitrogen', a: number, k: number): void {
  const hue = HUE[kind];
  const pic = kept(`s${kind}`, 48, 48, (q) => { const g = q.createRadialGradient(24, 24, 0, 24, 24, 24); for (const [at, v] of [[0, 1], [0.13, 0.95], [0.2, 0.42], [0.5, 0.12], [1, 0]]) g.addColorStop(at, at < 0.1 ? '#fffbe9' : fade(hue, v)); q.fillStyle = g; q.fillRect(0, 0, 48, 48); });
  if (!pic || a <= 0) return;
  const r = (kind === 'sugar' ? 5.6 : 9.5) * Math.min(1.15, 0.45 + k / 3);
  const was = c.globalAlpha;
  c.globalAlpha = was * Math.min(1, a);
  c.drawImage(pic, x - r, y - r, 2 * r, 2 * r);
  c.globalAlpha = was;
}

/** A flake of clay: a thin six-sided plate lying at a slant, seen through. */
export function clayFlake(c: Ctx, x: number, y: number, long: number, turn: number, seed: number): void {
  const rng = makeRng(seed + 90);
  const flat = 0.42 + rng() * 0.4;
  const pts = Array.from({ length: 6 }, (_, i): Pt => { const a = (i / 6) * 6.283 + (rng() - 0.5) * 0.5; const r = (long / 2) * (0.82 + rng() * 0.3); return [Math.cos(a) * r, Math.sin(a) * r * flat]; });
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  const face = (dy: number) => { c.beginPath(); pts.forEach(([u, v], i) => (i ? c.lineTo(u, v + dy) : c.moveTo(u, v + dy))); c.closePath(); };
  if (long > 7) { const deep = Math.min(long * 0.07, 0.1 * long); for (let i = 3; i > 0; i--) { face((deep * i) / 1.6); c.fillStyle = i % 2 ? '#5d2a18' : '#8e4527'; c.fill(); } }
  face(0);
  const g = c.createLinearGradient(-long / 2, -long * 0.2, long / 2, long * 0.25);
  g.addColorStop(0, mix(HUE.clay, '#ffb98a', 0.45, 0.95)); g.addColorStop(0.55, fade(HUE.clay, 0.92)); g.addColorStop(1, 'rgba(110,46,26,0.95)');
  c.fillStyle = g; c.fill();
  if (long > 7) { c.strokeStyle = 'rgba(255,206,164,0.75)'; c.lineWidth = Math.max(0.5, long * 0.012); c.stroke(); }
  if (long > 26) {
    // Thin enough to let light in at the edges, with a broken step across the face.
    c.save(); face(0); c.clip();
    const e = c.createRadialGradient(0, 0, long * 0.16, 0, 0, long * 0.52);
    e.addColorStop(0, 'rgba(70,26,14,0.5)'); e.addColorStop(1, 'rgba(255,190,140,0.32)');
    c.fillStyle = e; c.fillRect(-long, -long, 2 * long, 2 * long);
    c.beginPath(); c.moveTo(-long * 0.6, long * (0.1 - rng() * 0.2)); c.lineTo(-long * 0.1, long * 0.04); c.lineTo(long * 0.08, -long * 0.09); c.lineTo(long * 0.6, -long * 0.02); c.lineTo(long * 0.6, long); c.lineTo(-long * 0.6, long); c.closePath();
    c.fillStyle = 'rgba(74,28,14,0.3)'; c.fill(); c.strokeStyle = 'rgba(255,206,164,0.3)'; c.lineWidth = 0.8; c.stroke();
    c.restore();
  }
  c.restore();
}

/** An amoeba, `wide` across: a clear skirt that flows, grainy flesh, a nucleus, a water bubble, and what it has eaten. */
export function drawAmoeba(c: Ctx, x: number, y: number, turn: number, wide: number, beat: number, eaten: number, alpha: number): void {
  const n = 46;
  const out = (grow: number, lag: number): Pt[] => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 6.2832;
    const s = beat * 0.22 - lag;
    const arms = Math.max(0, Math.sin(a * 3 + s * 1.3 + Math.sin(s))) ** 2.2 * 0.34 + Math.max(0, Math.sin(a * 5 - s * 0.9 + 1)) ** 3 * 0.2;
    const lead = 0.16 * Math.cos(a - turn);
    const r = (wide / 2) * grow * (0.68 + arms + lead + 0.035 * Math.sin(a * 9 + s * 3));
    return [x + Math.cos(a) * r * 1.08, y - Math.sin(a) * r * 0.86];
  });
  const loop = (pts: Pt[]) => { c.beginPath(); pts.forEach((p, i) => { const q = pts[(i + 1) % n]; const m: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (i) c.quadraticCurveTo(p[0], p[1], m[0], m[1]); else c.moveTo(m[0], m[1]); }); const [p, q] = [pts[0], pts[1]]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); c.closePath(); };
  const was = c.globalAlpha;
  c.save();
  c.globalAlpha = was * alpha;
  loop(out(1, 0));
  c.fillStyle = 'rgba(16,44,52,0.5)'; c.fill();
  const g = c.createRadialGradient(x, y, wide * 0.08, x, y, wide * 0.66);
  g.addColorStop(0, 'rgba(120,200,204,0.42)'); g.addColorStop(0.55, 'rgba(104,186,196,0.26)'); g.addColorStop(0.86, 'rgba(150,226,230,0.42)'); g.addColorStop(1, 'rgba(210,250,250,0.7)');
  c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(214,252,250,0.82)'; c.lineWidth = Math.max(0.7, wide * 0.009); c.stroke();
  c.save(); c.clip();
  loop(out(0.8, 0.25)); c.fillStyle = 'rgba(130,205,205,0.2)'; c.fill();
  const rng = makeRng(Math.round(wide * 0) + 11);
  // Grains that stream with it.
  for (let i = 0; i < 90; i++) { const a = rng() * 6.28 + Math.sin(beat * 0.3 + i) * 0.12; const r = Math.sqrt(rng()) * wide * 0.36; c.fillStyle = `rgba(226,252,246,${0.16 + rng() * 0.34})`; c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.86, wide * (0.004 + rng() * 0.009), 0, 7); c.fill(); }
  // Swallowed bacteria, each in its own drop.
  for (let i = 0; i < Math.min(14, eaten); i++) {
    const a = i * 2.4 + 0.6; const r = wide * (0.1 + 0.052 * Math.sqrt(i * 5)) * 0.8;
    const [fx, fy] = [x + Math.cos(a) * r + Math.sin(beat * 0.4 + i) * wide * 0.01, y + Math.sin(a) * r * 0.84];
    c.fillStyle = 'rgba(20,52,58,0.55)'; c.beginPath(); c.arc(fx, fy, wide * 0.043, 0, 7); c.fill();
    c.strokeStyle = 'rgba(206,246,244,0.4)'; c.lineWidth = wide * 0.005; c.stroke();
    c.save(); c.translate(fx, fy); c.rotate(i * 1.7); rod(c, wide * 0.058, wide * 0.025); c.fillStyle = i % 3 === 0 ? '#b8664a' : HUE.bacterium; c.fill(); c.restore();
  }
  c.restore();
  const [nx, ny] = [x - Math.cos(turn) * wide * 0.1, y + Math.sin(turn) * wide * 0.1];
  const ng = c.createRadialGradient(nx, ny, 0, nx, ny, wide * 0.105);
  ng.addColorStop(0, 'rgba(28,74,84,0.95)'); ng.addColorStop(0.45, 'rgba(60,128,136,0.75)'); ng.addColorStop(0.85, 'rgba(160,230,230,0.6)'); ng.addColorStop(1, 'rgba(210,250,250,0)');
  c.fillStyle = ng; c.beginPath(); c.arc(nx, ny, wide * 0.105, 0, 7); c.fill();
  const pump = 0.5 + 0.5 * Math.abs(Math.sin(beat * 0.35));
  c.fillStyle = 'rgba(214,248,250,0.3)'; c.strokeStyle = 'rgba(224,252,252,0.8)'; c.lineWidth = wide * 0.008;
  c.beginPath(); c.arc(x + wide * 0.17, y + wide * 0.12, wide * 0.07 * pump, 0, 7); c.fill(); c.stroke();
  c.restore();
}

/** A flagellate: a small clear bean pulled along by one lash and trailing another. */
export function drawFlagellate(c: Ctx, x: number, y: number, turn: number, long: number, beat: number, eaten: number, alpha: number): void {
  const w = (long * SIZE.flagellate.wide) / SIZE.flagellate.long;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.rotate(turn + Math.sin(beat * 9) * 0.12);
  c.strokeStyle = 'rgba(196,244,246,0.8)'; c.lineWidth = Math.max(0.5, long * 0.026); c.lineCap = 'round';
  for (const [dir, reach, turns] of [[1, 1.1, 7], [-1, 1.7, 5]] as const) {
    c.beginPath();
    for (let i = 0; i <= 24; i++) { const t = i / 24; c.lineTo(dir * (long * 0.44 + t * long * reach), Math.sin(t * turns - beat * 22 * dir) * long * 0.17 * Math.min(1, t * 3)); }
    c.stroke();
  }
  const skin = () => { c.beginPath(); c.moveTo(long * 0.5, 0); c.bezierCurveTo(long * 0.44, -w * 0.62, -long * 0.2, -w * 0.72, -long * 0.48, -w * 0.12); c.bezierCurveTo(-long * 0.56, w * 0.3, -long * 0.1, w * 0.62, long * 0.2, w * 0.42); c.bezierCurveTo(long * 0.36, w * 0.34, long * 0.5, w * 0.24, long * 0.5, 0); c.closePath(); };
  skin();
  c.fillStyle = 'rgba(14,42,50,0.6)'; c.fill();
  const g = c.createRadialGradient(0, 0, long * 0.05, 0, 0, long * 0.55);
  g.addColorStop(0, 'rgba(120,196,200,0.4)'); g.addColorStop(0.6, 'rgba(98,180,190,0.42)'); g.addColorStop(1, 'rgba(206,248,248,0.8)');
  c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(222,254,252,0.85)'; c.lineWidth = Math.max(0.5, long * 0.02); c.stroke();
  const rng = makeRng(6);
  if (long > 14) for (let i = 0; i < 40; i++) { const [a, r] = [rng() * 6.28, Math.sqrt(rng())]; c.fillStyle = `rgba(226,252,246,${0.14 + rng() * 0.3})`; c.beginPath(); c.arc(Math.cos(a) * r * long * 0.38, Math.sin(a) * r * w * 0.38, long * (0.008 + rng() * 0.018), 0, 7); c.fill(); }
  for (let i = 0; i < Math.min(3, eaten); i++) { c.save(); c.translate(-long * 0.24 + i * long * 0.13, w * 0.14 * (i % 2 ? 1 : -1)); c.rotate(i * 1.9 + 0.5); rod(c, long * 0.15, long * 0.066); c.fillStyle = '#d97a55'; c.fill(); c.restore(); }
  const n = c.createRadialGradient(long * 0.22, 0, 0, long * 0.22, 0, long * 0.13);
  n.addColorStop(0, 'rgba(22,64,72,0.95)'); n.addColorStop(0.6, 'rgba(52,118,126,0.8)'); n.addColorStop(1, 'rgba(170,234,234,0)');
  c.fillStyle = n; c.beginPath(); c.arc(long * 0.22, 0, long * 0.13, 0, 7); c.fill();
  c.restore();
}

type Place = (v: number) => number;

/** The nematode, its head at `head` µm down its track and the rest of it behind on the same line, as they travel. */
export function drawNematode(c: Ctx, head: number, X: Place, Y: Place, k: number, alpha: number): void {
  const { long, wide } = SIZE.nematode;
  const w = wide * k;
  if (alpha < 0.01 || w < 0.5) return;
  const N = 90;
  const pts = Array.from({ length: N + 1 }, (_, i): Pt => { const y = head + (i / N) * long * 0.96; return [X(trackX(y)), Y(y)]; });
  if (Math.max(...pts.map((p) => p[1])) < -w || Math.min(...pts.map((p) => p[1])) > 2000) return;
  // Blunt at the head, drawn out to a point at the tail.
  const half = (t: number) => 0.5 * Math.min(1, 0.42 + t * 7) * Math.min(1, ((1 - t) / 0.42) ** 0.8);
  const side = (s: number, grow: number) => pts.map(([x, y], i): Pt => { const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(N, i + 1)]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const h = half(i / N) * w * grow * s; return [x - ((b[1] - a[1]) / l) * h, y + ((b[0] - a[0]) / l) * h]; });
  const body = (grow: number, fill: string) => { const [l, r] = [side(1, grow), side(-1, grow).reverse()]; sweep(c, l); sweep(c, r, true); c.closePath(); c.fillStyle = fill; c.fill(); };
  c.save();
  c.globalAlpha = alpha;
  body(1.16, 'rgba(10,18,14,0.4)');
  for (const [g, col] of [[1, 'rgba(244,246,216,0.92)'], [0.92, 'rgba(176,182,132,0.94)'], [0.8, 'rgba(142,150,100,0.9)'], [0.62, 'rgba(120,126,80,0.75)'], [0.4, 'rgba(172,174,122,0.5)']] as const) body(g, col);
  if (w > 6) {
    // The gut, dark with what it has eaten, and the bulb that pumps bacteria in.
    const gut = side(0, 1).slice(18, 76);
    sweep(c, gut); c.strokeStyle = 'rgba(74,62,34,0.55)'; c.lineWidth = w * 0.3; c.lineCap = 'round'; c.stroke();
    const rng = makeRng(3);
    for (let i = 0; i < 150; i++) { const [gx, gy] = pts[18 + Math.floor(rng() * 58)]; c.fillStyle = `rgba(${rng() < 0.4 ? '255,150,104' : '236,232,170'},${0.25 + rng() * 0.4})`; c.beginPath(); c.arc(gx + (rng() - 0.5) * w * 0.34, gy + (rng() - 0.5) * w * 0.3, w * (0.012 + rng() * 0.025), 0, 7); c.fill(); }
    sweep(c, pts.slice(1, 15)); c.strokeStyle = 'rgba(240,246,206,0.75)'; c.lineWidth = w * 0.1; c.stroke();
    for (const [i, r] of [[8, 0.17], [15, 0.22]] as const) { c.fillStyle = 'rgba(236,244,204,0.6)'; c.beginPath(); c.arc(pts[i][0], pts[i][1], w * r, 0, 7); c.fill(); }
    // Rings in its skin.
    c.strokeStyle = 'rgba(244,250,214,0.14)'; c.lineWidth = Math.max(0.4, w * 0.014);
    const [l, r] = [side(1, 0.95), side(-1, 0.95)];
    c.beginPath(); for (let i = 2; i < N - 4; i++) { c.moveTo(...(l[i] as [number, number])); c.lineTo(...(r[i] as [number, number])); } c.stroke();
    // A line of light down one side.
    sweep(c, side(-0.62, 1).slice(2, N - 8)); c.strokeStyle = 'rgba(255,255,232,0.5)'; c.lineWidth = w * 0.07; c.stroke();
  }
  c.restore();
}

/** The earthworm with its head at `head` µm along its burrow, rings bunching and stretching down its length as it goes. */
export function drawWorm(c: Ctx, head: number, X: Place, Y: Place, k: number): void {
  const { long, wide } = SIZE.worm;
  const N = 120;
  const w = wide * k;
  const at = (i: number): Pt => { const x = head - (i / N) * long; return [X(x), Y(burrowY(x))]; };
  const swell = (i: number) => (1 + 0.14 * Math.sin(i * 0.2 + head / 2600)) * Math.min(1, 0.45 + i * 0.09) * Math.min(1, 0.4 + (N - i) * 0.05);
  c.save();
  c.lineCap = 'round';
  for (let i = N; i >= 0; i--) {
    const [x, y] = at(i);
    const r = (w / 2) * swell(i);
    const saddle = i > 30 && i < 40;
    const g = c.createLinearGradient(0, y - r, 0, y + r);
    const [a, b, d] = saddle ? ['#f3b79c', '#cf7f68', '#6d352c'] : ['#e79c88', '#b05f52', '#52241f'];
    g.addColorStop(0, d); g.addColorStop(0.24, a); g.addColorStop(0.6, b); g.addColorStop(1, d);
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r * 0.8, r, 0, 0, 7); c.fill();
    if (w > 4 && i % 2 === 0) { c.strokeStyle = 'rgba(60,22,20,0.4)'; c.lineWidth = w * 0.05; c.beginPath(); c.moveTo(x, y - r * 0.9); c.lineTo(x, y + r * 0.9); c.stroke(); }
  }
  c.restore();
}
