// The light in lesson 9's soil window: dark crumbly soil, shown by nothing but
// the glow of the threads in it. `bake` works out the soil once; `lamp` lights
// it each frame from pictures of the threads, sharp and blurred.

import { shade } from '../../../../models/diagram-art/src/gl';

const NOISE = `
vec2 hash(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
float value(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i).x, hash(i + vec2(1, 0)).x, f.x), mix(hash(i + vec2(0, 1)).x, hash(i + vec2(1, 1)).x, f.x), f.y); }
// Crumbs of soil: rounded lumps, each its own height and tone.
vec2 lumps(vec2 p) { vec2 i = floor(p); float best = 9.; float tone = 0.;
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 c = i + vec2(x, y); vec2 h = hash(c);
    float d = length((p - c - .15 - .7 * h) * vec2(1., 1.15)) / (.55 + .5 * fract(h.x * 7.3)); if (d < best) { best = d; tone = fract(h.y * 13.7); } }
  return vec2(sqrt(max(0., 1. - best * best)), tone); }`;

/** The soil's lie and tone at each point: which way it faces, and how pale it is. */
export const bake = () => shade(`${NOISE}
uniform float wide;
vec2 soil(vec2 p) {
  p += 5. * vec2(value(p / 17.), value(p / 17. + 9.));
  vec2 a = lumps(p / 15.), b = lumps(p / 6.3 + 31.), c = lumps(p / 2.6 + 77.);
  float h = 5.2 * a.x * step(.35, a.y) + 2.6 * b.x + .9 * c.x + 3. * value(p / 40.);
  float t = .34 + .22 * a.y * a.x + .26 * b.y * b.x + .2 * c.y + .24 * (value(p / 60. + 5.) - .5) - .16 * (1. - b.x) - .12 * (1. - a.x);
  return vec2(h, t);
}
void main() {
  vec2 p = vec2(at.x, 1. - at.y) * size / size.x * wide;
  vec2 s = soil(p); float e = .7;
  vec2 g = vec2(soil(p + vec2(e, 0)).x - s.x, soil(p + vec2(0, e)).x - s.x) / e;
  color = vec4(.5 - .5 * g / sqrt(1. + dot(g, g)), clamp(s.y, 0., 1.), 1.);
}`);

/** Soil, the things in it and the threads, lit by the threads. `near` and `far` are the threads blurred a little and a lot. */
export const lamp = () => shade(`
uniform sampler2D soil, things, net, near, far; uniform float top;
vec3 soft(sampler2D t, vec2 u, vec2 d) {
  return (texture(t, u).rgb * 4. + (texture(t, u + vec2(d.x, 0)).rgb + texture(t, u - vec2(d.x, 0)).rgb + texture(t, u + vec2(0, d.y)).rgb + texture(t, u - vec2(0, d.y)).rgb) * 2.
    + texture(t, u + d).rgb + texture(t, u - d).rgb + texture(t, u + vec2(d.x, -d.y)).rgb + texture(t, u + vec2(-d.x, d.y)).rgb) / 16.; }
float lum(vec3 c) { return dot(c, vec3(.4, .4, .2)); }
void main() {
  vec2 u = vec2(at.x, 1. - at.y); vec2 px = vec2(1., size.x / size.y);
  vec4 b = texture(soil, u); vec2 n = b.xy * 2. - 1.;
  vec3 dirt = mix(vec3(.13, .07, .085), vec3(.86, .60, .52), clamp(b.z * b.z * 1.7, 0., 1.));
  dirt = mix(dirt, dirt * vec3(.62, .55, .60), smoothstep(top + .16, top - .02, u.y));
  vec4 o = texture(things, u);
  vec3 ground = mix(dirt, o.rgb, o.a);
  n *= 1. - .85 * o.a;
  vec2 d = px / 42.;
  vec3 wide = soft(far, u, px / 26.), close = soft(near, u, px / 90.);
  vec2 slope = vec2(lum(soft(far, u + vec2(d.x, 0), px / 40.)) - lum(soft(far, u - vec2(d.x, 0), px / 40.)), lum(soft(far, u + vec2(0, d.y), px / 40.)) - lum(soft(far, u - vec2(0, d.y), px / 40.)))
    + .55 * vec2(lum(texture(near, u + vec2(d.x * .3, 0)).rgb) - lum(texture(near, u - vec2(d.x * .3, 0)).rgb), lum(texture(near, u + vec2(0, d.y * .3)).rgb) - lum(texture(near, u - vec2(0, d.y * .3)).rgb));
  float steep = length(slope);
  float face = dot(n, slope / (steep + .02));
  vec3 light = (wide * 5.4 + close * 1.7) * vec3(1.02, .92, .9);
  float day = .37 * (1. - .55 * smoothstep(0., .9, u.y)) * (1. + .9 * dot(n, vec2(-.45, -.75)));
  vec3 c = ground * (day * vec3(1.0, .86, .95) + light * max(0., .55 + 1.3 * face));
  vec4 t = texture(net, u);
  c = c * (1. - t.a) + t.rgb * t.a * 1.06;
  c += close * vec3(.54, .46, .52) + wide * vec3(.52, .36, .40);
  c *= 1. - .42 * pow(length((u - vec2(.5, .46)) * vec2(1., .95)) * 1.35, 3.);
  color = vec4(1. - exp(-c * 1.32), 1.);
}`);
