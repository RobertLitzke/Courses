// The data hall of tail-hall.ts at night: four rows of racks on a polished
// floor, every machine a small lamp. A shader works out each pixel (the racks,
// their lamps and the floor's reflection of them); streets, marks and halos
// are painted over it with the same camera. Without WebGL the racks are flat.

import { shade, type Shade } from '../../../../models/diagram-art/src/gl';
import { fade, glow } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { COLS, HALL, machineAt, placeOf, RACK, RACKS, ROWS, SHELVES, WIDE } from './tail-hall-model';
import { LIT, spark, streak, tower, type LitKey } from './look';

export const W = 400;
/** The hall's height; the time scale stands below it. */
export const HALL_H = 314;

// The hall in rack widths: x across, y up, z away. A row is two blocks of racks with the aisle between.
// The rows stand further apart toward the back, so that the street before each can be seen from here.
const [TALL, DEEP, AISLE] = [1.85, 0.32, 0.35];
const ROW_Z = [0, 2.37, 5.11, 8.27] as const;
const EDGE = AISLE + COLS / 2;
const rowZ = (row: number) => ROW_Z[row];
/** The street runs this far in front of a row. */
const STREET = 0.3;
export const ROOT: P3 = [0, 0, -0.95];

type P3 = readonly [number, number, number];
// The eye, over the front of the hall and looking down on it.
const EYE: P3 = [0, 15.8, -11.29];
const PITCH = 0.7505;
const ZOOM = 628;
const MID_Y = 147;
const [cp, sp] = [Math.cos(PITCH), Math.sin(PITCH)];

/** Where a point of the hall falls on the drawing, and how many units a rack's width is there. */
export function project(x: number, y: number, z: number): [number, number, number] {
  const [dy, dz] = [y - EYE[1], z - EYE[2]];
  const far = dz * cp - dy * sp;
  const k = ZOOM / far;
  return [W / 2 + x * k, MID_Y - (dy * cp + dz * sp) * k, k];
}

const leftOf = (col: number) => (col < COLS / 2 ? -EDGE + col : AISLE + col - COLS / 2);
/** The middle of a machine's lamp. */
export function lampAt(i: number): [number, number, number] {
  const p = placeOf(i);
  return project(leftOf(p.col) + (p.slot + 0.5) / WIDE, ((p.shelf + 0.5) / SHELVES) * TALL, rowZ(p.row));
}

/** The machine at a point of the drawing, the front rows hiding those behind; null for the floor. */
export function pickAt(px: number, py: number): number | null {
  const [a, b] = [(px - W / 2) / ZOOM, (MID_Y - py) / ZOOM];
  const [dy, dz] = [b * cp - sp, b * sp + cp];
  for (let row = 0; row < ROWS; row++) {
    const t = (rowZ(row) - EYE[2]) / dz;
    const [x, y] = [a * t, EYE[1] + dy * t];
    if (y < 0) return null;
    if (y > TALL) continue;
    const u = Math.abs(x) - AISLE;
    if (u < 0 || u >= COLS / 2) return null;
    const along = x < 0 ? COLS / 2 - u : COLS / 2 + u;
    const col = Math.min(COLS - 1, Math.floor(along));
    return machineAt(row, col, Math.min(SHELVES - 1, Math.floor((y / TALL) * SHELVES)), Math.min(WIDE - 1, Math.floor((along - col) * WIDE)));
  }
  return null;
}

// ---- The streets: from the root up the aisle, then along the front of a row ----

export interface Road { pts: [number, number][]; at: number[]; long: number }
/** The way from the root to a rack, kept left going out (`side` -1) and right coming home. */
function road(rack: number, side: -1 | 1): Road {
  const { row, col } = placeOf(rack * RACK);
  const x = leftOf(col) + 0.5;
  const z = rowZ(row) - STREET;
  const way = Math.sign(x) * side * 0.09;
  const flat: P3[] = [[side * 0.14, 0, ROOT[2] + 0.2], [side * 0.14, 0, z + way], [x, 0, z + way]];
  const pts = flat.map(([a, b, c]) => project(a, b, c).slice(0, 2) as [number, number]);
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, at, long: at[at.length - 1] };
}
export const OUT = Array.from({ length: RACKS }, (_, r) => road(r, -1));
export const HOME = Array.from({ length: RACKS }, (_, r) => road(r, 1));

