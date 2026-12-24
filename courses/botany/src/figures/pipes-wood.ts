// The block of redwood sapwood in pipes.ts, worked out for every pixel: two
// cut faces that meet along an edge, the top one across the pipes and the
// front one down them. Any scale shows the same block, so the reader can go
// from rings to single pits. Lengths are micrometers: x along the edge, y up,
// z back into the block.

import { shade, type Shade } from '../../../../models/diagram-art/src/gl';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { NX, NZ, type Wood } from './pipes-sim';

/** A pipe is about this wide; it is this deep early in the year, and this late in it. */
export const WIDE = 36;
const [EARLY, LATE] = [42, 17];
/** Rows of wide pipes, then of narrow ones, in one ring. */
const [ROWS, THICK] = [21, 7];
const RING = ROWS * EARLY + THICK * LATE;
/** Rows of the ring in front of the cut, so that the front face is early wood. */
const FIRST = 4;
/** Pits along a wall are about this far apart, give or take. */
const [PITS, SPREAD] = [47, 17];

/** The eye: how far off it stands, in view widths, and the way it looks. */
const YAW = 0.42;
const PITCH = 0.62;
const FAR = 3;
/** Where the edge's middle falls on the picture: right of the middle, and above it (0 to 1, y up). */
const AIM = [0.52, 0.55] as const;

type V3 = [number, number, number];
const FWD: V3 = [Math.sin(YAW) * Math.cos(PITCH), -Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH)];
const RIGHT: V3 = [Math.cos(YAW), 0, -Math.sin(YAW)];
const UP: V3 = [Math.sin(YAW) * Math.sin(PITCH), Math.cos(PITCH), Math.cos(YAW) * Math.sin(PITCH)];
const EYE = FWD.map((v) => -v * FAR) as V3;

const hash = (x: number, y: number) => {
  // The shader's own hash, so that a finger finds the pipe the eye sees.
  const f = (v: number) => v - Math.floor(v);
  let [a, b, c] = [f(x * 0.1031), f(y * 0.1031), f(x * 0.1031)];
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d; b += d; c += d;
  return f((a + b) * c);
};
const rowAt = (z: number) => {
  const s = z + FIRST * EARLY;
  const ring = Math.floor(s / RING);
  const r = s - ring * RING;
  return ring * (ROWS + THICK) + (r < ROWS * EARLY ? r / EARLY : ROWS + (r - ROWS * EARLY) / LATE) - FIRST;
};
const warp = (x: number, y: number) => 2.4 * Math.sin(y * 0.012 + x * 0.006) + 1.1 * Math.sin(y * 0.031 - x * 0.011 + 2);

export interface Look {
  /** Micrometers across the view. */
  across: number;
  /** The pull on the water, MPa, and how far the flecks in it have risen, micrometers. */
  pull: number;
  rise: number;
}

/** Which pipe is at a point of the picture (0 to 1, y up), or -1. `tall` is its height over its width. */
export function pipeAt(px: number, py: number, across: number, tall: number): number {
  const [u, v] = [px - AIM[0], (py - AIM[1]) * tall];
  const d = FWD.map((f, k) => f * FAR + RIGHT[k] * u + UP[k] * v);
  const front = -EYE[2] / d[2];
  let [x, y, z] = [EYE[0] + d[0] * front, EYE[1] + d[1] * front, 0];
  if (y > 0) {
    const t = -EYE[1] / d[1];
    if (t <= 0) return -1;
    [x, y, z] = [EYE[0] + d[0] * t, 0, EYE[2] + d[2] * t];
  }
  x *= across; y *= across; z *= across;
  const i = Math.floor((x + warp(x, y)) / WIDE);
  const j = z > 0 ? Math.floor(rowAt(z + (0.3 + 0.4 * hash(i, 7)) * EARLY)) : 0;
  return Math.abs(i) < NX / 2 && j < NZ ? j * NX + i + NX / 2 : -1;
}
/** Where the point (x, y down the front face) falls on the picture, 0 to 1 with y up. */
export function onFront(x: number, y: number, across: number, tall: number): [number, number] {
  const p = [x / across - EYE[0], y / across - EYE[1], -EYE[2]];
  const dot = (a: V3) => a[0] * p[0] + a[1] * p[1] + a[2] * p[2];
  const k = FAR / dot(FWD);
  return [AIM[0] + dot(RIGHT) * k, AIM[1] + (dot(UP) * k) / tall];
}

/** A pit in the wall on the right of pipe `i` of the front row, near `y`: where its disc rests when the pull shuts it to the right. */
export function pitBy(i: number, y: number): [number, number] {
  const b = i - NX / 2 + 1;
  for (let k = Math.round(y / PITS); ; k--) {
    if (hash(k, b + 60) < 0.25) continue;
    const at = (k + 0.5 + (SPREAD / PITS) * (hash(b, k) - 0.5) - hash(b, 11)) * PITS;
    return [b * WIDE + 3.6 - warp(b * WIDE, at), at];
  }
}

