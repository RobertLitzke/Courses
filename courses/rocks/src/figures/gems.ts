// Branch G (gems further).
//
// cutFigure (501): why a cut stone sends light back to the eye. A flat-topped
// stone seen side on, with a pointed back (the pavilion) whose facets slope
// at the angle the reader sets. Five rays enter the top straight down and are
// traced with Snell's law: at each facet a ray escapes if it meets it at less
// than the critical angle, and is reflected entirely if more. Rays that leave
// through the top after two reflections come back to the eye; rays that leak
// through the back are lost. A simplified two-dimensional model with no crown
// facets, so its best angles differ a little from a real brilliant's.
//
// kimberliteStill (502): a section through a craton keel down to the depth
// where diamond is stable, with a carrot-shaped kimberlite pipe rising from
// it to a crater at the surface.
//
// caratStill (504): round brilliants of 0.5, 1, 2 and 3 carats drawn to
// scale from above; the width grows only as the cube root of the weight.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { choices, figure, slider } from './kit';
import { frame } from 'didactics/figure';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { fade, glow, ramp, shape } from '../../../../models/diagram-art/src/paint';
import { DUSK, cream, mix, pale, still, tag, words } from './art';

const W = 400;
const rad = (d: number) => (d * Math.PI) / 180;

export const MATERIALS = [
  { name: 'Diamond', n: 2.42 },
  { name: 'Cubic zirconia', n: 2.15 },
  { name: 'Glass', n: 1.54 },
] as const;

/** The critical angle, in degrees, of a material with refractive index n. */
export const critical = (n: number): number => (Math.asin(1 / n) * 180) / Math.PI;

type Pt = [number, number];
export type Fate = 'back' | 'leak' | 'lost';

/**
 * Trace a ray entering the top of a flat-topped stone of half-width 1 straight
 * down at x0 (−1 to 1), with pavilion facets at p degrees. y is up; the top
 * is y = 0. Returns the path, how it ended and the direction it left in.
 */
export function trace(p: number, n: number, x0: number): { path: Pt[]; fate: Fate; out?: Pt } {
  const h = Math.tan(rad(p));
  const segs: [Pt, Pt, 'pav' | 'top'][] = [[[-1, 0], [0, -h], 'pav'], [[0, -h], [1, 0], 'pav'], [[1, 0], [-1, 0], 'top']];
  let pos: Pt = [x0, 0];
  let d: Pt = [0, -1];
  const path: Pt[] = [pos];
  let reflections = 0;
  for (let b = 0; b < 6; b++) {
    let best: { t: number; a: Pt; c: Pt; kind: 'pav' | 'top' } | undefined;
    for (const [a, c, kind] of segs) {
      const ex = c[0] - a[0];
      const ey = c[1] - a[1];
      const den = d[0] * -ey - d[1] * -ex;
      if (Math.abs(den) < 1e-12) continue;
      const rx = a[0] - pos[0];
      const ry = a[1] - pos[1];
      const t = (rx * -ey - ry * -ex) / den;
      const s = (d[0] * ry - d[1] * rx) / den;
      if (t > 1e-9 && s >= -1e-9 && s <= 1 + 1e-9 && (!best || t < best.t)) best = { t, a, c, kind };
    }
    if (!best) break;
    pos = [pos[0] + best.t * d[0], pos[1] + best.t * d[1]];
    path.push(pos);
    const ex = best.c[0] - best.a[0];
    const ey = best.c[1] - best.a[1];
    const L = Math.hypot(ex, ey);
    let nx = -ey / L;
    let ny = ex / L;
    let cosi = -(d[0] * nx + d[1] * ny);
    if (cosi < 0) { nx = -nx; ny = -ny; cosi = -cosi; }
    const sini = Math.sqrt(Math.max(0, 1 - cosi * cosi));
    if (n * sini < 1) {
      // Escapes: refract into the air. The outward normal is −(nx, ny).
      const sinr = n * sini;
      const cosr = Math.sqrt(1 - sinr * sinr);
      const tx = d[0] + cosi * nx;
      const ty = d[1] + cosi * ny;
      const tl = Math.hypot(tx, ty) || 1;
      const out: Pt = [-nx * cosr + (tx / tl) * sinr, -ny * cosr + (ty / tl) * sinr];
      const fate: Fate = best.kind === 'top' ? (reflections <= 2 ? 'back' : 'lost') : 'leak';
      return { path, fate, out };
    }
    if (best.kind === 'top') return { path, fate: 'lost' };
    reflections++;
    d = [d[0] + 2 * cosi * nx, d[1] + 2 * cosi * ny];
  }
  return { path, fate: 'lost' };
}