function on(r: Road, d: number): [number, number] {
  let i = 1;
  while (i < r.at.length - 1 && r.at[i] < d) i++;
  const k = Math.max(0, Math.min(1, (d - r.at[i - 1]) / (r.at[i] - r.at[i - 1])));
  return [r.pts[i - 1][0] + (r.pts[i][0] - r.pts[i - 1][0]) * k, r.pts[i - 1][1] + (r.pts[i][1] - r.pts[i - 1][1]) * k];
}

/** A mark `d` units along a road, out or (from the far end) home, with its trail. */
export function mark(c: Ctx, r: Road, d: number, what: LitKey, home = false): void {
  const at = (v: number) => on(r, home ? r.long - v : v);
  const tail: [number, number][] = [];
  for (let k = 0; k <= 6; k++) tail.push(at(Math.max(0, d - k * 5)));
  const [a, b] = [at(d + 0.5), at(d - 0.5)];
  const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
  spark(c, tail[0][0], tail[0][1], what, 5);
  streak(c, tail, (a[0] - b[0]) / l, (a[1] - b[1]) / l, LIT[what], 0.86);
}

// ---- The hall itself ----

/** How brightly each machine burns: blue asked, green just answered, amber late; and whether the query uses it. */
export interface Lamps { blue: Float32Array; green: Float32Array; amber: Float32Array; used: number }
export const lamps = (): Lamps => ({ blue: new Float32Array(HALL), green: new Float32Array(HALL), amber: new Float32Array(HALL), used: 0 });