const vec = (v: V3) => `vec3(${v.map((x) => x.toFixed(5)).join(',')})`;
const BODY = `
uniform float across, pull, rise; uniform sampler2D air;
const float W = ${WIDE}.; const float EARLY = ${EARLY}.; const float LATE = ${LATE}.;
float hash(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float warp(float x, float y) { return 2.4 * sin(y * .012 + x * .006) + 1.1 * sin(y * .031 - x * .011 + 2.); }
// How full of air a pipe is (x), and whether the wall on its right let it by (y).
vec2 state(float i, float j) { if (abs(i + .5) > ${NX / 2}. || j < 0. || j >= ${NZ}.) return vec2(0.); return texture(air, (vec2(i + ${NX / 2}., j) + .5) / vec2(${NX}., ${NZ}.)).xy; }
// The row at z, how far through it, and its depth.
vec3 row(float z) { float s = z + ${FIRST * EARLY}.; float n = floor(s / ${RING}.); float r = s - n * ${RING}.;
  bool e = r < ${ROWS * EARLY}.; float q = e ? r / EARLY : ${ROWS}. + (r - ${ROWS * EARLY}.) / LATE;
  return vec3(n * ${ROWS + THICK}. + floor(q) - ${FIRST}., fract(q), e ? EARLY : LATE); }
vec3 water(float k) { // harder pulled is paler and brighter
  vec3 a = vec3(.03, .22, .40), b = vec3(.09, .50, .74), c = vec3(.36, .80, .97), d = vec3(.68, .93, 1.);
  return k < 1. ? mix(a, b, k) : k < 2. ? mix(b, c, k - 1.) : mix(c, d, min(1., (k - 2.) / 2.4)); }
const vec3 PALE = vec3(.93, .74, .50), RED = vec3(.56, .25, .15), DARK = vec3(.085, .045, .04);

vec3 top(float x, float z, float px) {
  x += warp(x, 0.);
  float i = floor(x / W), u = (x / W - i - .5) * W;
  vec3 r = row(z + (.3 + .4 * hash(vec2(i, 7.))) * EARLY);
  float late = step(r.z, 20.), wall = mix(2.5, 4.2, late);
  float ray = step(hash(vec2(i, 91.)), .13);
  u += ray * 2.5;
  vec2 h = vec2(W * .5 - wall - ray * 2.5, r.z * .5 - wall), p = vec2(u, (r.y - .5) * r.z);
  p.x += .05 * p.y * (hash(vec2(i, r.x)) - .5) * 3.;
  float c = min(h.x, h.y) * .62;
  vec2 q = abs(p) - h + c;
  float sd = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - c;
  float a = state(i, r.x).x;
  // The wall: pale where it is lit, with the dark seam where two pipes are glued.
  float seam = smoothstep(wall * .62, wall, sd) * (1. - late * .5);
  vec3 wood = mix(PALE, RED, .12 + .55 * seam + .42 * late);
  wood *= .86 + .28 * noise(vec2(x, z) * .5);
  wood += .25 * vec3(1., .85, .6) * smoothstep(1.6, 0., sd) * step(0., sd);
  // Into the pipe: the far wall shows, then the dark or the water.
  float deep = clamp((p.y / h.y) * .5 + .5, 0., 1.);
  vec3 dry = mix(DARK * .5, mix(RED, PALE, .3) * .75, pow(deep, 3.) * .9);
  vec3 wet = water(pull);
  float rim = smoothstep(-5., -.5, sd);
  wet = wet * (.62 + .5 * deep) + rim * .32 * vec3(.8, .95, 1.) + .5 * smoothstep(3.4, 1.4, length(p - vec2(-h.x * .35, h.y * .3)));
  vec3 lumen = mix(wet, dry, smoothstep(.0, .5, a));
  float in_ = smoothstep(px, -px, sd);
  vec3 col = mix(wood, lumen, in_);
  // A ray: a thin line of living cells running back through the wood.
  col = mix(col, mix(RED, PALE, .5) * (.7 + .3 * step(.12, fract(z / 60.))), ray * smoothstep(1.7 + px, 1.7, abs(u - 2.5 + W * .5 - 1.8)));
  return col;
}

vec3 front(float x, float y, float px) {
  float raw = x; x += warp(x, y);
  float i = floor(x / W), u = (x / W - i - .5) * W;
  float b = floor(x / W + .5), dx = x - b * W;             // the nearest wall, and how far right of it
  vec2 L = state(b - 1., 0.), R = state(b, 0.), me = dx < 0. ? L : R;
  const float wall = 2.6; float hw = W * .5 - wall;
  // The pipe, cut open: a round trough of water, or an empty one.
  float c = clamp(u / hw, -1., 1.), n = sqrt(1. - c * c);
  float heart = -220. - 90. * hash(vec2(i, 3.)) , gap = me.x * me.x * 4000.;
  float to = gap - abs(y - heart) - 9. * n;                 // above 0 in the air; the water's end is hollow
  vec3 wet = water(pull);
  vec3 w = wet * (.22 + .84 * pow(n, .8)) + .34 * smoothstep(.13, .0, abs(c + .46)) * vec3(.8, .95, 1.) + .16 * wet * smoothstep(.2, 0., abs(c - .5));
  float lane = floor((c + 1.) * 2.5), run = (y - rise * (1.1 - .5 * c * c)) / 46. + hash(vec2(i, lane)) * 9., bead = hash(vec2(floor(run), i * 7. + lane));
  float fy = (fract(run) - .5) * 46., fx = (fract((c + 1.) * 2.5) - .5) * hw * .4;
  w += step(.74, bead) * vec3(.75, .95, 1.) * smoothstep(1., .2, length(vec2(fx / 1.5, fy / 11.))) * .75 * smoothstep(2., .8, px);
  vec3 skin = mix(RED, PALE, .32);
  vec3 dry = skin * (.13 + .42 * smoothstep(-.7, 1., c) * n) * (.85 + .3 * noise(vec2(x * .8, y * .05)));
  // Pits in the wall behind, face on.
  float k2 = floor(y / 34. + hash(vec2(i, 40.))), cy = (y / 34. + hash(vec2(i, 40.)) - k2 - .5) * 34.;
  float ringd = length(vec2(u * 1.1, cy)) ;
  dry += skin * step(.35, hash(vec2(k2, i))) * (.20 * smoothstep(1.3, .3, abs(ringd - 7.5)) - .25 * smoothstep(3., 1.8, ringd)) * smoothstep(2.4, .6, px);
  dry += .5 * vec3(.6, .85, .95) * smoothstep(1.6, .3, length(vec2(u - 7. * (hash(vec2(k2, i + 9.)) - .5), cy - 9.))) * step(.72, hash(vec2(k2, i + 5.))) * smoothstep(1.6, .5, px);
  float airy = smoothstep(-px, px, to) * step(.001, me.x);
  vec3 col = mix(w, dry, airy) + airy * vec3(.8, .95, 1.) * .8 * smoothstep(4., .0, abs(to));
  // The wall between, with its pits: a swelling on either side, a hole in each, and the disc between them.
  float P = ${PITS}., f = y / P + hash(vec2(b, 11.)), k = floor(f), dy = (fract(f) - .5) * P - ${SPREAD}. * (hash(vec2(b, k)) - .5);
  float pit = step(.2, hash(vec2(k, b + 60.))) * smoothstep(3.4, 1.4, px);
  float R0 = 12.5, e = clamp(1. - dy * dy / (R0 * R0), 0., 1.), dome = pit * sqrt(e);
  float outer = wall + 5.4 * dome, inner = pit * (step(abs(dy), R0 - 1.2) * (wall + 5.4 * dome - 2.5));
  float ax = abs(dx);
  float solid = smoothstep(px, -px, ax - outer);
  float seam = smoothstep(1.1 + px, .1, ax) * (1. - pit * step(abs(dy), R0));
  vec3 wood = mix(PALE, RED, .10 + .5 * seam + .18 * smoothstep(0., outer, ax)) * (.88 + .2 * noise(vec2(x * 1.6, y * .09)));
  wood *= 1. + .22 * (dx < 0. ? 1. : -1.) * smoothstep(.2, 1., ax / outer);
  float hole = pit * smoothstep(3.1 + px, 3.1 - px, abs(dy));
  col = mix(col, wood, solid * (1. - hole));
  // Inside the pit. The disc goes to the side that still has water; where air got by, it has slipped through.
  float push = (L.x - R.x), slip = L.y * min(L.x, R.x), sidev = slip > .01 ? (hash(vec2(b, 5.)) - .5 > 0. ? 1. : -1.) : sign(push);
  float at_ = sidev * mix(smoothstep(0., .5, abs(push)) * 3.6, 6.6, step(.01, slip) * smoothstep(0., .6, slip));
  float chamber = pit * smoothstep(px, -px, ax - inner) * step(.1, inner);
  bool left_ = dx < at_ * (.4 + .6 * step(abs(dy), 5.5));
  vec3 fill = mix(wet * .8, DARK, smoothstep(.1, .5, left_ ? L.x : R.x));
  col = mix(col, fill, chamber);
  float strand = at_ * smoothstep(R0 - 1., 5., abs(dy));
  float thread = chamber * smoothstep(.45 + px, .1, abs(dx - strand)) * step(5., abs(dy)) * (.45 + .55 * step(.5, fract(dy * .45)));
  col = mix(col, vec3(1., .88, .66), thread * .75);
  float shut = smoothstep(.1, .6, abs(push)), fat = 1.6 + .5 * shut, tall = slip > .01 ? 4.6 : 6.2, shift = slip * 2.6;
  float away = length(vec2(dx - at_, max(0., abs(dy - shift) - tall + fat)));
  float disc = pit * smoothstep(px, -px, away - fat);
  vec3 gold = mix(vec3(.66, .38, .21), vec3(1.15, .84, .25), shut) * (1.05 - .25 * smoothstep(-1.4, 1.4, dx - at_));
  col = mix(col, vec3(.10, .05, .04), pit * .55 * smoothstep(1.1 + px, 1.1 - px, away - fat - .3) * smoothstep(1.2, .5, px));
  col = mix(col, gold, disc);
  return col;
}

vec3 look(vec2 at) {
  vec2 v = (at - vec2(${AIM[0]}, ${AIM[1]})) * vec2(1., size.y / size.x);
  vec3 eye = ${vec(EYE)}, d = ${vec(FWD)} * ${FAR.toFixed(2)} + ${vec(RIGHT)} * v.x + ${vec(UP)} * v.y;
  float t = -eye.z / d.z; vec3 p = eye + d * t, col;
  float edge = p.y;
  if (p.y > 0.) {
    float s = -eye.y / d.y; p = eye + d * s;
    col = top(p.x * across, p.z * across, .7 * across * s / size.x) * mix(1.06, .5, smoothstep(0., 1.3, p.z));
    col = mix(col, vec3(.06, .15, .115), smoothstep(.45, 1.7, p.z));
  } else col = front(p.x * across, p.y * across, .62 * across * t / size.x) * mix(.97, .5, smoothstep(.1, .95, -p.y));
  // The cut edge catches the light.
  return col + vec3(1., .85, .6) * .16 * smoothstep(.012, 0., abs(edge));
}
void main() {
  vec3 col;
  if (across < 700.) col = look(at);
  else { // small and many: nine looks to a pixel, so that rows of pipes do not shimmer
    for (int k = 0; k < 9; k++) col += clamp(look(at + (vec2(k % 3, k / 3) - 1.) / 3. / size), 0., 1.) / 9.;
  }
  color = vec4(pow(clamp(col, 0., 1.), vec3(.92)), 1.);
}`;