export const RAYS = [-0.7, -0.35, 0.1, 0.45, 0.8];
/** How many of the five rays come back out of the top. */
export const returned = (p: number, n: number): number => RAYS.filter((x) => trace(p, n, x).fate === 'back').length;

/** The run of back-facet angles, from 30 to 55 degrees, at which all five rays come back. */
export function bright(n: number): [number, number] {
  const good = Array.from({ length: 51 }, (_, i) => 30 + i * 0.5).filter((p) => returned(p, n) === 5);
  return [good[0], good[good.length - 1]];
}

const CH = 332;
const BODY = ['#8fd3ff', '#c9a6ff', '#9fe0b4'] as const;

// A marquee: no guess, a stone to cut any way and in any of three materials.
export const cutFigure = figure(['back'], (_ctx, t) => {
  let at = 0;
  let p = 33;
  const art = stage(W, CH, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);
  const [cx, top, R] = [140, 88, 114];
  const X = (x: number) => cx + x * R;
  const Y = (y: number) => top - y * R;
  const HUE: Record<Fate, string> = { back: '#ffd257', leak: '#ff6b5e', lost: '#9d92bd' };

  function draw(c: Ctx): void {
    const { n } = MATERIALS[at];
    const back = returned(p, n);
    const h = Math.tan(rad(p));
    art.still(c, 'ground', (k) => {
      k.fillStyle = ramp(k, 0, 0, 0, CH, [[0, '#1b1a33'], [0.6, '#33284a'], [1, '#19131f']]);
      k.fillRect(0, 0, W, CH);
    });
    // The brighter the stone, the more light it throws back up.
    glow(c, cx, top - 6, 150, '#ffe2a0', 0.08 + back * 0.09, 0.7);
    // The body: two back facets with their inner shades, and a rim of light.
    const [a, b, tip] = [[X(-1), Y(0)], [X(1), Y(0)], [X(0), Y(-h)]] as [number, number][];
    shape(c, [a, b, tip], ramp(c, 0, top, 0, tip[1], [[0, mix(BODY[at], '#ffffff', 0.35, 0.34)], [1, mix(BODY[at], '#20183a', 0.3, 0.5)]]));
    const cut = (l: number, m: number, alpha: number) => shape(c, [[X(l), top], [X(m), top], tip], fade('#ffffff', alpha));
    cut(-1, -0.62, 0.1); cut(-0.3, 0.05, 0.08); cut(0.38, 0.66, 0.12);
    c.strokeStyle = fade('#ffffff', 0.85);
    c.lineWidth = 1.8;
    c.lineJoin = 'round';
    c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.lineTo(...tip); c.closePath(); c.stroke();
    // Each ray: a soft beam with a bright thread in it.
    const beam = (pts: [number, number][], color: string) => {
      for (const [w, alpha] of [[8, 0.16], [4, 0.35], [1.8, 1]]) {
        c.strokeStyle = fade(color, alpha);
        c.lineWidth = w;
        c.beginPath();
        pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.stroke();
      }
    };
    c.lineCap = 'round';
    const head = (x: number, y: number, ang: number, color: string) => {
      c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = color;
      c.beginPath(); c.moveTo(5, 0); c.lineTo(-6, -5); c.lineTo(-6, 5); c.closePath(); c.fill(); c.restore();
    };
    for (const x of RAYS) {
      const { path, fate, out } = trace(p, n, x);
      beam([[X(x), top - 42], [X(x), top]], '#fff3c9');
      head(X(x), top - 14, Math.PI / 2, '#fff3c9');
      const pts = path.map(([u, v]) => [X(u), Y(v)] as [number, number]);
      if (out) {
        const [ex, ey] = pts[pts.length - 1];
        const reach = fate === 'back' ? 44 : 34;
        pts.push([ex + out[0] * reach, ey - out[1] * reach]);
      }
      beam(pts, HUE[fate]);
      if (out) { const [ex, ey] = pts[pts.length - 1]; head(ex, ey, Math.atan2(-out[1], out[0]), HUE[fate]); if (fate === 'back') glow(c, ex, ey, 16, '#ffe2a0', 0.6); }
    }
  }

  const paint = () => {
    const { name, n } = MATERIALS[at];
    const back = returned(p, n);
    const fates = RAYS.map((x) => trace(p, n, x).fate);
    const leaks = fates.filter((v) => v === 'leak').length;
    const lost = 5 - back - leaks;
    const key = (y: number, color: string, count: number, text: string) => [svg('line', { x1: 262, x2: 280, y1: y - 4, y2: y - 4, stroke: color, 'stroke-width': 4, 'stroke-linecap': 'round', opacity: count ? 1 : 0.35 }), cream(287, y, `${count} ${text}`, { as: count ? 'name' : 'note', color: count ? color : '#8d82a3' })];
    // For each material, the angles at which every ray comes back, with a marker at this one.
    const S = (v: number) => 96 + ((v - 30) / 25) * 288;
    const rows = MATERIALS.flatMap((m, i) => {
      const y = 272 + i * 17;
      const [lo, hi] = bright(m.n);
      return [cream(12, y + 4, m.name === 'Cubic zirconia' ? 'zirconia' : m.name.toLowerCase(), { as: i === at ? 'name' : 'note', color: i === at ? '#fbeedb' : '#a79bb8' }), svg('rect', { x: S(30), y: y - 5, width: S(55) - S(30), height: 10, rx: 5, fill: '#ffffff', opacity: 0.1 }), svg('rect', { x: S(lo) - 3, y: y - 5, width: S(hi) - S(lo) + 6, height: 10, rx: 5, fill: '#ffd257', opacity: i === at ? 1 : 0.4 })];
    });
    redraw(g,
      cream(12, 24, `${name}, cut at ${p}°`, { as: 'title' }),
      ...key(66, HUE.back, back, 'back to the eye'), ...key(86, HUE.leak, leaks, 'out the back'), ...key(106, HUE.lost, lost, 'trapped inside'),
      cream(262, 140, `critical angle ${Math.round(critical(n))}°`), pale(262, 156, 'any hit more slanted'), pale(262, 170, 'than this is reflected'),
      svg('path', { d: `M${X(-1) + 30},${top} A30,30 0 0 1 ${X(-1) + 30 * Math.cos(rad(p))},${top + 30 * Math.sin(rad(p))}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 2 }), cream(X(-1) + 30 * Math.cos(rad(p)) - 15 * Math.sin(rad(p)), top + 30 * Math.sin(rad(p)) + 15 * Math.cos(rad(p)) + 5, `${p}°`, { anchor: 'middle' }),
      cream(12, 250, 'angles that send every ray back'), ...rows,
      ...[35, 40, 45, 50].flatMap((v) => [svg('line', { x1: S(v), x2: S(v), y1: 266, y2: 312, stroke: '#ffffff', 'stroke-width': 1, opacity: 0.28 }), pale(S(v), 326, `${v}°`, { anchor: 'middle' })]),
      svg('line', { x1: S(p), x2: S(p), y1: 262, y2: 315, stroke: '#ffffff', 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
    );
    art.paint();
    f.readout.textContent = back === 5
      ? `Every ray meets both back facets at more than ${Math.round(critical(n))}°, the critical angle of ${name.toLowerCase()}, so each is reflected entirely and comes back up through the top.`
      : leaks >= lost
        ? `${leaks} of the 5 rays meet a back facet at less than the critical angle, ${Math.round(critical(n))}°, and pass out through the back of the stone.`
        : `${lost} of the 5 rays are reflected from the back but then strike the top at too great a slant to get out: the back is too shallow.`;
    if (at === 2 && back === 5) t.done();
  };

  const pick = choices(MATERIALS.map((m) => m.name), (i) => { at = i; paint(); });
  const angle = slider('Back facets slope at', { min: 30, max: 55, step: 0.5, value: p, show: (v) => `${v}°`, onInput: (v) => { p = v; paint(); }, color: 'light' });
  f.controls.append(pick.node, angle.node);
  pick.pick(0);
  return f.node;
});

export function kimberliteStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 336, DUSK);
  const y0 = 84;
  const km = (d: number) => y0 + d * 1.12;
  const [left, right, px] = [46, 388, 196];
  s.append(cream(12, 24, 'How diamonds reach the surface', { as: 'title' }));
  s.append(svg('rect', { x: left, y: y0, width: right - left, height: km(40) - y0, fill: '#b98f62' }), svg('rect', { x: left, y: km(40), width: right - left, height: km(150) - km(40), fill: '#55694f' }), svg('rect', { x: left, y: km(150), width: right - left, height: km(205) - km(150), fill: '#34504e' }), line(left, y0, right, y0, '#93a76d', 5));
  for (let k = 0; k < 3; k++) s.append(line(left, km(10 + k * 10), right, km(10 + k * 10), '#9d7549', 1.2));
  for (let k = 0; k < 9; k++) s.append(svg('path', { d: `M${left},${km(52 + k * 17)} q86,${k % 2 ? 6 : -6} 171,0 t171,0`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1, opacity: 0.12 }));
  for (const d of [0, 50, 100, 150, 200]) s.append(line(40, km(d), 46, km(d), '#fbeedb', 1.4), pale(37, km(d) + 4, d === 0 ? '0 km' : String(d), { anchor: 'end' }));
  s.append(line(left, km(150), right, km(150), '#ffd257', 2, { 'stroke-dasharray': '6 4' }));
  // The pipe: a narrow crack from depth, widening to a carrot near the top.
  s.append(svg('path', { d: `M${px - 1.5},${km(205)} L${px - 4},${km(62)} Q${px - 8},${km(20)} ${px - 36},${y0 - 3} L${px + 36},${y0 - 3} Q${px + 8},${km(20)} ${px + 4},${km(62)} L${px + 1.5},${km(205)} Z`, fill: '#1b2b3a', stroke: '#0f1822', 'stroke-width': 1.4 }), svg('path', { d: `M${px - 40},${y0 - 2} Q${px - 30},${y0 - 14} ${px - 20},${y0 - 1} M${px + 20},${y0 - 1} Q${px + 30},${y0 - 14} ${px + 40},${y0 - 2}`, fill: '#8f7450' }));
  const gem = (x: number, y: number, r: number) => s.append(svg('path', { d: `M${x},${y - r} L${x + r},${y} L${x},${y + r} L${x - r},${y} Z`, fill: '#e9f7ff', stroke: '#0f1822', 'stroke-width': 0.8 }), svg('path', { d: `M${x},${y - r} L${x + r},${y} L${x},${y} Z`, fill: '#a9d4ea' }));
  for (const [x, d] of [[164, 162], [178, 190], [216, 168], [236, 196], [364, 164], [350, 194], [232, 160]]) gem(x, km(d), 6);
  for (const [dx, d] of [[0, 150], [1, 112], [-1, 78], [2, 40], [-7, 18], [9, 12], [-2, 6]]) gem(px + dx, km(d), 3.6);
  s.append(svg('path', { d: `M${px + 14},${km(132)} v-46 m-6,9 l6,-9 l6,9`, fill: 'none', stroke: '#ff8a5c', 'stroke-width': 3.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  s.append(...tag([px + 30, y0 + 1], [252, 50], 'kimberlite pipe', ['a carrot-shaped plug'], { dusk: true }), cream(54, km(24), 'crust', { color: '#2a1b10' }),
    ...tag(null, [54, km(66)], 'the old keel', ['of a continent:', 'cold, thick', 'and stiff'], { dusk: true }), ...tag(null, [226, km(98)], 'kimberlite magma', ['rises in hours to days'], { dusk: true }), words(384, km(144), 'below here, diamond is stable', { edge: 'none', anchor: 'end', color: '#ffd257' }),
    ...tag(null, [54, km(168)], 'diamonds', ['often billions', 'of years old'], { dusk: true }), pale(388, 331, 'the pipe is drawn far too wide', { anchor: 'end' }));
  return { node };
}

export function caratStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 236, DUSK);
  s.append(cream(12, 24, 'Round diamonds, seen from above', { as: 'title' }));
  // A 1 ct round brilliant is about 6.5 mm across; width grows as the cube root of weight.
  const mm = 11;
  const cy = 104;
  let x = 14;
  [0.5, 1, 2, 3].forEach((ct) => {
    const d = 6.5 * Math.cbrt(ct);
    const r = (d * mm) / 2;
    x += r;
    const at = (deg: number, q: number) => `${(x + r * q * Math.cos(rad(deg))).toFixed(1)},${(cy + r * q * Math.sin(rad(deg))).toFixed(1)}`;
    const face = (pts: string[], k: number) => s.append(svg('polygon', { points: pts.join(' '), fill: mix('#5f7f9c', '#ffffff', k), stroke: '#53708a', 'stroke-width': 0.5 }));
    s.append(svg('circle', { cx: x, cy, r, fill: '#b9cfde' }));
    // The eight kites, the star facets between them and the flat table, brighter and darker by turns.
    for (let i = 0; i < 8; i++) {
      const a = i * 45;
      face([at(a, 0.56), at(a - 14, 0.79), at(a, 0.99), at(a + 14, 0.79)], [0.95, 0.35, 0.75, 0.15][i % 4]);
      face([at(a, 0.56), at(a + 45, 0.56), at(a + 22.5, 0.79)], [0.25, 0.85, 0.5, 0.98][i % 4]);
      face([at(a, 0.99), at(a + 11, 0.98), at(a + 22.5, 0.79), at(a + 14, 0.79)], [0.6, 0.9, 0.2, 0.7][i % 4]);
      face([at(a + 45, 0.99), at(a + 34, 0.98), at(a + 22.5, 0.79), at(a + 31, 0.79)], [0.4, 0.1, 0.8, 0.55][i % 4]);
      face([at(a, 0.56), at(a + 45, 0.56), `${x},${cy}`], [0.9, 0.45, 0.7, 0.98][(i * 3) % 4]);
    }
    s.append(cream(x, 176, `${ct} carat${ct > 1 ? 's' : ''}`, { anchor: 'middle' }), svg('path', { d: `M${x - r},182 v7 M${x + r},182 v7 M${x - r},185.5 h${2 * r}`, stroke: '#ffd257', 'stroke-width': 1.6 }), pale(x, 204, `${d.toFixed(1)} mm`, { anchor: 'middle' }));
    x += r + 15;
  });
  s.append(pale(W / 2, 227, 'Three times the weight is only about 1.4 times as wide.', { anchor: 'middle' }));
  return { node };
}
