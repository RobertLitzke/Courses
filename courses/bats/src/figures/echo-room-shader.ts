// The cellar as its echoes draw it, worked out for every pixel: a ray to the
// stone, then for each of the bat's last calls whether the echo from there is
// back yet, how loud it was and how long it has been fading. The laws are
// echo-room.ts's, written again in GLSL with its numbers put in.

import { absorption, CALL_DB, SPEED } from './ultrasound';
import { APART, BAY, END, FADE, FAINTEST, GAP, HALF, HIGH, KHZ, ROWS, SPRING, wallLevel, wireStrength } from './echo-room';

/** Calls the shader is told of: enough for the longest echo at the fastest calling. */
export const MOST = 12;
/** The view: its height in drawing units, the horizon's place down it, and units to a meter at a meter. */
export const VIEW = 286;
export const EYE = 126;
export const LENS = 236;
/** The view is from a little behind and above the bat. */
export const BACK = 0.45;
export const ABOVE = 0.17;

const n = (v: number) => (Number.isInteger(v) ? `${v}.` : v.toFixed(6));
/** The part of the wall's law that does not change with distance. */
const WALL0 = wallLevel(1) + 2 * absorption(KHZ);

export const CELLAR = `
uniform vec3 eye;        // the bat's middle: x, z, and how far it leans
uniform float cam;       // where the view stands, sideways
uniform vec4 calls[${MOST}]; // newest first: x, z, seconds ago, heard (1) or not
uniform float gaps[4];
uniform vec2 hits[4];    // the wire touched in each row, and how brightly it is marked

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

float soft(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
/** Two solids cut to their overlap, the corner worn round by k. */
float worn(float a, float b, float k) { vec2 u = max(vec2(k + a, k + b), 0.); return min(-k, max(a, b)) + length(u); }

float map(vec3 p) {
  vec2 q = vec2(p.x, max(p.y - ${n(SPRING)}, 0.));
  float r = length(q);
  float zz = mod(p.z + ${n(BAY / 2)}, ${n(BAY)}) - ${n(BAY / 2)};
  float wall = ${n(HALF)} - r;
  // A rib of dressed stone, and the pier it stands on.
  float rib = worn(${n(HALF - 0.17)} - r, abs(zz) - .13, .035);
  float foot = max(max(${n(HALF - 0.24)} - abs(p.x), abs(zz) - .19), min(p.y - .34, abs(p.y - ${n(SPRING)}) - .06));
  float room = max(min(min(wall, rib), foot), p.z - ${n(END + 0.35)});
  // Casks along the walls, in some of the bays.
  float bay = floor(p.z / ${n(BAY)});
  float side = mod(bay, 2.) < 1. ? 1. : -1.;
  vec3 k = vec3(p.x - side * 1.08, p.y - .33, p.z - (bay + .5) * ${n(BAY)});
  float cask = max(length(k.xy) - .3 + .5 * k.z * k.z, abs(k.z) - .36) * .9;
  // The end wall, with a doorway through it.
  vec2 e = vec2(p.x, max(p.y - 1.45, 0.));
  float end = max(${n(END)} - p.z, .6 - length(e));
  end = max(end, p.z - ${n(END + 0.35)});
  return min(min(min(room, max(p.y, p.z - ${n(END + 0.35)})), max(cask, p.z - ${n(END)})), end);
}

/** Echo from a wall d away, 0 to 1. */
float wall(float d) { return clamp((${n(WALL0)} - 20. * log(max(d, .15)) / log(10.) - ${n(2 * absorption(KHZ))} * d - ${n(FAINTEST)}) / ${n(92 - FAINTEST)}, 0., 1.); }
/** Echo from a wire d away: shown against the wires' own range of loudness, or the stone would drown it. */
float wire(float d) { return clamp((${n(CALL_DB - 20 + wireStrength())} - 30. * log(max(d, .15)) / log(10.) - ${n(2 * absorption(KHZ))} * d - ${n(FAINTEST)}) / 16., 0., 1.); }

/** At p: x how brightly its last echo still shows, y how lately it came (1 just now). */
vec2 heard(vec3 p, bool thin) {
  vec2 best = vec2(0.);
  for (int i = 0; i < ${MOST}; i++) {
    if (calls[i].w < .5) break;
    float d = distance(p, vec3(calls[i].x, ${n(HIGH)}, calls[i].y));
    float age = calls[i].z - 2. * d / ${n(SPEED)};
    if (age < 0.) continue;
    // A new echo comes up over what is left of the one before.
    float v = (thin ? wire(d) : wall(d)) * smoothstep(0., .0012, age) * exp(-age / ${n(FADE)});
    if (v > best.x) best = vec2(v, exp(-age / .007));
    if (age > .0012) break;
  }
  return best;
}

/** Dark, through deep teal, to the pale of a loud echo. */
vec3 teal(float v) {
  vec3 c = mix(vec3(.014, .01, .035), vec3(.06, .1, .27), smoothstep(0., .16, v));
  c = mix(c, vec3(.06, .36, .46), smoothstep(.1, .36, v));
  c = mix(c, vec3(.36, .87, .82), smoothstep(.3, .74, v));
  return mix(c, vec3(.95, 1., .97), smoothstep(.7, 1.1, v));
}

void main() {
  vec2 px = vec2((at.x - .5) * 400., at.y * ${n(VIEW)} - ${n(VIEW - EYE)});
  float lean = eye.z * .35;
  px = mat2(cos(lean), sin(lean), -sin(lean), cos(lean)) * px;
  vec3 ro = vec3(cam, ${n(HIGH + ABOVE)}, eye.y - ${n(BACK)});
  vec3 rd = normalize(vec3(px / ${n(LENS)}, 1.));
  float t = .05;
  float far = 1.;
  for (int i = 0; i < 70; i++) {
    float d = map(ro + rd * t);
    if (d < .002 * t) { far = 0.; break; }
    t += d;
    if (t > 17.) break;
  }
  vec3 p = ro + rd * t;
  vec3 c = teal(0.);
  if (far < .5) {
    vec2 h = vec2(.004, 0.);
    float m = map(p);
    vec3 nrm = normalize(vec3(map(p + h.xyy), map(p + h.yxy), map(p + h.yyx)) - m);
    // Blocks of stone: courses along the wall and round the vault, flags on the floor.
    vec2 q = vec2(p.x, max(p.y - ${n(SPRING)}, 0.));
    float round_ = p.y < ${n(SPRING)} ? p.y : ${n(SPRING)} + ${n(HALF)} * atan(p.y - ${n(SPRING)}, abs(p.x));
    bool flag = nrm.y > .8 && p.y < .05;
    vec2 s = flag ? p.zx / vec2(.62, .5) : vec2(p.z / .44, round_ / .202);
    if (abs(nrm.z) > .7) s = vec2(p.x / .4, p.y / .202);
    s.x += .5 * mod(floor(s.y), 2.);
    vec2 cell = floor(s) + (p.x > 0. && !flag ? 37. : 0.);
    vec2 g = min(fract(s), 1. - fract(s)) * (flag ? vec2(.62, .5) : vec2(.44, .202));
    float blur = .006 + t * .0035;
    float seam = min(g.x, g.y);
    float rough_ = .6 * soft(s * vec2(5., 3.) + cell) + .3 * soft(s * vec2(13., 8.)) + .25 * soft(s * vec2(37., 23.)) / (1. + t * .3);
    float joint = 1. - .42 * (1. - smoothstep(0., .003 + blur, seam)) / (1. + t * .3) - .22 * (1. - smoothstep(0., .05, seam)) / (1. + t * .15);
    nrm = normalize(nrm + .2 * (vec3(hash(cell), hash(cell + 3.1), hash(cell + 7.7)) - .5));
    float stone = (.86 + .14 * hash(cell + 1.7)) * joint * (.52 + .85 * rough_);
    float side = mod(floor(p.z / ${n(BAY)}), 2.) < 1. ? 1. : -1.;
    vec3 k = vec3(p.x * side - 1.08, p.y - .33, abs(mod(p.z, ${n(BAY)}) - ${n(BAY / 2)}));
    if (k.z < .4 && length(k.xy) < .32 && p.y > .005) {
      nrm = normalize(vec3(map(p + h.xyy), map(p + h.yxy), map(p + h.yyx)) - m);
      float stave = abs(fract(k.z > .345 ? k.x * 11. : atan(k.y, k.x) * 2.9) - .5);
      stone = .72 * (1. - .5 * smoothstep(.42, .5, stave)) + .45 * smoothstep(.022, .014, min(abs(k.z - .27), abs(k.z - .12)));
    }
    // Sound comes back best from what faces the bat.
    vec3 to = normalize(vec3(eye.x, ${n(HIGH)}, eye.y) - p);
    float face = max(dot(nrm, to), 0.);
    float shape = .1 + .72 * face + .5 * pow(face, 14.);
    vec2 e = heard(p, false);
    c = teal(e.x * shape * stone * 1.1 + e.x * e.y * .5 * (.25 + shape));
    // The call going out: a thin line of violet running away down the stone, once, faster than the echo comes back.
    for (int i = 0; i < 3; i++) {
      float d = distance(p, vec3(calls[i].x, ${n(HIGH)}, calls[i].y));
      float gone = calls[i].z * ${n(SPEED)} - d;
      float edge = exp(-gone * gone / .01) + .4 * exp(-(gone - .32) * (gone - .32) / .01) + .2 * exp(-(gone - .64) * (gone - .64) / .012);
      c += vec3(.62, .42, 1.) * edge * .8 * exp(-d * .3) * (calls[i].z < .5 ? 1. : 0.) * (.5 + .5 * stone);
    }
  }
  for (int k = 3; k >= 0; k--) {
    float z = ${ROWS.map((z, i) => (i < ROWS.length - 1 ? `k == ${i} ? ${n(z)} : ` : n(z))).join('')};
    float w = (z - ro.z) / rd.z;
    if (w <= .05 || (w > t && far < .5)) continue;
    vec3 b = ro + rd * w;
    float gone = 1. - smoothstep(0., .22, eye.y - z);
    if (gone <= 0.) continue;
    float side = b.x < gaps[k] ? -1. : 1.;
    float u = max(abs(b.x - gaps[k]) - ${n(GAP / 2)}, -9.);
    float j = max(0., floor(u / ${n(APART)} + .5));
    float at_ = gaps[k] + side * (${n(GAP / 2)} + j * ${n(APART)});
    if (abs(at_) > ${n(HALF - 0.06)}) continue;
    float off = abs(b.x - at_) * ${n(LENS)} / w;
    float thick = .75 + .6 / w;
    float line = exp(-off * off / (thick * thick));
    float halo = .26 * exp(-off / (3. + 3. / w));
    vec2 e = heard(vec3(at_, b.y, z), true);
    float v = e.x > 0. ? .3 * smoothstep(0., .12, e.x) + .7 * e.x : 0.;
    c = mix(c, vec3(.8, 1., .95), line * min(1., v * 1.35) * gone);
    c += vec3(.35, .85, .8) * halo * v * gone * (1. + e.y);
    float hit = abs(at_ - hits[k].x) < .01 ? hits[k].y : 0.;
    c = mix(c, vec3(1., .68, .55), line * hit);
    c += vec3(1., .42, .3) * halo * 1.6 * hit;
  }
  // The picture closes in at its edges.
  float edge = length((at - vec2(.5, .52)) * vec2(1.05, 1.1));
  c *= 1. - .55 * smoothstep(.42, .8, edge);
  color = vec4(c, 1.);
}
`;