/** The block, drawn by the graphics chip, or plainly where there is none. */
export function block() {
  let gpu: Shade | null | undefined;
  const data = new Float32Array(NX * NZ * 4);
  let fresh = true;
  return {
    /** Move each pipe's air on by `dt` seconds after the wood changed. True while something still moves. */
    ease(w: Wood, dt: number): boolean {
      let moving = false;
      for (let i = 0; i < NX * NZ; i++) {
        const v = data[i * 4];
        if (v !== w.air[i]) {
          data[i * 4] = w.air[i] ? Math.min(1, v + dt / 0.55) : 0;
          moving = true;
        }
        data[i * 4 + 1] = w.slipped[i];
      }
      fresh ||= moving;
      return moving;
    },
    paint(c: Ctx, x: number, y: number, w: number, h: number, o: Look): void {
      if (gpu === undefined) gpu = shade(BODY);
      if (gpu) {
        if (fresh) gpu.picture('air', { w: NX, h: NZ, data }, { smooth: false });
        fresh = false;
        const k = Math.min(c.getTransform().a, o.across < 700 ? 2 : 1.5);
        c.drawImage(gpu.draw(Math.round(w * k), Math.round(h * k), { across: o.across, pull: o.pull, rise: o.rise }), x, y, w, h);
        return;
      }
      // No WebGL: the front face alone, as strips.
      c.save();
      c.beginPath(); c.rect(x, y, w, h); c.clip();
      const n = Math.ceil(o.across / WIDE / 2) + 1;
      for (let i = -n; i < n; i++) {
        const [a, b] = [onFront(i * WIDE + 3, 0, o.across, h / w), onFront((i + 1) * WIDE - 3, 0, o.across, h / w)];
        const gone = Math.abs(i) < NX / 2 && data[(i + NX / 2) * 4] > 0.5;
        c.fillStyle = gone ? '#241512' : '#7cc0e2';
        c.fillRect(x + a[0] * w, y, (b[0] - a[0]) * w, h);
      }
      c.restore();
    },
    close: () => gpu?.close(),
  };
}