const glsl = (v: number) => (Number.isInteger(v) ? `${v}.` : `${v}`);
const BODY = `
uniform sampler2D cells; uniform float hearth;
const float TALL = ${glsl(TALL)}, DEEP = ${glsl(DEEP)}, AISLE = ${glsl(AISLE)}, HALF = ${glsl(COLS / 2)};
const float ROW[${ROWS}] = float[${ROWS}](${ROW_Z.map(glsl).join(', ')});
const vec3 BLUE = vec3(.33, .66, 1.), GREEN = vec3(.36, .92, .62), AMBER = vec3(1., .62, .2);
// The light of the lamps at (along the row, up), taken from the picture of them.
vec3 light(vec2 uv, float row) {
  vec4 c = texture(cells, vec2(uv.x, (row + clamp(uv.y, .06, .94)) / ${ROWS}.));
  return BLUE * c.r + GREEN * c.g + AMBER * c.b;
}
vec3 face(vec3 p, float row, float px) {
  float a = abs(p.x) - AISLE;
  float along = p.x < 0. ? HALF - a : HALF + a;
  vec2 g = vec2(fract(along) * ${WIDE}., p.y / TALL * ${SHELVES}.);
  vec2 id = vec2(floor(along) * ${WIDE}. + min(floor(g.x), ${WIDE - 1}.), min(floor(g.y), ${SHELVES - 1}.));
  vec4 c = texelFetch(cells, ivec2(int(id.x), int(row) * ${SHELVES} + int(id.y)), 0);
  vec2 f = fract(g) - .5;
  vec2 w = px * vec2(${WIDE}., ${SHELVES}. / TALL) * .8;
  vec2 m = smoothstep(vec2(.36, .33) + w, vec2(.36, .33) - w, abs(f));
  float win = m.x * m.y;
  float seam = smoothstep(.0, .035 + px, min(fract(along), 1. - fract(along)));
  vec3 body = mix(vec3(.04, .06, .11), vec3(.095, .14, .23), p.y / TALL) * (.35 + .65 * seam);
  vec2 uv = vec2(along / (2. * HALF), p.y / TALL);
  body += light(uv, row) * .15 * seam;
  float heat = max(c.r, max(c.g, c.b));
  vec3 glass = mix(vec3(.02, .034, .066), vec3(.1, .2, .37), c.a);
  vec3 lit = BLUE * c.r + GREEN * c.g + AMBER * c.b;
  lit += vec3(1., .95, .85) * heat * heat * .42 * smoothstep(.5, .0, length(f));
  return mix(body, glass + lit, win);
}
vec3 trace(vec3 ro, vec3 rd, float px, bool mirror, out float t, out vec3 hit, out float kind) {
  t = 1e9; kind = 0.; float at = 0.; vec3 n = vec3(0.);
  for (int i = 0; i < ${ROWS * 2}; i++) {
    float row = float(i / 2), s = (i & 1) == 0 ? -1. : 1.;
    vec3 mid = vec3(s * (AISLE + HALF * .5), TALL * .5, ROW[i / 2] + DEEP * .5), half_ = vec3(HALF * .5, TALL * .5, DEEP * .5);
    vec3 a = (mid - half_ * sign(rd) - ro) / rd, b = (mid + half_ * sign(rd) - ro) / rd;
    float near = max(a.x, max(a.y, a.z)), far = min(b.x, min(b.y, b.z));
    if (near > 0. && near < far && near < t) { t = near; at = row; n = near == a.z ? vec3(0., 0., 1.) : near == a.y ? vec3(0., 1., 0.) : vec3(1., 0., 0.); kind = 1.; }
  }
  if (kind == 0.) return vec3(0.);
  hit = ro + rd * t;
  if (n.z > .5) return face(hit, at, px * t);
  float along = (hit.x < 0. ? HALF - (abs(hit.x) - AISLE) : HALF + abs(hit.x) - AISLE);
  vec2 uv = vec2(along / (2. * HALF), .97);
  if (n.y > .5) {
    float back = (hit.z - ROW[int(at)]) / DEEP;
    float seam = smoothstep(0., .035 + px * t, min(fract(along), 1. - fract(along)));
    vec2 q = abs(vec2(fract(along) - .5, back - .56));
    float vent = smoothstep(.33, .3, q.x) * smoothstep(.24, .2, q.y);
    vec3 roof = mix(vec3(.2, .28, .41), vec3(.15, .215, .33), back) * (.55 + .45 * seam);
    roof = mix(roof, roof * .62, vent);
    roof += vec3(.12, .15, .2) * smoothstep(.1, .0, back);
    return roof + light(uv, at) * .22 * (1. - back);
  }
  return mix(vec3(.04, .06, .105), vec3(.075, .11, .18), hit.y / TALL);
}
void main() {
  vec2 p = vec2((at.x - .5) * ${W}., (at.y * ${HALL_H}. - ${glsl(HALL_H - MID_Y)})) / ${glsl(ZOOM)};
  vec3 ro = vec3(0., ${glsl(EYE[1])}, ${glsl(EYE[2])});
  vec3 rd = normalize(vec3(p.x, p.y * ${cp.toFixed(6)} - ${sp.toFixed(6)}, p.y * ${sp.toFixed(6)} + ${cp.toFixed(6)}));
  if (abs(rd.x) < 1e-5) rd.x = 1e-5;
  float px = ${W}. / size.x / ${glsl(ZOOM)};
  float t, kind; vec3 hit;
  vec3 c = trace(ro, rd, px, false, t, hit, kind);
  if (kind == 0.) {
    t = -ro.y / rd.y; hit = ro + rd * t;
    // The floor: dark, polished, laid in tiles, and lit by whatever faces it.
    vec2 tile = abs(fract(hit.xz + vec2(.5, .08)) - .5);
    float line = smoothstep(.485 - px * t, .5, max(tile.x, tile.y));
    c = vec3(.075, .115, .195) - vec3(.02, .03, .045) * line;
    int j = 0; while (j < ${ROWS - 1} && ROW[j] < hit.z) j++;
    float row = float(j), front = ROW[j] - hit.z;
    float a = abs(hit.x) - AISLE;
    float along = (hit.x < 0. ? HALF - max(a, 0.) : HALF + max(a, 0.)) / (2. * HALF);
    if (front > 0.) {
      float inn = smoothstep(-.7, .1, a) * smoothstep(HALF + 1.2, HALF - .1, a);
      vec3 l = vec3(0.);
      for (int k = -3; k <= 3; k++) l += light(vec2(along + float(k) * .022, .1 + .13 * float(k + 3)), row) / 7.;
      c += l * inn * .75 * exp(-front * 1.1);
    }
    float t2, k2; vec3 h2;
    vec3 r = trace(vec3(hit.x, 1e-3, hit.z), vec3(rd.x, -rd.y, rd.z), px * 2.5, true, t2, h2, k2);
    if (k2 > 0.) c = mix(c, r, .42 * exp(-t2 * .22));
    c += vec3(.3, .5, .95) * hearth * .5 * exp(-1.5 * length((hit.xz - vec2(0., ${glsl(ROOT[2])})) * vec2(.8, 1.)));
  }
  // Night air: the far rows are paler, and the corners fall away.
  c = mix(c, vec3(.17, .26, .42), .45 * smoothstep(18., 32., t));
  vec2 v = (at - vec2(.5, .5)) * vec2(.9, .8);
  c *= 1. - .75 * dot(v, v);
  color = vec4(c, 1.);
}`;

export interface HallArt { draw: (c: Ctx, l: Lamps, hearth: number) => void; close: () => void }

