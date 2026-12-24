// The cave of `two-shadows`, worked out for every pixel: a ray from the eye to
// what it meets, then from there toward the fire to see what stands in the
// way. The things and their places are cave-fire.ts's, written out in GLSL.

import { BASE, FIRE, GLEAM, HORSE, LOW, ODDS, outside, PART, REACH, SIDE, SIDES, type Held, type Part } from './cave-fire';
import { H, W } from './cave-fire-view';

const n = (v: number) => (Number.isInteger(v) ? `${v}.` : v.toFixed(5));
const still = { walk: 0, turn: 0 };

/** What each part is made of, by number: see `paint` below. */
const STUFF: Partial<Record<Part, number>> = { neck: 2, fore: 2, head: 3, ear: 2, dock: 4, tail: 4, thigh: 5, shank: 5, thigh2: 5, shank2: 5, barrel: 6, chest: 6, lip: 6 };

const tapers = (h: Held, clay: boolean) => [
  ...h.parts.map((k) => `add(d, m, taper(q, vec3(${PART[k].slice(0, 3).map(n)}), vec3(${PART[k].slice(3).map(n)})), ${clay ? 1 : (STUFF[k] ?? 7)}.);`),
  ...(h.props ?? []).map((k) => `add(d, m, taper(q, vec3(${k.slice(0, 3).map(n)}), vec3(${k.slice(3).map(n)})), 7.);`),
  ...h.poles.map((x) => `add(d, m, rod(q, ${n(x)}), 7.);`),
].join('\n    ');

/** One held thing: in its own coordinates, near enough to be worth working out. */
const held = (h: Held, side: number, clay: boolean, more = '') => {
  const mid = h.parts.flatMap((k) => [[PART[k][0], PART[k][1]], [PART[k][3], PART[k][4]]]);
  const x = mid.reduce((a, b) => a + b[0], 0) / mid.length;
  const r = Math.max(...mid.map((p) => Math.hypot(p[0] - x, (p[1] - 0.24)))) + 0.1;
  return `
  q = own(p, ${n(side * SIDE)}, ${n(h.far)}, ${n(h.axis)});
  b = max(length(q - vec3(${n(x)}, max(min(q.y, .24), -.6), 0.)) - ${n(r)}, 0.);
  if (b * ${n(h.far)} > .12) { if (b * ${n(h.far)} < best.x) best = vec2(b * ${n(h.far)} + .05, 0.); }
  else {
    float d = 9., m = 0.;
    ${tapers(h, clay)}
    ${more}
    if (d * ${n(h.far)} < best.x) { best = vec2(d * ${n(h.far)}, m); if (keep) at_ = q; }
  }`;
};

/** Everyone who holds something up, standing under it. */
const people = [[outside([0, 0, 0], SIDES.horse, HORSE, still), 0.12] as const, ...ODDS.map((h) => [outside([h.axis, 0, 0], SIDES.odds, h, still), 0.12] as const)]
  .map(([p, off], i) => `best = person(p - vec3(${n(p[0] - 0.02)} + walk, 0., ${n(p[2] + off)}), ${i}., best);`).join('\n  ');

