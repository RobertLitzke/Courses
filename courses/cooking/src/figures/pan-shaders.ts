// The light and the materials of mushroom-pan.ts, in GLSL: iron with a film
// of oil, juice that pools and boils, and slices whose color comes from how
// wet, how gray and how brown each face is. `heat` from 0 to 1 turns the same
// scene into a picture of its temperatures.

import { VIEW } from './pan-mesh';

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
const vec4 PLACE = vec4(${VIEW.x.toFixed(1)}, ${VIEW.y.toFixed(1)}, ${VIEW.w.toFixed(1)}, ${VIEW.h.toFixed(1)});
const vec2 TILT = vec2(${Math.sin(VIEW.pitch).toFixed(5)}, ${Math.cos(VIEW.pitch).toFixed(5)});
const vec3 SUN = vec3(-.5178, .4562, .7239);
vec4 seen(vec3 p) {
  float w = ${VIEW.far.toFixed(1)} + p.y * TILT.y - p.z * TILT.x;
  vec2 s = vec2(PLACE.x * w + p.x * ${(VIEW.scale * VIEW.far).toFixed(2)}, PLACE.y * w - (p.y * TILT.x + p.z * TILT.y) * ${(VIEW.scale * VIEW.far).toFixed(2)});
  return vec4(s.x / PLACE.z * 2. - w, w - s.y / PLACE.w * 2., (w - 64.) / 40. * w, w);
}
vec3 lit(vec3 p) {
  vec3 a = normalize(cross(vec3(0., 0., 1.), SUN)), b = cross(SUN, a);
  return vec3(dot(p, a) / 17., dot(p, b) / 17., -dot(p, SUN) / 26.);
}
`;

const NOISE = `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1.)), f.x), f.y); }
float fbm(vec2 p) { return .55 * noise(p) + .29 * noise(p * 2.13 + 7.1) + .16 * noise(p * 4.37 + 3.3); }
`;

const LIGHT = `
uniform sampler2DShadow shadow; uniform float heat; uniform float glow;
in vec3 world;
float sun(vec3 n) {
  vec3 q = lit(world + n * .12) * .5 + .5;
  float s = 0.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) s += texture(shadow, vec3(q.xy + vec2(i, j) * .0017, q.z - .0035));
  return s / 9.;
}
vec3 ramp(float c) {
  float k = clamp((c - 20.) / 230., 0., 1.);
  vec3 a = vec3(.231, .435, .714), b = vec3(.525, .663, .722), d = vec3(.925, .875, .682), e = vec3(.91, .639, .227), f = vec3(.784, .251, .122);
  return k < .2 ? mix(a, b, k / .2) : k < .36 ? mix(b, d, (k - .2) / .16) : k < .6 ? mix(d, e, (k - .36) / .24) : mix(e, f, (k - .6) / .4);
}
vec3 EYE() { return normalize(vec3(0., -TILT.y * 64., TILT.x * 64.) - world); }
// A tall kitchen window, up and to the left, as polished things show it.
float window(vec3 r) {
  vec2 q = vec2(r.x / max(.05, r.z) + .62, r.y / max(.05, r.z) - .95);
  float f = smoothstep(.62, .3, abs(q.x)) * smoothstep(.62, .3, abs(q.y));
  return f * (1. - .75 * smoothstep(.07, .03, abs(q.x))) * step(0., r.z);
}
`;

/** Shadows: the same slices and pan, seen from the light. */
export const castSlice = `${HEAD}
layout(location=0) in vec3 at; layout(location=1) in vec4 nf;
layout(location=2) in vec4 r0; layout(location=3) in vec4 r1; layout(location=4) in vec4 r2; layout(location=5) in vec4 k;
void main() { vec3 p = at * k.y; p.y *= at.y < -.4 ? .82 + .36 * k.x : 1.; p.x += (fract(k.x * 7.) - .5) * .28 * p.y;
  gl_Position = vec4(lit(vec3(dot(r0.xyz, p) + r0.w, dot(r1.xyz, p) + r1.w, dot(r2.xyz, p) + r2.w)), 1.); }`;
export const castPan = `${HEAD}
layout(location=0) in vec3 at; layout(location=1) in vec4 nf;
void main() { gl_Position = vec4(lit(at), 1.); }`;
export const nothing = `#version 300 es
precision mediump float; void main() {}`;

export const panVertex = `${HEAD}
layout(location=0) in vec3 at; layout(location=1) in vec4 nf;
out vec3 world; out vec3 n; out vec2 on; out float far;
void main() { world = at; n = nf.xyz; far = nf.w; on = normalize(at.xy + 1e-5) * nf.w; gl_Position = seen(at); }`;
export const panFragment = `${HEAD}${NOISE}${LIGHT}
uniform sampler2D field; uniform float time;
in vec3 n; in vec2 on; in float far; out vec4 color;
void main() {
  vec4 f = texture(field, on / 28. + .5);
  float inner = step(far, 13.99), floor_ = smoothstep(11.6, 11.2, far);
  // Iron, turned smooth inside, with years of oil baked on and a fresh spoonful run over it.
  float grit = noise(world.xy * 26. + world.z * 9.), swirl = noise(vec2(length(world.xy) * 9., atan(world.y, world.x) * 1.5));
  float oil = smoothstep(.28, .62, fbm(world.xy * .3 + 4.)) * floor_;
  vec3 m = normalize(n + vec3(noise(world.xy * 22.) - .5, noise(world.yx * 22. + 9.) - .5, 0.) * mix(.1, .012, oil)
    + vec3(noise(world.xy * .9 + time * .05) - .5, noise(world.yx * .9 + 5.) - .5, 0.) * .05 * oil);
  vec3 eye = EYE(), r = reflect(-eye, m);
  float s = sun(n), d = max(0., dot(m, SUN)) * s;
  float shut = 1. - .62 * f.b * inner;
  vec3 iron = mix(vec3(.125, .115, .108), vec3(.185, .165, .145), swirl * .5 + grit * .25);
  iron = mix(iron, vec3(.2, .15, .095), oil * .6);
  vec3 c = iron * (.34 + .16 * m.z) * shut + iron * d * vec3(1.55, 1.42, 1.2);
  float rim = smoothstep(4.2, 4.42, world.z);
  c += vec3(1., .93, .8) * window(r) * mix(.08, .3, oil) * (.35 + .65 * s) * shut * inner;
  c += vec3(1., .9, .75) * pow(max(0., dot(r, SUN)), 26.) * .5 * s;
  c += vec3(.5, .45, .36) * rim * (.35 + .65 * s);
  // The flame under the pan warms what faces down and out.
  c += vec3(1., .42, .1) * glow * .5 * (1. - inner) * smoothstep(3.4, -.8, world.z) * (1. - .6 * m.z);
  vec3 h = ramp(f.r) * (.84 + .16 * max(0., n.z)) * (.9 + .1 * s) * mix(.8, 1., inner);
  color = vec4(mix(c, h, heat), 1.);
}`;

export const waterVertex = `${HEAD}
layout(location=0) in vec2 at; uniform sampler2D field; out vec3 world;
void main() { vec4 f = texture(field, at / 28. + .5); world = vec3(at, .02 + min(.55, f.g * .2)); gl_Position = seen(world); }`;
export const waterFragment = `${HEAD}${NOISE}${LIGHT}
uniform sampler2D field; uniform float time; out vec4 color;
void main() {
  vec2 u = world.xy / 28. + .5; float e = 1.3 / 56.;
  vec4 f = texture(field, u);
  float w = f.g, busy = clamp(f.a / 26., 0., 1.);
  vec2 slope = vec2(texture(field, u + vec2(e, 0.)).g - texture(field, u - vec2(e, 0.)).g, texture(field, u + vec2(0., e)).g - texture(field, u - vec2(0., e)).g);
  float ragged = w + (noise(world.xy * 2.1) - .5) * .16;
  float film = smoothstep(.14, .3, ragged);
  // Bubbles: each has a place and a life; more of them where more steam leaves.
  float b = 0., ring = 0.;
  for (int k = 0; k < 2; k++) {
    float size = k == 0 ? 1.25 : 2.5;
    vec2 g = world.xy * size + float(k) * 17.3, i = floor(g);
    float t = time * (1.3 + hash(i + 3.) * 1.4) + hash(i) * 7.;
    vec2 at = i + .5 + (vec2(hash(i + floor(t) * 1.7), hash(i + floor(t) * 2.3 + 9.)) - .5) * .5;
    float life = fract(t), rad = (.16 + .3 * hash(i + floor(t))) * sqrt(life), d = length(g - at);
    float live = step(hash(i + floor(t) * 3.1 + 21.), busy * (film > .3 ? 1.1 : .62)) * smoothstep(1., .85, life);
    b = max(b, live * smoothstep(rad, rad - .07, d));
    ring = max(ring, live * (smoothstep(.09, .02, abs(d - rad)) * .8 + smoothstep(.09, .02, length(g - at - vec2(-.35, .35) * rad))));
  }
  vec3 m = normalize(vec3(-slope * 1.1 - (vec2(noise(world.xy * 2.2 + time * .9), noise(world.yx * 2.2 - time * .8)) - .5) * (.1 + .5 * busy), 1.));
  vec3 eye = EYE(), r = reflect(-eye, m);
  float s = sun(vec3(0., 0., 1.));
  float deep = smoothstep(.2, 1.7, w);
  vec3 juice = mix(vec3(.46, .46, .42), vec3(.6, .605, .56), deep) * (.5 + .55 * s) * (1. - .35 * f.b);
  juice += vec3(.93, .97, 1.) * (window(r) * .55 + pow(max(0., dot(r, SUN)), 40.) * .7) * (.3 + .7 * s);
  juice = mix(juice, vec3(.86, .87, .82) * (.55 + .5 * s), clamp(ring, 0., 1.) * .6);
  float a = max(film * mix(.5, .88, deep), b * .3 + ring * .5);
  vec3 h = ramp(min(f.r, 100.)) * (1. + .12 * ring);
  a = mix(a, max(film * .8, ring * .4), heat);
  color = vec4(mix(juice, h, heat) * a, a);
}`;

export const sliceVertex = `${HEAD}
layout(location=0) in vec3 at; layout(location=1) in vec4 nf;
layout(location=2) in vec4 r0; layout(location=3) in vec4 r1; layout(location=4) in vec4 r2;
layout(location=5) in vec4 k; layout(location=6) in vec4 brown; layout(location=7) in vec4 lean; layout(location=8) in vec4 warm;
out vec3 world; out vec3 n; out vec3 own; out float edge; flat out vec4 kk; flat out vec4 bb; flat out vec4 ll; flat out vec4 ww;
void main() {
  vec3 p = at * k.y; p.y *= at.y < -.4 ? .82 + .36 * k.x : 1.; p.x += (fract(k.x * 7.) - .5) * .28 * p.y;
  world = vec3(dot(r0.xyz, p) + r0.w, dot(r1.xyz, p) + r1.w, dot(r2.xyz, p) + r2.w);
  n = vec3(dot(r0.xyz, nf.xyz), dot(r1.xyz, nf.xyz), dot(r2.xyz, nf.xyz));
  own = at; edge = nf.w; kk = k; bb = brown; ll = lean; ww = warm; gl_Position = seen(world);
}`;
export const sliceFragment = `${HEAD}${NOISE}${LIGHT}
in vec3 n; in vec3 own; in float edge; flat in vec4 kk; flat in vec4 bb; flat in vec4 ll; flat in vec4 ww; out vec4 color;
// kk: seed, size, juice left (0 to 1), touched-up mark. bb: brown of each face, dryness of each. ll: lean of each. ww: middle, faces, soaking.
vec3 toast(vec3 raw, float b) {
  b = min(b, 1. + (b - 1.) * .52);
  vec3 c = mix(raw, vec3(.93, .76, .47), smoothstep(.2, .8, b));
  c = mix(c, vec3(.8, .5, .2), smoothstep(.7, 1.6, b));
  c = mix(c, vec3(.6, .31, .11), smoothstep(1.5, 3.8, b));
  c = mix(c, vec3(.32, .15, .07), smoothstep(3.8, 7., b));
  return mix(c, vec3(.075, .06, .055), smoothstep(7., 9.5, b));
}
void main() {
  float up = smoothstep(-.12, .12, own.z);
  vec2 p = own.xy; float seed = kk.x * 61.;
  float b = mix(bb.y, bb.x, up); vec2 lean = mix(ll.zw, ll.xy, up);
  b = max(0., b + dot(lean, p) * .42);
  // The anatomy: a cap of pale flesh under a tan skin, gills cut across on either side, a fibrous stem.
  float stem = smoothstep(.72, .5, abs(p.x) + .1 * p.y) * smoothstep(.55, -.1, p.y);
  float vault = -.12 + .62 * smoothstep(1.9, .45, abs(p.x)) ;
  float gills = smoothstep(vault + .1, vault - .06, p.y) * (1. - stem) * smoothstep(.97, .9, edge);
  float lines = .5 + .5 * sin(p.x * 30. + noise(p * 3. + seed) * 2.);
  float grain_ = fbm(p * 3.2 + seed), fine = noise(p * vec2(17., 13.) + seed);
  float skin = smoothstep(.9, .965, edge) * smoothstep(-.62, -.3, p.y);
  float weep = 1. - kk.z;
  vec3 flesh = mix(vec3(.95, .91, .83), vec3(.89, .83, .72), grain_ * .7 + fine * .15);
  flesh = mix(flesh, flesh * vec3(1., .965, .9), stem * (.4 + .5 * noise(vec2(p.x * 13., p.y * 1.6) + seed)));
  flesh = mix(flesh, mix(vec3(.66, .5, .4), vec3(.4, .27, .2), lines), gills * .82);
  flesh = mix(flesh, vec3(.66, .47, .3), skin);
  // Stewed: the air goes out of it, and it turns gray and glassy.
  float gray = smoothstep(.1, .8, weep) * (1. - smoothstep(.2, .9, b));
  flesh = mix(flesh, vec3(dot(flesh, vec3(.3, .5, .2))) * vec3(.69, .655, .62), gray * .85);
  // Browning starts on the ridges and the rim, and never evenly.
  float spots = .62 + .62 * smoothstep(.2, .8, fbm(p * 1.5 + seed * 1.7)) + .35 * (fine - .5) * grain_;
  float face = smoothstep(.1, .55, abs(own.z) / .425);
  float at = b * spots * mix(.45, 1., face) * (1. + .6 * smoothstep(.7, .97, edge)) * mix(1., .85, gills);
  vec3 c = toast(flesh, at);
  c = mix(c, c * mix(.62, .85, lines), gills * .5 * smoothstep(.5, 1.5, at));
  float wet = max(gray * .75, max(ww.w, .3 * smoothstep(.6, 2., at)));
  vec3 bump = vec3(noise(p * 6. + seed) - .5, noise(p * 6. + seed + 31.) - .5, 0.) * .3;
  vec3 m = normalize(n + bump * (.5 + .7 * smoothstep(.5, 2., at)));
  vec3 eye = EYE(), r = reflect(-eye, m);
  float s = sun(n), d = clamp(dot(m, SUN) * .85 + .15, 0., 1.) * s;
  vec3 l = vec3(.36, .37, .33) + vec3(.12, .1, .06) * m.z + vec3(1., .91, .74) * d * .82;
  // Light goes a little way into the flesh and comes out warm.
  l += vec3(.2, .11, .05) * (1. - s) * (1. - smoothstep(.5, 2., at)) + vec3(.14, .06, .02) * smoothstep(0., -.6, n.z);
  c *= l * mix(1., .72, smoothstep(.1, -.45, world.z - .5) * (1. - face));
  c += vec3(1., .96, .88) * (window(r) * .3 + pow(max(0., dot(r, SUN)), 30.) * .45) * wet * (.25 + .75 * s);
  float t = mix(ww.x, mix(ww.z, ww.y, up), smoothstep(.0, .36, abs(own.z)));
  vec3 h = ramp(t) * (.62 + .2 * m.z + .26 * d);
  h = mix(h, h * .8, gills * .5 + skin * .4);
  color = vec4(mix(c, h, heat), 1.);
}`;