export function hallArt(): HallArt {
  let gl: Shade | null | undefined;
  const cells = { w: COLS * WIDE, h: ROWS * SHELVES, data: new Float32Array(HALL * 4) };
  const slots = Array.from({ length: HALL }, (_, i) => { const p = placeOf(i); return 4 * ((p.row * SHELVES + p.shelf) * COLS * WIDE + p.col * WIDE + p.slot); });
  const where = Array.from({ length: HALL }, (_, i) => lampAt(i));
  return {
    draw(c, l, hearth) {
      gl ??= shade(BODY) ?? null;
      const k = c.getTransform().a;
      if (gl) {
        for (let i = 0; i < HALL; i++) cells.data.set([l.blue[i], l.green[i], l.amber[i], i < l.used ? 1 : 0], slots[i]);
        gl.picture('cells', cells);
        c.drawImage(gl.draw(Math.round(W * k), Math.round(HALL_H * k), { hearth }), 0, 0, W, HALL_H);
      } else flat(c, l, where);
      // The halo of a late machine, over everything: it has to be found at a glance.
      c.save();
      c.globalCompositeOperation = 'lighter';
      const many = l.amber.reduce((a, b) => a + (b > 0.3 ? 1 : 0), 0);
      for (let i = 0; i < HALL; i++) if (l.amber[i] > 0.4) {
        c.globalAlpha = Math.min(1, (l.amber[i] - 0.4) * 1.7) * (0.34 + 0.6 / (1 + many / 5));
        spark(c, where[i][0], where[i][1], 'busy', many > 40 ? 3 : 3 + 4 / (1 + many / 5));
      }
      // The few that are left light the air round them.
      if (many < 8) for (let i = 0; i < HALL; i++) if (l.amber[i] > 0.3) { c.globalAlpha = 1; glow(c, where[i][0], where[i][1], 34, LIT.busy, (0.62 * l.amber[i]) / Math.max(1, many / 2)); }
      c.restore();
      const [x, y] = project(...ROOT);
      tower(c, { x: x - 17, y: y - 10, w: 32, h: 14, deep: 7, color: '#7f97c0', windows: [hearth, hearth] });
    },
    close: () => gl?.close(),
  };
}

/** The plainer hall: each rack a flat face with its lamps. */
function flat(c: Ctx, l: Lamps, where: [number, number, number][]): void {
  c.fillStyle = '#121b30'; c.fillRect(0, 0, W, HALL_H);
  for (let row = ROWS - 1; row >= 0; row--) for (let col = 0; col < COLS; col++) {
    const x = leftOf(col) + 0.03;
    const corners = [project(x, 0, rowZ(row)), project(x + 0.94, 0, rowZ(row)), project(x + 0.94, TALL, rowZ(row)), project(x + 0.94, TALL, rowZ(row) + DEEP), project(x, TALL, rowZ(row) + DEEP)];
    c.fillStyle = '#22304c'; c.beginPath(); corners.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.fill();
  }
  where.forEach(([x, y, k], i) => {
    const [w, h] = [k * 0.14, k * 0.11];
    c.fillStyle = i < l.used ? '#2b4066' : '#17223a'; c.fillRect(x - w / 2, y - h / 2, w, h);
    for (const [v, hue] of [[l.blue[i], 'request'], [l.green[i], 'answer'], [l.amber[i], 'busy']] as const) if (v > 0.03) { c.fillStyle = fade(LIT[hue], Math.min(1, v)); c.fillRect(x - w / 2, y - h / 2, w, h); }
  });
}

/** The second copy's leap from a slow machine to the one across the aisle that holds the same pages, `k` of the way over. */
export function leap(c: Ctx, from: number, to: number, k: number, color: string, alpha: number, wide = 1.3): void {
  const [a, b] = [lampAt(from), lampAt(to)];
  const top = Math.min(a[1], b[1]) - Math.min(46, Math.abs(a[0] - b[0]) * 0.32);
  const m = [(a[0] + b[0]) / 2, top];
  c.strokeStyle = fade(color, alpha); c.lineWidth = wide;
  c.beginPath(); c.moveTo(a[0], a[1]);
  const p = [a[0] + (m[0] - a[0]) * k, a[1] + (m[1] - a[1]) * k];
  const q = [m[0] + (b[0] - m[0]) * k, m[1] + (b[1] - m[1]) * k];
  c.quadraticCurveTo(p[0], p[1], p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k);
  c.stroke();
}