export const CAVE = `
uniform vec3 eye;
uniform mat3 look;
uniform vec3 flame;    // the fire's middle as it wavers sideways and up, and its strength
uniform float lens;    // units across the picture to a meter, a meter from the eye
uniform float walk;
uniform float turn;
uniform float open;    // how far the pupils have opened for the dark: 1 at the wall, 0 at the fire
uniform float dazzle;  // more light than the eyes are ready for
uniform float clock;
uniform sampler2D rock; // height, and its slope both ways

vec3 at_;              // the last thing looked up, in its own coordinates
float who_;            // and, of the carriers, which one
const bool yes = true;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

float taper(vec3 p, vec3 a, vec3 b) {
  vec2 u = b.xy - a.xy;
  float l2 = dot(u, u), rr = a.z - b.z, a2 = l2 - rr * rr, il = 1. / l2;
  vec3 pa = vec3(p.xy - a.xy, p.z);
  float y = dot(pa.xy, u), z = y - l2;
  vec3 c = vec3(pa.xy * l2 - u * y, pa.z * l2);
  float x2 = dot(c, c), y2 = y * y * l2, z2 = z * z * l2, k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il - b.z;
  if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il - a.z;
  return (sqrt(x2 * a2 * il) + y * rr) * il - a.z;
}
float rod(vec3 q, float x) { q.x -= x; q.y -= clamp(q.y, -.75, 0.); return length(q) - .0125; }
float box(vec3 p, vec3 b) { p = abs(p) - b; return length(max(p, 0.)) + min(max(p.x, max(p.y, p.z)), 0.); }
void add(inout float d, inout float m, float e, float k) { if (e < d) { d = e; m = k; } }

vec3 own(vec3 p, float a, float far, float axis) {
  vec2 d = vec2(p.x - walk - ${n(FIRE[0])}, p.z - ${n(FIRE[2])});
  float c = cos(a), s = sin(a);
  float u = (d.x * c + d.y * s) / far - axis, w = (d.x * s - d.y * c) / far - ${n(REACH)};
  float tc = cos(turn), ts = sin(turn);
  return vec3(u * tc + w * ts + axis, ${n(FIRE[1])} + (p.y - ${n(FIRE[1])}) / far - ${n(BASE)}, w * tc - u * ts);
}

/** The two things held up: distance, and what is there. */
vec2 things(vec3 p, bool keep) {
  vec2 best = vec2(9., 0.);
  vec3 q; float b;
  ${held(HORSE, SIDES.horse, true, 'add(d, m, box(q - vec3(0., -.02, 0.), vec3(.225, .014, .06)) - .004, 14.); vec3 k = q; k.y -= clamp(k.y, -.55, -.03); add(d, m, length(k) - .016, 7.);')}
  ${ODDS.map((h) => held(h, SIDES.odds, false, h.parts.includes('barrel') ? 'vec2 e = vec2(length(vec2((q.x + .1) * .72, abs(q.z) - .058)) - .036, q.y - .303); add(d, m, length(e) - .0085, 6.); vec2 r = vec2(length(q.yz - vec2(.31, 0.)), q.x + .184); add(d, m, length(vec2(max(r.x - .034, 0.), r.y)) - .0125, 6.); r = vec2(length(q.yz - vec2(.281, 0.)), q.x - .2); add(d, m, length(vec2(max(r.x - .024, 0.), r.y)) - .009, 6.);' : '')).join('\n')}
  return best;
}

float arm(vec3 p, vec3 a, vec3 b, float r) { p -= a; b -= a; return length(p - b * clamp(dot(p, b) / dot(b, b), 0., 1.)) - r; }

/** Someone with a pole in both hands, back to the fire: a tunic, a cloak thrown over the left shoulder, short hair. */
vec2 person(vec3 p, float who, vec2 best) {
  float b = length(vec2(length(p.xz), max(p.y - 1.45, 0.))) - .34;
  if (b > .1) return b < best.x ? vec2(b, 0.) : best;
  vec3 s = vec3(abs(p.x), p.yz);
  float ring = atan(p.z, p.x);
  float robe = taper(p, vec3(0., .2, .2), vec3(0., 1.06, .125));
  robe += (.012 * sin(ring * 11. + who * 2. + p.y * 2.) + .005 * sin(ring * 23. - p.y * 5.)) * smoothstep(1.15, .6, p.y);
  robe = min(robe, taper(s, vec3(0., 1.16, .07), vec3(.135, 1.115, .066)));
  robe = min(robe, arm(s, vec3(.15, 1.11, 0.), vec3(.205, .95, -.05), .05));
  float head = length((p - vec3(0., 1.37, -.008)) * vec3(1.16, .87, 1.)) - .087;
  head = min(head, arm(p, vec3(0., 1.18, .012), vec3(0., 1.31, .004), .043));
  head = min(head, length((s - vec3(.08, 1.365, .004)) * vec3(1.6, 1., 1.)) - .021);
  float hair = length((p - vec3(0., 1.392, .014)) * vec3(1.12, .98, 1.)) - .093 + .004 * sin(p.x * 90.) * sin(p.y * 80. + p.z * 70.);
  hair = max(hair, 1.335 - p.y - smoothstep(-.02, -.09, p.z) * .2);
  float fore = arm(s, vec3(.205, .95, -.05), vec3(.03, 1.17, -.125), .031);
  float near_ = min(min(robe, head), min(hair, fore));
  if (near_ < best.x) {
    best = vec2(near_, near_ == robe ? 8. : near_ == hair ? 17. : 9.);
    at_ = p; who_ = who;
  }
  return best;
}

/** Someone chained, sitting on the ground and facing the wall. */
vec2 sitter(vec3 p, vec2 best) {
  float b = length(p - vec3(0., .6, 0.)) - .72;
  if (b > .1) return b < best.x ? vec2(b, 0.) : best;
  float back = taper(p, vec3(0., .2, .27), vec3(0., .82, .15));
  vec3 s = vec3(abs(p.x), p.yz);
  back = min(back, taper(s, vec3(.02, .9, .085), vec3(.185, .825, .072)));
  back = min(back, taper(s, vec3(.2, .8, .07), vec3(.25, .5, .06)));
  back += .008 * sin(p.x * 34. + p.y * 9.) * smoothstep(.95, .6, p.y);
  back = min(back, length((p - vec3(0., .2, -.35)) * vec3(.8, 1., .75)) - .22);
  float head = length((p - vec3(0., 1.125, .012)) * vec3(1.02, .9, .92)) - .1;
  head = min(head, taper(p, vec3(0., .92, .052), vec3(0., 1.08, .068)));
  // The iron collar and its chain.
  float iron = length(vec2(length(p.xz) - .068, p.y - .965)) - .013;
  if (iron < best.x) best = vec2(iron, 16.);
  if (back < best.x) best = vec2(back, 10.);
  if (head < best.x) best = vec2(head, 11.);
  return best;
}

float lowTop(float x) { return ${n(LOW.top)} - .012 * sin(x * 9.) * sin(x * 23. + 1.); }

float room(vec3 p) {
  vec2 q = abs(vec2(p.x / 3.15, (p.y - 1.15) / 2.75));
  q.x += .035 * sin(p.z * 2.1 + p.y * 1.3) + .02 * sin(p.z * 5.3 - p.y * 3.1);
  q.y += .04 * sin(p.z * 1.7 + p.x * 1.9) + .02 * sin(p.x * 5. + p.z * 3.7);
  float r = pow(q.x * q.x * q.x + q.y * q.y * q.y, .3333);
  float d = (1. - r) * 2.5;
  float wall = p.z + .05 * sin(p.x * 1.9 + 1.) * sin(p.y * 2.3) + .018 * sin(p.x * 6.1 + p.y * 2.) * sin(p.y * 7.3 - p.x);
  // The wall and the sides run into each other in a curve.
  vec2 k = max(vec2(.5 - d, .5 - wall), 0.);
  d = max(.5, min(d, wall)) - length(k);
  k = max(vec2(1. - d, p.z - 9.8), 0.);
  if (k.y > 0.) d = min(d, 1. - length(k));
  return min(d, p.y + .02 * sin(p.x * 3. + p.z * 2.) * sin(p.z * 4.1));
}

vec2 map(vec3 p) {
  vec2 best = vec2(room(p) * .85, 12.);
  float low = box(p - vec3(0., ${n(LOW.top / 2 - 0.05)}, ${n(LOW.z)}), vec3(${n(LOW.long)}, ${n(LOW.top / 2 + 0.05)} - .02 + lowTop(p.x) - ${n(LOW.top)}, ${n(LOW.half - 0.02)})) - .02;
  if (low < best.x) best = vec2(low, 13.);
  // The ledge the fire is laid on, and its logs.
  float ledge = length((p - vec3(0., .55, 8.25)) * vec3(.62, .8, .8)) - .85;
  if (ledge < best.x) best = vec2(ledge, 12.);
  if (ledge < .5) {
    vec3 l = p - vec3(0., 1.66, 8.);
    for (int i = 0; i < 3; i++) {
      l.xz = mat2(.4, .92, -.92, .4) * l.xz;
      float log_ = length(vec3(l.x - clamp(l.x, -.26, .26), l.y + .04 + l.x * .22, l.z)) - .042;
      if (log_ < best.x) best = vec2(log_, 15.);
    }
  }
  vec3 c = p - vec3(walk, 1.2, 4.75);
  float near = box(c, vec3(.75, 1.25, 1.35));
  if (near > .2) { if (near < best.x) best = vec2(near, 0.); }
  else {
    vec2 t = things(p, yes);
    if (t.x < best.x) best = t;
  ${people}
  }
  best = sitter(p - vec3(0., 0., 1.72), best);
  best = sitter(vec3(abs(p.x) - 1.25, p.y, p.z - 1.95), best);
  return best;
}

/** How much of the fire can be seen from p: 1 all of it, 0 none, between in the soft edge of a shadow. */
float lit(vec3 p, vec3 fire) {
  vec3 to = fire - p;
  float len = length(to);
  to /= len;
  float seen = 1.;
  if (p.z < ${n(LOW.z)}) {
    // Over the low wall, which cuts the light off in a straight line.
    float t = (${n(LOW.z)} - p.z) / to.z;
    vec3 q = p + to * t;
    float r = ${n(GLEAM * 1.6)} * t / len + .002;
    float over = smoothstep(-r, r, q.y - lowTop(q.x));
    seen = max(over, smoothstep(-r, r, abs(q.x) - ${n(LOW.long)}));
    if (seen < .01) return 0.;
  }
  float t0 = max((3.45 - p.z) / to.z, .03), t1 = min((6.05 - p.z) / to.z, len - .3);
  if (t0 > t1) return seen;
  vec3 a = p + to * t0, b = p + to * t1;
  if (min(a.y, b.y) > 2.36 || min(abs(a.x - walk), abs(b.x - walk)) > 1.1 && a.x * b.x > 0.) return seen;
  bool all_ = p.z > ${n(LOW.z)} && min(a.y, b.y) < 1.6;
  float t = t0, w = 1.;
  for (int i = 0; i < 60; i++) {
    vec3 q = p + to * t;
    float d = things(q, false).x;
    if (all_) {
      vec2 best = vec2(d, 0.);
      ${people.replace(/person\(p/g, 'person(q')}
      d = best.x;
    }
    float r = ${n(GLEAM)} * t / len;
    w = min(w, d / r);
    if (w < -.95) break;
    t += clamp(d * .9, r * .4 + .004, .5);
    if (t > t1) break;
  }
  w = clamp(w, -1., 1.);
  return seen * (.5 + .5 * sin(1.5708 * w));
}

vec3 stone(vec3 p, inout vec3 nrm, float scale, float deep) {
  vec3 w = pow(abs(nrm), vec3(4.)); w /= w.x + w.y + w.z;
  vec3 a = texture(rock, p.zy * scale).xyz * w.x + texture(rock, p.xz * scale + .37).xyz * w.y + texture(rock, p.xy * scale + .71).xyz * w.z;
  vec2 sx = texture(rock, p.zy * scale * 3.7).yz, sy = texture(rock, p.xz * scale * 3.7).yz, sz = texture(rock, p.xy * scale * 3.7).yz;
  vec2 bx = texture(rock, p.zy * scale).yz + sx * .6, by = texture(rock, p.xz * scale + .37).yz + sy * .6, bz = texture(rock, p.xy * scale + .71).yz + sz * .6;
  vec3 g = vec3(0., bx.y, bx.x) * w.x + vec3(by.x, 0., by.y) * w.y + vec3(bz.x, bz.y, 0.) * w.z;
  nrm = normalize(nrm - g * deep);
  return a;
}

/** The color of what is there, from what it is made of. */
vec3 paint(float m, vec3 p, vec3 q, inout vec3 nrm, inout float shine) {
  const vec3 clay = vec3(.66, .26, .115), glaze = vec3(.022, .016, .016);
  if (m < 1.5) { // the clay horse, its mane, bridle and a painted band in black
    shine = .35;
    float mane = smoothstep(.004, -.004, dot(q.xy - vec2(-.155, .41), vec2(-.92, -.39)) + .012) * step(.33, q.y) * step(q.x, -.1);
    float band = smoothstep(.0035, .002, abs(abs(q.x - .01) - .034)) + smoothstep(.0035, .002, abs(abs(q.x - .01) - .024)) * step(.21, q.y);
    float zig = smoothstep(.004, .002, abs(q.x - .01 - (abs(fract(q.y * 26.) - .5) - .25) * .055)) * step(abs(q.x - .01), .024);
    float reins = smoothstep(.003, .0015, abs(dot(q.xy - vec2(-.283, .45), vec2(.82, .57))));
    float eye_ = smoothstep(.0075, .006, length(q.xy - vec2(-.237, .489)));
    float hoof = step(q.y, .024) + step(.19, q.x) * step(q.y, .3) * step(abs(q.z), .03) * step(.2, q.x);
    return mix(clay, glaze, clamp(max(max(mane, (band + zig) * step(.2, q.y)), max(max(reins * step(q.x, -.24), eye_), hoof)), 0., 1.));
  }
  if (m < 2.5) { float g = texture(rock, vec2(q.x * 9., q.y * 1.4)).x; shine = .12; return mix(vec3(.2, .1, .045), vec3(.42, .24, .11), g); }
  if (m < 3.5) { shine = .8; float k = clamp((q.x + .215) / -.1, 0., 1.); return mix(vec3(1., .86, .62), vec3(.1, .07, .05), smoothstep(.5, 1.05, k + .16 * texture(rock, q.xy * 4.).x)) * (abs(k - .06) < .05 ? vec3(1.1, .72, .25) : vec3(1.)); }
  if (m < 4.5) { float g = texture(rock, vec2(q.x * 7., q.y * 1.7) + .3).x; return mix(vec3(.3, .17, .08), vec3(.6, .4, .2), g); }
  if (m < 5.5) { float g = texture(rock, vec2(q.x * 8., q.y * 2.)).x; return mix(vec3(.16, .1, .06), vec3(.36, .27, .17), g); }
  if (m < 6.5) { // the jar: clay, with a band of meander, and its neck, foot and handles in black glaze
    shine = .7;
    float x = q.x, a = atan(q.z, q.y - .285) / 6.2832;
    vec2 u = vec2(a * 14., (x + .012) / .034);
    vec2 f = vec2(fract(u.x), u.y * .5 + .5);
    float key = max(step(abs(f.y - .5), .5) * step(f.x, .16), max(step(abs(f.y - .9), .1) * step(f.x, .8), max(step(abs(f.x - .72), .08) * step(.4, f.y) * step(f.y, .9), step(abs(f.y - .42), .08) * step(.36, f.x) * step(f.x, .8))));
    float band = step(abs(u.y), 1.5);
    float line = step(abs(abs(u.y) - 1.35), .12);
    float rays = step(.145, x) * step(abs(fract(a * 18.) - .5) * 2., (.2 - x) / .055);
    float lip = step(x, -.172) * step(.026, length(vec2(q.y - .31, q.z))); // round its dark mouth
    float dark = max(step(x, -.115), step(.187, x));
    dark = max(dark, max(step(abs(x - .058), .006), step(abs(x + .082), .006)));
    dark = max(dark, max(band * max(key * step(abs(u.y), 1.), line), rays));
    dark = max(dark, step(.0815, abs(q.z)));
    return mix(clay * 1.12, glaze, clamp(dark * (1. - lip), 0., 1.));
  }
  if (m < 7.5) return vec3(.3, .18, .09);
  if (m < 8.5) { // the tunic, and the cloak over it with its woven border
    vec3 cloak = who_ < .5 ? vec3(.15, .042, .032) : who_ < 1.5 ? vec3(.2, .13, .07) : who_ < 2.5 ? vec3(.075, .085, .08) : who_ < 3.5 ? vec3(.23, .1, .045) : vec3(.12, .06, .06);
    float over = q.y + q.x * 1.5 - 1.18 + .02 * sin(q.x * 21.);
    float wool = .85 + .3 * texture(rock, vec2(atan(q.z, q.x) * 1.3, q.y * 1.5)).x;
    return mix(cloak, vec3(.32, .24, .16), smoothstep(-.004, .004, over)) * mix(1., 2.4, step(abs(over + .028), .007)) * wool;
  }
  if (m < 9.5) return vec3(.42, .19, .1);
  if (m < 10.5) return vec3(.17, .1, .08);
  if (m < 11.5) return vec3(.05, .03, .025);
  if (m > 16.5) return mix(vec3(.03, .018, .014), vec3(.08, .045, .028), texture(rock, vec2(atan(q.z, q.x) * 3., q.y * 6.)).x);
  if (m > 15.5) { shine = 1.; return vec3(.22, .2, .2); }
  if (m > 14.5) { return vec3(.05, .03, .025); }
  if (m > 13.5) return vec3(.35, .16, .08);
  if (m > 12.5) { // the low wall, of dressed blocks
    vec2 s = vec2(p.x / .46, p.y / .235);
    s.x += .5 * mod(floor(s.y), 2.);
    vec2 e = min(fract(s), 1. - fract(s)) * vec2(.46, .235);
    float joint = smoothstep(0., .012, min(e.x, e.y));
    vec3 k = stone(p, nrm, .6, .25);
    nrm = normalize(nrm + .12 * (vec3(hash(floor(s)), hash(floor(s) + 3.), 0.) - .5));
    return mix(vec3(.4, .24, .16), vec3(.66, .45, .32), k.x) * (.35 + .65 * joint) * (.8 + .3 * hash(floor(s) + 9.));
  }
  float ground = smoothstep(.6, .9, nrm.y);
  vec3 k = stone(p, nrm, .34, mix(.5, .25, ground));
  // Long beds in the rock, dipping a little, then its grain.
  float bed = texture(rock, vec2(p.x * .05 + p.z * .07, p.y * .23 + p.x * .035 - p.z * .05)).x;
  float v = clamp(bed * .5 + k.x * .5, 0., 1.);
  vec3 c = mix(vec3(.3, .17, .12), vec3(.56, .37, .26), smoothstep(.3, .75, v));
  return c * (.62 + .45 * smoothstep(.15, .5, k.x));
}

float noise(vec2 p) { return texture(rock, p).x; }

/** The fire as a sheet of flame that always faces the eye. */
vec3 blaze(vec2 q, float t) {
  q.y += .02;
  float up = clamp(q.y / .82, 0., 1.);
  float sway = (noise(vec2(q.y * .35 - t * .33, .2 + t * .05)) - .5) * .42 * up;
  float lick = noise(vec2(q.x * .8, q.y * .42 - t * .52)) - .45;
  float x = abs(q.x + sway) / (.255 * pow(max(1. - up, 0.), .62) * (.35 + 1.1 * smoothstep(-.05, .16, q.y)) + .001);
  float body = 1. - x + lick * (1.1 + 1.9 * up) - up * .35;
  body *= smoothstep(-.05, .04, q.y);
  float heat = clamp(body * 1.5, 0., 1.6);
  return vec3(5.5, 1.75, .3) * smoothstep(0., .45, heat) + vec3(6., 4.4, 1.9) * smoothstep(.35, 1.2, heat);
}

void main() {
  vec2 px = vec2((at.x - .5) * ${n(W)}, (at.y - .5) * ${n(H)});
  vec3 rd = normalize(look * vec3(px / lens, 1.));
  float t = .12;
  vec2 hit = vec2(9., 0.);
  for (int i = 0; i < 90; i++) {
    hit = map(eye + rd * t);
    if (hit.x < .0011 * t && hit.y > .5) break;
    t += max(hit.x, .0008 * t);
    if (t > 14.) break;
  }
  vec3 p = eye + rd * t;
  float m = hit.y;
  hit = map(p);
  vec3 q = at_;
  if (hit.y > .5) m = hit.y;
  vec2 h = vec2(.0012 * (1. + t * .35), 0.);
  vec3 nrm = normalize(vec3(map(p + h.xyy).x, map(p + h.yxy).x, map(p + h.yyx).x) - hit.x);
  vec3 geo = nrm;
  float shine = 0.;
  vec3 base = paint(m, p, q, nrm, shine);
  vec3 fire = vec3(flame.xy, ${n(FIRE[2])});
  vec3 to = fire - p;
  float d2 = dot(to, to);
  vec3 l = to / sqrt(d2);
  float face = max(dot(nrm, l), 0.);
  float seen = face > 0. ? lit(p + geo * .006, fire) : 0.;
  const vec3 warm = vec3(1., .5, .2);
  vec3 c = base * warm * face * seen * 30. / (d2 + 1.2);
  vec3 half_ = normalize(l - rd);
  c += warm * shine * seen * 9. / (d2 + 1.) * pow(max(dot(nrm, half_), 0.), 46.);
  // Light the cave sends back: from the lit wall ahead and from round the fire, less in the corners.
  float hollow = clamp(.35 + map(p + geo * .22).x * 3., 0., 1.);
  vec3 back = vec3(.9, .36, .16) * (.022 + .1 * max(-nrm.z, 0.) * exp(-p.z * .22)) + vec3(.95, .42, .17) * (.035 + .13 * max(dot(nrm, l), 0.)) * smoothstep(3.6, 8., p.z);
  c += base * (back + vec3(.03, .02, .035)) * hollow * flame.z;
  c *= mix(1., flame.z, .8);
  if (abs(m - 15.) < .5) c += vec3(1.6, .3, .04) * smoothstep(.35, .75, noise(p.xz * 2.3 + p.y)) * smoothstep(.3, 0., length(p.xz - fire.xz));
  // Smoke and dust in the air, lit by the fire.
  vec3 o = fire - eye;
  float along = dot(o, rd);
  float miss = sqrt(max(dot(o, o) - along * along, .012));
  float haze = (atan((t - along) / miss) + atan(along / miss)) / miss;
  c += vec3(1., .42, .13) * haze * .03 * flame.z;
  // The flames themselves, where nothing stands in front of them.
  vec3 flat_ = normalize(vec3(o.x, 0., o.z));
  float w = dot(vec3(0., 0., ${n(FIRE[2])}) - eye, flat_) / dot(rd, flat_);
  if (w > 0. && w < t + .12) {
    vec3 b = eye + rd * w;
    vec2 u = vec2(dot(b - vec3(0., 0., ${n(FIRE[2])}), vec3(-flat_.z, 0., flat_.x)), b.y - 1.63);
    if (abs(u.x) < .7 && u.y > -.1 && u.y < 1.1) c += blaze(u, clock) * flame.z;
  }
  // The pupils, then the light too strong for them, then the film.
  c *= exp2(mix(-1.3, 1.75, open));
  c += vec3(1.5, .86, .42) * dazzle * (.35 + 1.3 / (1. + 3. * miss * miss)) ;
  c = c * (2.2 * c + .06) / (c * (2.1 * c + .85) + .16);
  float edge = length((at - vec2(.5, .52)) * vec2(1., .95));
  c *= 1. - .5 * smoothstep(.42, .8, edge);
  color = vec4(pow(max(c, 0.), vec3(1. / 2.1)), 1.);
}
`;
