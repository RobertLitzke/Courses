// The soil of the dive, worked out for every pixel at any size from a spadeful
// to a few µm: crumbs, sand, silt and clay, each at its own true size, one
// inside another; the pore, its water and air; the root, its hairs and fungal
// threads. Light comes from the root, as sugar does. See dive.ts.

import { SIZE } from '../../core/rhizosphere';
import { shade, type Shade } from '../../../../../models/diagram-art/src/gl';
import { AIR, BURROW, HAIR_END, HAIRS, PORE, ROOT, rootLengths, SURFACE, THREAD, TRACK } from './dive-place';

const f = (v: number) => (Number.isInteger(v) ? `${v}.` : String(v));
const lengths = rootLengths();

const BODY = `
uniform float view, lamp, crowd;
uniform vec2 eye;
const int ROOTS = ${lengths.length};
const vec4 FROM[ROOTS] = vec4[](${lengths.map(([x1, y1, , x2, y2]) => `vec4(${[x1, y1, x2, y2].map(f).join(',')})`).join(',')});
const vec2 THICK[ROOTS] = vec2[](${lengths.map(([, , r1, , , r2]) => `vec2(${f(r1)},${f(r2)})`).join(',')});

uvec2 pcg(uvec2 v) { v = v * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; return v ^ (v >> 16u); }
vec2 rnd(ivec2 i, int s) { return vec2(pcg(uvec2(i + ivec2(s * 7919, s * 104729)))) / 4294967295.; }
float noise(vec2 q) {
  ivec2 i = ivec2(floor(q)); vec2 u = fract(q); u = u * u * (3. - 2. * u);
  return mix(mix(rnd(i, 0).x, rnd(i + ivec2(1, 0), 0).x, u.x), mix(rnd(i + ivec2(0, 1), 0).x, rnd(i + ivec2(1), 0).x, u.x), u.y);
}
float fbm(vec2 q) { return noise(q) * .55 + noise(q * 2.13 + 7.) * .28 + noise(q * 4.31 + 3.) * .17; }

// One tiling of stones: the nearest middle, how far to the edge, and which way that is.
struct Cell { vec2 mid, way, r; float edge; };
Cell cell(vec2 q, int s) {
  ivec2 b = ivec2(floor(q)); float d1 = 9., d2 = 9.; vec2 c1, c2; ivec2 id;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 i = b + ivec2(x, y); vec2 c = vec2(i) + .5 + (rnd(i, s) - .5) * .84; float d = dot(q - c, q - c);
    if (d < d1) { d2 = d1; c2 = c1; d1 = d; c1 = c; id = i; } else if (d < d2) { d2 = d; c2 = c; }
  }
  vec2 w = c2 - c1; float len = max(length(w), 1e-3);
  return Cell(c1, w / len, rnd(id, s + 50), (d2 - d1) / (2. * len));
}

float inPore(vec2 p) {
  vec2 u = (p - vec2(${f(PORE.x)}, ${f(PORE.y)})) / vec2(${f(PORE.w)}, ${f(PORE.h)}); float a = atan(u.y, u.x);
  return (1. + .13 * sin(3. * a + 1.) + .08 * sin(7. * a + 2.4) + .04 * sin(12. * a) - length(u)) * ${f(PORE.h)};
}
float track(vec2 p) { return abs(p.y) < ${f(TRACK.to)} ? abs(p.x - (${f(TRACK.x)} + ${f(TRACK.sway)} * sin(p.y * ${f(TRACK.k)} + .6))) : 1e5; }
float rootX(float y) { float s = 1600. * sin(y / 9000.); return ${f(ROOT.x)} + 26. * sin(y / 900.) + s - s * exp(-y * y / 4e6); }

// Grit at every size: always about as fine as the picture can show, one size melting into the next.
float grit(vec2 p, float fine) {
  float l = log2(view * fine), k = floor(l), t = l - k; ivec2 o = ivec2(int(k) * 37 + 900, 0);
  return mix(noise(p / exp2(k) + float(o.x)), noise(p / exp2(k + 1.) + float(o.x + 37)), t);
}
vec2 to; float lit; // the way to the root, and how much of its light comes this far
const vec3 LAMP = vec3(1., .74, .36);

// A stone lit from the root's side, with a little cold light from above.
vec2 q0;
vec3 stone(Cell c, float wide, vec2 q, vec3 tint, float round_) {
  // A stone that fills much of the picture shows the grain of its own face.
  float slope = 1. - smoothstep(0., round_, c.edge);
  vec3 n = normalize(vec3(c.way * slope * 1.7 + (vec2(noise(q * 5.), noise(q * 5. + 9.)) - .5) * .8 + (vec2(grit(q0, .012), grit(q0 + 900., .012)) - .5) * mix(.45, .95, smoothstep(6., 1.5, view / wide)), 1.));
  float warm = max(0., dot(n, normalize(vec3(to, .55))));
  float cold = max(0., dot(n, normalize(vec3(-.45, .75, .5))));
  float shine = pow(max(0., dot(n, normalize(vec3(to, 1.5)))), 40.);
  vec3 c0 = tint * (.55 + .4 * noise(q * 3. + 4.) + .45 * grit(q0, .02));
  return c0 * (LAMP * warm * lit * 1.95 + vec3(.34, .4, .44) * cold * .36 + .035) * (.35 + .65 * smoothstep(0., .1, c.edge)) + LAMP * shine * lit * .5;
}

// A round thing seen from the side: 0 at its middle line, 1 at its edge.
vec3 rod(float t, vec3 tint, float glow) {
  float z = sqrt(max(0., 1. - t * t));
  return tint * (.2 + .8 * z) * (mix(LAMP, vec3(1.), .35) * glow * (.35 + .75 * z) + vec3(.24, .31, .36) * (.35 + max(0., -t)));
}

void main() {
  vec2 p = eye + (at - .5) * vec2(view, view * size.y / size.x);
  float px = view / size.x; q0 = p;

  // ---- How near the root is, and which way ----
  float ax = rootX(p.y), u = abs(p.x - ax) - ${f(ROOT.half)}, side = sign(p.x - ax);
  float past = max(p.y - ${f(ROOT.to)}, ${f(ROOT.from)} - p.y);
  float dRoot = past > 0. ? length(vec2(max(u, 0.), past)) : u;
  float near = dRoot; to = vec2(-side, 0.);
  float big = 1e9, bigT = 0.;
  if (view > 2500.) for (int i = 0; i < ROOTS; i++) {
    vec2 a = FROM[i].xy, b = FROM[i].zw - a; float k = clamp(dot(p - a, b) / dot(b, b), 0., 1.);
    vec2 off = p - a - b * k; off += (fbm(p / 9000.) - .5) * 2400.; float r = mix(THICK[i].x, THICK[i].y, k), d = length(off) - r;
    if (d < big) { big = d; bigT = dot(off, vec2(b.y, -b.x)) / length(b) / r; if (d < near) { near = d; to = -normalize(off); } }
  }
  // The hairs: the two that cross the pore, and a row down each side of the root.
  float hair = 1e5, hairT = 0., hairIn = 0.; vec2 hairWay = vec2(0.);
  if (view < 30000. && u < 1300. && past < 0.) {
    if (side > 0.) {
      ${HAIRS.map((h) => `{ float y = ${f(h.y)} + ${f(h.slope)} * p.x + ${f(h.sway)} * sin(p.x * ${f(h.k)} + ${f(h.turn)}), l = ${f(h.slope)} + ${f(h.sway * h.k)} * cos(p.x * ${f(h.k)} + ${f(h.turn)}), o = (p.y - y) / sqrt(1. + l * l), d = length(vec2(max(0., u - ${f(HAIR_END)}), o)) - ${f(SIZE.hair.wide / 2)} - 5. * exp(-max(u, 0.) / 14.); if (d < hair) { hair = d; hairT = o; hairIn = u; hairWay = -sign(o) * normalize(vec2(-l, 1.)); } }`).join('\n      ')}
    }
    float row = 74., base = floor(p.y / row);
    for (float i = -3.; i <= 3.; i++) {
      float k = base + i; vec2 r = rnd(ivec2(int(k), int(side) + 2), 3), r2 = rnd(ivec2(int(k), int(side) + 2), 4);
      float y0 = (k + .5 + .7 * (r.x - .5)) * row; if (side > 0. && abs(y0 + 20.) < 230.) continue;
      float long_ = 220. + 640. * r.y;
      float y = y0 + (r2.x - .5) * .22 * u + 20. * sin(u / 90. + r2.y * 6.3) * min(1., u / 60.);
      float d = length(vec2(max(0., u - long_ + 6.), p.y - y)) - 6. - 5. * exp(-max(u, 0.) / 14.);
      if (d < hair) { hair = d; hairT = p.y - y; hairIn = u; hairWay = vec2(0., -sign(p.y - y)); }
    }
  }
  // A root lights the soil as far as reads at this size; a hair only the water next to it.
  float far_ = max(190., view * .085), hairFar = clamp(view * .12, 3., 44.) * smoothstep(9000., 1500., view) + .01;
  float byRoot = exp(-max(near, 0.) / far_) * mix(.68, .95, smoothstep(5000., 40000., view)) + .2 * exp(-max(near, 0.) / (far_ * 3.6)), byHair = exp(-max(hair, 0.) / hairFar) * smoothstep(9000., 2500., view);
  to = normalize(to * byRoot + hairWay * byHair * 1.6 + 1e-4);
  lit = lamp * (byRoot * smoothstep(120., 1300., view) + byHair * .85);
  near = max(min(near, hair), 0.);

  // ---- The ground: each size of stone in turn, and what is between them the next size down ----
  float pore = view < 9000. ? inPore(p) : -1e5;
  vec3 earth = mix(vec3(.17, .105, .06), vec3(.36, .235, .14), fbm(p / 7000.));
  vec3 col = earth * (LAMP * lit * 1.7 + vec3(.3, .35, .38) * .42);
  bool open_ = false; float film = 1.;
  // Clods and crumbs.
  Cell clod = cell(p / 21000. + fbm(p / 9000.) * .35, 1), crumb = cell(p / 4300. + (fbm(p / 2600.) - .5) * .5, 2);
  float kc = smoothstep(2., 7., 4300. / px);
  if (view > 700.) {
    float shut = pore > -500. ? 1. : 0.;
    vec3 lump = stone(crumb, 4300., p / 4300., earth * 1.9, .3) * (.45 + .55 * smoothstep(0., .13, clod.edge));
    col = mix(col, lump, kc);
    float gap = (90. + 330. * noise(p / 3000.)) - crumb.edge * 4300.;
    if (gap > 0. && shut < .5 && kc > .5) { open_ = true; film = smoothstep(30., 45., gap); }
  }
  // Sand, then coarse silt, then fine silt, then clay.
  float ks = smoothstep(2., 6., 420. / px);
  bool done = open_;
  vec3 ground = col;
  if (!done && ks > 0.) {
    vec2 q = p / 420. + (fbm(p / 260.) - .5) * .25; Cell c = cell(q, 5);
    vec2 mid = c.mid * 420.;
    if (c.r.x < .5 && c.edge > .05 + .09 * c.r.y && inPore(mid) < -175. && track(mid) > 190.) {
      vec3 tint = c.r.y < .5 ? vec3(.86, .62, .3) : c.r.y < .75 ? vec3(.74, .67, .55) : vec3(.66, .42, .28);
      c.edge -= .05 + .09 * c.r.y;
      ground = mix(ground, stone(c, 420., q, tint, .16), ks); done = true;
    } else if (c.r.x > .84 && c.edge > .1 && inPore(mid) < -230. && near > 30.) { open_ = done = true; }
  }
  float k60 = smoothstep(2., 6., 58. / px);
  if (!done && k60 > 0.) {
    vec2 q = p / 58. + (fbm(p / 30.) - .5) * .3; Cell c = cell(q, 6); vec2 mid = c.mid * 58.;
    if (inPore(mid) > 0. || track(mid) < 27.) { open_ = done = true; }
    else if (c.r.x < .56 && c.edge > .03 + .1 * c.r.y) {
      c.edge -= .03 + .1 * c.r.y;
      ground = mix(ground, stone(c, 58., q, c.r.y < .3 ? vec3(.84, .62, .34) : mix(vec3(.55, .56, .38), vec3(.66, .6, .46), c.r.y), .2), k60); done = true;
    }
  } else if (!done && pore > 0.) open_ = done = true;
  float k14 = smoothstep(2., 6., 13. / px);
  if (!done && k14 > 0.) {
    vec2 q = p / 13. + 2.7; Cell c = cell(q, 7);
    ground *= mix(1., .55, k14);
    if (c.r.x < .6 && c.edge > .05) { c.edge -= .05; ground = mix(ground, stone(c, 13., q, mix(vec3(.5, .5, .34), vec3(.62, .5, .34), c.r.y), .2), k14); done = true; }
  }
  float k2 = smoothstep(2., 6., 2. / px);
  if (!done && k2 > 0.) {
    mat2 m = mat2(.8, .6, -.6, .8); vec2 q = m * p / vec2(2.2, .8); Cell c = cell(q, 8);
    ground = mix(ground, stone(c, 2., q, c.r.x < .7 ? vec3(.72, .34, .2) : vec3(.2, .13, .09), .2) * .8, k2);
  }
  col = ground;

  // ---- The gaps: soil farther back, dim and out of focus, seen through water or air ----
  if (open_) {
    // Smooth shapes only, for they are out of focus.
    float far1 = fbm(p / 130. + 31.), far2 = noise(p / 34. + 11.), dim = smoothstep(.28, .72, far1) * .8 + far2 * .3;
    vec3 behind = mix(vec3(.13, .105, .08), vec3(.34, .26, .16), far2) * dim * (.3 + 1.15 * lit * LAMP);
    float hold = smoothstep(-6., 46., pore);
    behind *= pore > -200. ? .55 + .45 * hold : .8;
    float wet = 1.;
    if (pore > -40.) {
      vec2 a = (p - vec2(${f(AIR.x)}, ${f(AIR.y)})) / vec2(${f(AIR.w)}, ${f(AIR.h)}); float an = atan(a.y, a.x);
      float o = (length(a) - 1. - .06 * sin(2. * an + 1.) - .04 * sin(3. * an)) * ${f(AIR.h)};
      wet = smoothstep(-1.5 * px, 1.5 * px, o);
      col = vec3(0.);
      // The skin of the water: a dark line inside, a bright one along it.
      col += (vec3(.62, .8, .86) * .5 + LAMP * lit * .8) * exp(-pow((o - 1.) / max(1.3, px), 2.)) * (.35 + .65 * smoothstep(-.6, .9, a.y - a.x * .4));
      col += vec3(.45, .62, .7) * .1 * exp(-max(o, 0.) / 9.) * wet;
      behind *= mix(.8 + .9 * smoothstep(1.1, .2, length(a - vec2(-.15, .3))), 1., wet);
    } else { wet = 1. - film; behind *= .6; col = vec3(0.); }
    vec3 water = behind * vec3(.55, .8, .95) + vec3(.008, .062, .098) * (.55 + .75 * hold) * (.7 + .6 * far1);
    // From close by: other bacteria behind, too near the lens' far side to be sharp.
    if (view < 90.) {
      Cell g = cell(p / 4.6 + vec2(3.3, 8.1), 13); float an = g.r.x * 6.3; vec2 q = mat2(cos(an), -sin(an), sin(an), cos(an)) * (p / 4.6 + vec2(3.3, 8.1) - g.mid) * vec2(1., 2.1);
      water += vec3(.34, .15, .09) * (.25 + 1.4 * lit) * smoothstep(.34, .06, length(q)) * step(.35, g.r.y) * smoothstep(90., 40., view) * smoothstep(.6, 2.4, near);
    }
    // Sugar in the water, thick by the root.
    float reach = clamp(view * .06, 1.3, 17.);
    float sweet = lamp * (.66 * exp(-near / reach) + .1 * exp(-near / (reach * 3.)));
    water = water * (1. - sweet) * (1. - .55 * sweet) + vec3(1.2, .64, .2) * sweet * (.3 + .8 * sweet);
    col += mix(behind * vec3(.82, .95, 1.) + (pore > -40. ? vec3(.04, .056, .06) : vec3(.012, .015, .016)), water, wet);
  }
  // Bacteria too small to draw one by one, as a warm bloom where they crowd.
  col += vec3(.62, .23, .12) * crowd * exp(-near / 34.) * smoothstep(420., 1500., view) * smoothstep(60000., 9000., view) * (.3 + .9 * noise(p / 21.)) * .55;

  // Hairs too fine to draw one by one, as a fur of light along the root.
  if (past < 0.) col += LAMP * lamp * .34 * smoothstep(760., 0., u) * smoothstep(5., 16., px) * smoothstep(160., 40., px) * (.4 + 1.2 * noise(vec2(p.y / 60., u / 400.)));

  // ---- Fungal threads ----
  if (view < 9000.) for (int i = 0; i < 7; i++) {
    float k = float(i); vec2 r = rnd(ivec2(i, 5), 21), r2 = i == 0 ? vec2(.4, .5) : rnd(ivec2(i, 9), 22);
    float an = -1.1 + k * .52; mat2 m = mat2(cos(an), -sin(an), sin(an), cos(an));
    vec2 q = m * (p - (i == 0 ? vec2(${f(THREAD.x)}, ${f(THREAD.y)}) : (r - .5) * vec2(1500., 1100.) + vec2(200., 0.)));
    float w = 1.6 + 1.1 * r2.x, y = 24. * sin(q.x / (70. + 60. * r2.y) + k) + 9. * sin(q.x / 23. + k * 2.), l = 24. / (70. + 60. * r2.y) * cos(q.x / (70. + 60. * r2.y) + k) + 9. / 23. * cos(q.x / 23. + k * 2.);
    float o = (q.y - y) / sqrt(1. + l * l), d = abs(o) - w;
    if (abs(q.x) > 1500. || d > 3. * px + 3.) continue;
    float a = smoothstep(px * .7, -px * .7, d) * min(1., 2. * w / px);
    col *= 1. - .45 * exp(-max(d, 0.) / 1.6) * (1. - a) * step(px, 3.);
    col = mix(col, rod(o / w, vec3(.86, .93, .97), .3 + lit * .85) + vec3(.1) * pow(max(0., 1. - abs(o / w + .35) * 2.6), 2.), a * .94);
  }
  // ---- Hairs, then the root ----
  if (hair < 40. + px) {
    float a = smoothstep(px * .7, -px * .7, hair) * min(1., 12. / px);
    float t = clamp(hairT / 6., -1., 1.), z = sqrt(1. - t * t);
    float wall = smoothstep(.36, .2, abs(-hair - .3)) * step(px, .8), skin = smoothstep(.16, .0, abs(-hair - .72)) * step(px, .12);
    float sap = grit(vec2(p.x * .45, hairT), .09) * .75 + grit(p + 40., .035) * .3;
    vec3 c = vec3(1., .9, .72) * (.16 + mix(LAMP, vec3(1., .86, .6), z * z) * lamp * (.3 + 1.05 * z * z) * mix(1., .5 + .9 * sap, step(px, 1.6)));
    c *= 1. - .5 * skin;
    c += vec3(1., .9, .66) * (wall * .5 * (.3 + .7 * lamp)) + vec3(.16) * pow(max(0., 1. - abs(t - .42) * 3.4), 2.);
    if (px < .16) {
      c = mix(c, c * vec3(.74, .6, .4), smoothstep(.16, .05, px));
      // Inside the hair: droplets and grains carried along by the stream, and the fibers laid along its wall.
      float seen_ = smoothstep(.16, .06, px) * smoothstep(-.9, -1.5, hair);
      for (int j = 0; j < 2; j++) {
        float big_ = j == 0 ? 1.7 : .62; vec2 q = vec2(p.x * .78, hairT) / big_ + float(j) * 5.3; Cell g = cell(q, 14 + j);
        vec2 e = (q - g.mid) / (.17 + .2 * g.r.x); float m = length(e);
        if (g.r.y > .3) { float in_ = smoothstep(1.05, .9, m), bz = sqrt(max(0., 1. - m * m)); c = mix(c, c * (.62 + .3 * bz) + LAMP * lamp * (.2 * pow(max(0., 1. - length(e - vec2(-.3, .35)) * 1.5), 2.) + .16 * smoothstep(.65, 1., m)), in_ * seen_ * .8); }
      }
      c *= mix(1., .86 + .28 * noise(vec2(p.x * 1.1, hair * 16.)), smoothstep(-.8, -.5, hair));
    }
    // Its own light on the water round it.
    col += LAMP * lamp * .3 * exp(-max(hair, 0.) / max(5., px * 2.)) * (1. - a) * min(1., 12. / px);
    col = mix(col, c, a * .96);
  }
  if (dRoot < 3. * px) {
    float t = clamp((p.x - ax) / ${f(ROOT.half)}, -1., 1.), z = sqrt(1. - t * t), th = asin(t);
    vec2 q = vec2(th * 7., p.y / 118. + .5 * floor(th * 7.)); vec2 g = abs(fract(q) - .5);
    float seam = max(smoothstep(.36, .5, g.x), smoothstep(.45, .5, g.y)) * smoothstep(3., 9., 50. / px);
    vec3 c = vec3(1., .9, .72) * (.13 + mix(LAMP, vec3(1., .86, .6), z * z) * lamp * (.22 + .95 * z * z)) * (1. - .3 * seam) + LAMP * lamp * .3 * exp(-t * t * 9.);
    c *= .82 + .3 * noise(p / vec2(24., 70.)) * smoothstep(9000., 900., view) + .1;
    col = mix(col, c, smoothstep(px * .7, -px * .7, dRoot) * min(1., 360. / px));
  }
  if (big < 2. * px) {
    float z = sqrt(max(0., 1. - bigT * bigT));
    vec3 c = vec3(.93, .8, .58) * (.12 + LAMP * lamp * (.28 + .62 * z)) * (.8 + .4 * noise(p / 900.));
    col = mix(col, c, smoothstep(px, -px, big));
  }

  // ---- A spadeful: the earthworm's burrow and the top of the bed ----
  if (view > 9000.) {
    // Light round every root, wide enough to see from here.
    col += LAMP * lamp * .16 * exp(-near / (view * .012));
    float o = p.y - (${f(BURROW.y)} + ${f(BURROW.sway)} * sin(p.x * ${f(BURROW.k)} + 2.2)) + (fbm(p / 3000.) - .5) * 1500., d = abs(o) - ${f(BURROW.half)};
    float a = smoothstep(px, -px, d);
    col = mix(col, vec3(.035, .026, .02) + vec3(.2, .15, .1) * smoothstep(.3, -1., o / ${f(BURROW.half)}) * .5, a);
    col *= 1. - .5 * exp(-max(d, 0.) / 900.) * (1. - a);
    float top = p.y - ${f(SURFACE)} - 2600. * (fbm(vec2(p.x / 9000., 3.)) - .5) - 900. * noise(p / 1300.);
    vec3 sky = mix(vec3(.17, .2, .15), vec3(.05, .075, .08), clamp((p.y - ${f(SURFACE)}) / 24000., 0., 1.));
    col = mix(col, sky, smoothstep(-px, px, top));
    col *= 1. - .35 * exp(-abs(top) / 2200.) * step(top, 0.);
  }
  vec2 v = (at - .5) * 2.;
  col *= 1. - .3 * smoothstep(.55, 1.5, dot(v, v));
  col = 1. - exp(-col * 1.55);
  color = vec4(pow(col, vec3(.88)), 1.);
}`;

export const ground = (): Shade | null => shade(BODY);
