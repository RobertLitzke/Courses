// The thunderstorm's picture, worked out for every pixel: a ray goes from the
// eye through the air, and where it meets cloud, steps toward the sun find how
// much light gets there. The cloud is the shape storm-view.ts passes in (one
// or two towers and their anvils, kilometers), with heaped noise pushed out of
// its sides. The noise is painted once by PUFFS, a cube cut into slices.

/** The cube of noise: this many cells a side, its slices laid out this many across and down. */
export const CUBE = { n: 80, across: 10, down: 8 } as const;
export const PUFFS_SIZE = [CUBE.across * (CUBE.n + 2), CUBE.down * (CUBE.n + 2)] as const;

/** Round swellings with sharp creases between, in three sizes. Red is a slice of the cube, green the slice above, so one look-up gives both. */
export const PUFFS = `
const float N = ${CUBE.n}., ACROSS = ${CUBE.across}.;
vec3 hash(vec3 p) {
  uvec3 q = uvec3(ivec3(p)) * uvec3(1597334673u, 3812015801u, 2798796415u);
  q = (q.x ^ q.y ^ q.z) * uvec3(1597334673u, 3812015801u, 2798796415u);
  return vec3(q >> 8u) / 16777215.;
}
float near(vec3 p, float f) {
  p *= f / N;
  vec3 i = floor(p), k = fract(p);
  float d = 9.;
  for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) {
    vec3 o = vec3(x, y, z), v = o + .1 + .8 * hash(mod(i + o, f) + f * 7.) - k;
    d = min(d, dot(v, v));
  }
  return 1. - min(1., sqrt(d));
}
float heap(vec3 p) { return .6 * near(p, 5.) + .28 * near(p, 10.) + .15 * near(p, 20.); }
void main() {
  vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 tile = floor(px / (N + 2.));
  vec3 p = vec3(px - tile * (N + 2.) - 1., tile.x + tile.y * ACROSS);
  color = vec4(heap(p), heap(p + vec3(0., 0., 1.)), 0., 1.);
}`;

export const STORM = `
uniform sampler2D puffs;
// The eye: where it stands, which way it faces (level), units to a pixel, and the horizon's height on the picture.
uniform vec3 eye; uniform vec2 face; uniform float reach, level, jitter;
// Towers: foot x and y, lean at the top, top. Then radius, body (1 whole, 0 gone), how far it turns, the height of the anvil. Then the anvil: spread, carried, how much is left, swelling so far.
uniform vec4 a0, a1, b0, b1, c0, c1;
uniform vec4 rain0, rain1; // where it lands, x and y, where it starts from, x, how heavy
uniform vec4 pool;         // the cold air on the ground: middle, radius, how cold
uniform vec4 flash;        // lightning: a place, and how bright
uniform float open;        // 0 whole, 1 its near half taken off
uniform float high;        // nothing is above this

const float BASE = 1.5;
const vec3 SUN = normalize(vec3(-.88, -.10, .24));

float puff(vec3 p) {
  p = fract(p) * ${CUBE.n}.;
  float k = floor(p.z);
  vec2 uv = (vec2(mod(k, ${CUBE.across}.), floor(k / ${CUBE.across}.)) * ${CUBE.n + 2}. + 1. + p.xy) / vec2(${PUFFS_SIZE.join('., ')}.);
  vec2 v = textureLod(puffs, uv, 0.).rg;
  return mix(v.r, v.g, p.z - k);
}
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }

// How far outside the cloud a place is, kilometers, less than nothing inside. wisp comes back 1 in the anvil, 0 in the tower.
float wisp, thin;
float one(vec3 p, vec4 a, vec4 b, vec4 c, bool fine) {
  if (b.x <= 0.) return 99.;
  float up = clamp((p.z - BASE) / max(.5, a.w - BASE), 0., 1.);
  vec2 q = p.xy - vec2(a.x + a.z * pow(up, 1.35), a.y);
  // The tower: broad all the way, a little narrower toward its domed top. It has no waist, which would make a stalk of it.
  float r = b.x * (1.34 - .2 * up) * mix(.88 + .12 * up, 1., b.y);
  float far = length(q);
  float tower = smax(far - r, p.z - a.w + far * far * .1, 1.6);
  // Lesser towers going up beside it, on the side the warm air comes from, each shorter than the last.
  float s1 = smax(length(q - vec2(-3.2, -1.6)) - 2.6 - .15 * up, p.z - mix(BASE, a.w * .78, b.y * b.y), 1.6);
  float s2 = smax(length(q - vec2(-6., -2.4)) - 1.9, p.z - mix(BASE, min(a.w, 6.2), min(1., b.y * 1.1)), 1.4);
  float s3 = smax(length(q - vec2(-9., -2.9)) - 1., p.z - mix(BASE, min(a.w, 3.2), min(1., b.y * 1.1)), 1.);
  float s4 = smax(length(q - vec2(3.1, 1.9)) - 2.3, p.z - mix(BASE, a.w * .62, b.y), 1.4);
  tower = smin(smin(tower, min(s1, s4), 1.), min(s2, s3), .6);
  // Dying, holes open in it and its foot rains away.
  if (b.y < 1.) tower = smax(tower + (1. - b.y) * .5, BASE + 9. * (1. - b.y) * (1. - b.y) - p.z, .1 + 2. * (1. - b.y));
  float d = tower;
  thin = b.y;
  wisp = 0.;
  if (c.x > .3) {
    // The anvil: a sheet with a flat top against its level, its underside sloping up from the tower to a thin rim, blown downwind.
    vec2 m = vec2(c.x + c.y * .5, c.x * mix(1., .8, clamp(c.y / 30., 0., 1.)));
    vec2 e = (p.xy - vec2(a.x + a.z + c.y * .5, a.y)) / m;
    float l = length(e);
    // How ragged the rim is, looked up only near it.
    float edge = l < .6 ? 1. : l > 1.5 ? 1.35 : 1. + .7 * (puff(vec3(normalize(e + 1e-4) * .23 + a.x * .05, .31)) - .5);
    float thick = mix(1.3, .14, smoothstep(0., .95, l)) * (.35 + .65 * c.z);
    float sheet = smax((l - edge) * min(m.x, m.y), abs(p.z - b.w - .25 + thick) - thick, .3) + (1. - c.z) * .5;
    float k = smin(d, sheet, 2.2);
    wisp = smoothstep(0., 1., (d - sheet) * .42 + .42);
    d = k;
  }
  if (d > 2.) return d - 1.5;
  // Heaped sides. They swell upward as the air rises, and go round if the updraft turns.
  vec3 n = vec3(q, p.z - c.w);
  float w = b.z;
  if (w != 0.) { float t = w + min(w, 1.) * .24 * p.z; n.xy = mat2(cos(t), -sin(t), sin(t), cos(t)) * n.xy; }
  n += a.x * .37;
  float soft = smoothstep(BASE - .1, BASE + 1.4, p.z);
  float bulge = puff(n * vec3(.095, .095, .085));
  float small = fine ? puff(n * .31 + .4) : .47;
  float heaped = 3.5 * (bulge - .47) + .66 * (small - .47);
  float silk = wisp > 0. ? .75 * (puff(vec3((p.x - a.x) * .024, p.y * .06, p.z * .06) + .2) - .45) + (fine ? .16 * (small - .47) : 0.) : 0.;
  return d - mix(heaped * mix(.25, 1., soft) * (1. + .5 * (1. - b.y)), silk, wisp);
}
float cloud(vec3 p, bool fine) {
  float d = one(p, a0, b0, c0, fine);
  if (b1.x > 0.) { float w = wisp, h = thin; float e = one(p, a1, b1, c1, fine); if (d < e) { wisp = w; thin = h; } d = smin(d, e, .8); }
  // Its base is flat, and nothing hangs under it.
  d = max(d, BASE - p.z + .05);
  if (open > 0.) d = max(d, dot(p.xy - vec2(a0.x + a0.z * pow(clamp((p.z - BASE) / (a0.w - BASE), 0., 1.), 1.35), a0.y), -face) - (1. - open) * 9.);
  return d;
}
float toSun(vec3 p) {
  float t = 0.;
  t += clamp(-cloud(p + SUN * .22, true) * 5., 0., 1.) * .8;
  t += clamp(-cloud(p + SUN * .9, false) * 2., 0., 1.) * .8;
  t += clamp(-cloud(p + SUN * 2.2, false) * 1.2, 0., 1.) * 1.4;
  t += clamp(-cloud(p + SUN * 5., false), 0., 1.) * 1.6;
  return exp(-t * .95);
}
// Gouache: one light in, four paints out, dark to lit.
vec3 paints(float v) {
  vec3 c = mix(vec3(.105, .085, .215), vec3(.285, .225, .46), smoothstep(0., .22, v));
  c = mix(c, vec3(.60, .44, .62), smoothstep(.2, .46, v));
  c = mix(c, vec3(.95, .69, .62), smoothstep(.42, .68, v));
  return mix(c, vec3(1., .925, .80), smoothstep(.64, 1., v));
}
vec3 sky(vec3 d) {
  float up = max(0., d.z), s = max(0., dot(normalize(d.xy), normalize(SUN.xy)));
  vec3 c = mix(vec3(.80, .50, .46), vec3(.47, .33, .52), smoothstep(0., .16, up));
  c = mix(c, vec3(.215, .185, .40), smoothstep(.1, .5, up));
  c = mix(c, vec3(1., .74, .50), pow(s, 5.) * exp(-up * 6.) * .85);
  float o = max(0., dot(d, SUN));
  c += vec3(1., .72, .42) * (pow(o, 60.) * .35 + pow(o, 900.) * .5);
  // Broad soft bands of paint.
  float t = puff(vec3(d.x * .16 + .1, d.y * .16, up * 1.1)) + .5 * puff(vec3(d.xy * .3, up * 3.3 + .5));
  return c + vec3(.10, .055, .05) * smoothstep(.62, .85, t) * exp(-up * 3.);
}
// The rain, a slanting column with soft sides: how much a ray meets, and where.
vec2 shower(vec3 o, vec3 d, vec4 r, float wide) {
  if (r.w <= .01) return vec2(0., 999.);
  vec3 foot = vec3(r.xy, 0.), dir = normalize(vec3(r.z - r.x, 0., 6.));
  vec3 w = o - foot;
  float b = dot(d, dir), e = 1. - b * b, f = dot(d, w), g = dot(dir, w);
  float t = (b * g - f) / e, h = g + t * b;
  vec3 at3 = o + d * t;
  float off = length(at3 - foot - dir * h);
  float side = dot(cross(d, dir), at3 - foot) / sqrt(e);
  float streak = .3 + 1.3 * puff(vec3(side * .19 + .3, at3.z * .012, r.x * .1));
  float k = exp(-pow(off / wide, 4.)) * smoothstep(0., .1, t) * smoothstep(high * .6, BASE + .4, at3.z) * smoothstep(-.12, .02, at3.z);
  return vec2(1. - exp(-2.6 * r.w * k * streak), t);
}
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 plain(vec3 p, float t, vec3 far) {
  // Section fields a mile across, paler with distance.
  vec2 g = p.xy / 1.609, i = floor(g);
  vec2 h = vec2(g.x * (hash2(i) > .5 ? 2. : 1.), g.y * (hash2(i + 9.) > .4 ? 2. : 1.));
  float v = hash2(floor(h) + i * 3.7);
  vec3 c = mix(vec3(.205, .155, .265), vec3(.255, .19, .275), v);
  c = mix(c, vec3(.36, .26, .275), smoothstep(.78, .8, v) * .7);
  c = mix(vec3(.255, .19, .275), c, exp(-t * .03));
  vec2 edge = abs(fract(g) - .5);
  c *= 1. - .2 * smoothstep(.5 - .012 - .0012 * t, .5, max(edge.x, edge.y));
  // The storm's shadow, and the cold air lying under it.
  float shade = 0.;
  for (int i = 0; i < 4; i++) { float s = 6.5 + float(i) * 11.; shade = max(shade, clamp(.5 - cloud(p + SUN * s, false) * .35, 0., 1.)); }
  c *= mix(vec3(1.4, 1.14, 1.), vec3(.55, .52, .74), shade);
  float r = length(p.xy - pool.xy);
  float cold = pool.w * smoothstep(pool.z + .8, pool.z - .8, r);
  c = mix(c, vec3(.42, .56, .86), cold * (.16 + .32 * open));
  c += vec3(.35, .45, .6) * pool.w * exp(-pow((r - pool.z) / .5, 2.)) * (.25 + .4 * open);
  c += vec3(.5, .55, .9) * flash.w * .25 * exp(-length(p.xy - flash.xy) * .16);
  c *= .62 + .38 * smoothstep(3., 16., t);
  return mix(c, far, 1. - exp(-t * .0085));
}

void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 u = (vec2(px.x - size.x * .5, px.y) + vec2(fract(jitter * .754877), fract(jitter * .569840)) - .5) * reach;
  vec3 d = normalize(vec3(face + vec2(face.y, -face.x) * u.x, u.y - level * size.y * reach));
  float noise = fract(52.9829189 * fract(dot(px, vec2(.06711056, .00583715))) + jitter * .61803);
  vec3 flat3 = normalize(vec3(d.xy, .012));
  vec3 behind;
  float ground = d.z < -.0005 ? -eye.z / d.z : 1e4;
  behind = d.z > 0. ? sky(d) : plain(eye + d * ground, ground, sky(flat3));
  behind = mix(sky(flat3), behind, smoothstep(0., .0035, abs(d.z)));
  vec2 r0 = shower(eye, d, rain0, 2.7), r1 = shower(eye, d, rain1, 2.);

  // Through the slab of air the cloud is in.
  float from = 0., to = min(ground, 95.);
  float k0 = (BASE - eye.z) / d.z, k1 = (high - eye.z) / d.z;
  if (abs(d.z) > 1e-4) { from = max(from, min(k0, k1)); to = min(to, max(k0, k1)); }
  float t = from + .01, left = 1., hit = 999.;
  vec3 sum = vec3(0.);
  bool inside = false;
  for (int i = 0; i < 90 && t < to && left > .03; i++) {
    vec3 p = eye + d * t;
    float s = cloud(p, true), w = wisp, solid = thin * thin * thin;
    if (s > 0.) { t += max(s * .62, .05 + t * .0016) * (i == 0 ? .5 + .5 * noise : 1.); inside = false; continue; }
    float step = mix(.13, .24, w) + -s * .12;
    if (!inside) { inside = true; t += step * (noise - .5) * .8; p = eye + d * t; }
    float dense = clamp(-s * mix(9., 1.7, w), 0., 1.) * mix(9. * solid, 3.2, w);
    float a = 1. - exp(-dense * step);
    if (a > .004) {
      if (hit > 900.) hit = t;
      float sun = toSun(p);
      float low = clamp((p.z - BASE) / 9., 0., 1.);
      float open3 = clamp(cloud(p + vec3(0., 0., .8), false) * .7 + .62, 0., 1.); // is there sky above it?
      float back = pow(max(0., dot(d, SUN)), 6.);
      float v = (.05 + .22 * low) * smoothstep(-.4, 1.6, p.z - BASE) * (.35 + .65 * open3) + sun * (.60 + .22 * low + .3 * back);
      v += .10 * w * low;
      vec3 c = paints(v);
      if (open > .5) {
        // The cut face: plain, so that what moves in it can be read.
        float in3 = dot(p.xy - vec2(a0.x + a0.z * pow(clamp((p.z - BASE) / (a0.w - BASE), 0., 1.), 1.35), a0.y), face);
        c = mix(mix(vec3(.25, .20, .43), vec3(.44, .345, .56), low) * (.92 + .2 * puff(p * .06)), c, smoothstep(.25, .5, in3));
      }
      // Light off the evening ground, under the base and the anvil.
      c += vec3(.16, .07, .07) * (1. - open3) * (1. - sun) * .55;
      float bolt = flash.w * exp(-dot(p - flash.xyz, p - flash.xyz) / 9.);
      c += vec3(.80, .74, 1.) * bolt * (.6 + .5 * (1. - sun));
      c = mix(c, vec3(.60, .42, .52), (1. - exp(-t * .0042)));
      sum += left * a * c; left *= 1. - a;
    }
    t += step;
  }
  vec3 wet = vec3(.255, .225, .40) + vec3(.55, .30, .16) * pow(max(0., dot(d, SUN)), 3.) + vec3(.35, .35, .5) * flash.w * .3;
  vec3 c = behind;
  if (r0.y >= hit + open * 9.) c = mix(c, wet, r0.x);
  if (r1.y >= hit + open * 9.) c = mix(c, wet, r1.x);
  c = sum + left * c;
  if (r0.y < hit + open * 9.) c = mix(c, wet, r0.x);
  if (r1.y < hit + open * 9.) c = mix(c, wet, r1.x);
  color = vec4(c, 1.);
}`;
