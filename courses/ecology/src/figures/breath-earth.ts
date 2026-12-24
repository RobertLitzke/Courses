// The Earth and its shell of air, worked out for every pixel: land and sea
// from data/earth.webp (made by tools/earth.py), snow, sea ice and green
// leaves by the month, day and night by where the Sun stands, thin clouds, and
// round it all the carbon dioxide as a glowing shell. The shell's height over
// each latitude and its brightness come from air-model.ts.

import { shade, type Shade } from '../../../../models/diagram-art/src/gl';
import picture from '../data/earth.webp';

const EARTH = `
uniform sampler2D earth;
uniform vec3 right, up, n, sun;
uniform vec2 mid;
uniform float unit, month, mean, tall, floorPpm, air[18];

const float PI = 3.14159265;
float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }

float map(int panel, vec2 uv) { return texture(earth, vec2(uv.x, (float(panel) + clamp(uv.y, .002, .998)) / 3.)).r; }
vec2 place(vec3 p) { return vec2(atan(p.y, p.x) / (2. * PI) + .5, acos(clamp(p.z, -1., 1.)) / PI); }

float over(float deg) {
  float x = clamp((deg + 85.) / 10., 0., 16.999);
  int i = int(x);
  float f = x - float(i);
  return mix(air[i], air[i + 1], f);
}

vec3 ground(vec3 p, float day) {
  vec2 uv = place(p);
  float deg = asin(clamp(p.z, -1., 1.)) * 180. / PI, far = abs(deg);
  float rough = noise(p * 26.) - .5, fine = noise(p * 70.) - .5;
  float shore = map(0, uv);
  float land = smoothstep(.492, .53, shore);
  float h = map(1, uv);
  float km = h * h * 6.;
  vec2 warp = vec2(noise(p * 9.), noise(p * 9. + 5.)) - .5;
  float wet = clamp(map(2, uv + warp * vec2(.02, .03)) + rough * .16, 0., 1.);

  // How warm: by latitude, height and month, the south half a year behind.
  float s = sin(radians(far));
  float swing = 21. * smoothstep(4., 62., far) * (deg > 0. ? 1. : .45);
  float warm = 27. - 50. * pow(s, 2.6) + swing * cos(2. * PI * (month - (deg > 0. ? 6.9 : .9)) / 12.) - 5.2 * km + rough * 5. + fine * 3.;

  vec3 desert = mix(vec3(.83, .66, .43), vec3(.68, .47, .30), smoothstep(-.35, .35, rough + fine));
  vec3 bare = mix(vec3(.53, .43, .27), vec3(.40, .34, .23), wet);
  vec3 leaf = mix(vec3(.45, .55, .20), vec3(.16, .42, .13), wet);
  float needles = smoothstep(47., 56., far) * (1. - smoothstep(66., 71., far)) * smoothstep(.55, .9, wet);
  bare = mix(bare, vec3(.17, .25, .17), needles * .75);
  leaf = mix(leaf, vec3(.05, .29, .11), smoothstep(16., 5., far) * smoothstep(.6, 1., wet) * .85);
  float green = smoothstep(3., 13., warm);
  vec3 c = mix(desert, mix(bare, leaf, green), smoothstep(.12, .62, wet));
  c = mix(c, vec3(.45, .40, .36), smoothstep(2.4, 4.4, km) * .7);
  float ice = max(step(deg, -61.), smoothstep(1.1, 1.7, km) * step(59., deg) * step(.7, uv.x * 0. + smoothstep(-75., -60., uv.x * 360. - 180.) * smoothstep(-15., -25., uv.x * 360. - 180.)));
  float snow = max(ice, smoothstep(0., -7., warm) * (.94 - .35 * needles));
  c = mix(c, vec3(.90, .94, .97), snow);

  // Low hills and high ones, lit from the Sun's side of the picture.
  vec2 e = vec2(1. / 1024., 1. / 512.);
  float slope = (map(1, uv + vec2(e.x, 0)) - map(1, uv - vec2(e.x, 0))) + .6 * (map(1, uv - vec2(0, e.y)) - map(1, uv + vec2(0, e.y)));
  c *= 1. + clamp(slope * 2.6, -.38, .45) * land;

  vec3 sea = mix(vec3(.035, .13, .22), vec3(.05, .24, .32), smoothstep(.12, .5, shore) + .22 * (1. - s) + rough * .1);
  // Sea ice: widest in March in the north, in September in the south.
  float edge = deg > 0. ? 72. - 6.5 * cos(2. * PI * (month - 2.4) / 12.) : 65.5 - 4.5 * cos(2. * PI * (month - 8.6) / 12.);
  float pack = smoothstep(edge - 1.4, edge + 1.4, far + rough * 5. + fine * 3.);
  sea = mix(sea, vec3(.80, .88, .92), pack * .9);
  vec3 halfway = normalize(sun + n);
  sea += vec3(1., .86, .62) * pow(max(0., dot(p, halfway)), 70.) * .07 * (1. - pack) * day;
  return mix(sea, c, land);
}

void main() {
  vec2 p = (at * size - mid) / unit;
  float b2 = dot(p, p), b = sqrt(b2);
  float pixel = 1. / unit;
  vec3 back = vec3(0.);
  float solid = 0.;
  float front = 0.;
  if (b < 1. + pixel) {
    float z = sqrt(max(0., 1. - b2));
    vec3 q = normalize(right * p.x + up * p.y + n * z);
    float lit = dot(q, sun);
    float day = smoothstep(-.10, .28, lit);
    vec3 c = ground(q, day);
    float deg = abs(degrees(asin(q.z)));
    vec3 w = q * vec3(2.6, 2.6, 4.2) + 3.;
    w += .9 * vec3(noise(q * 3.1), noise(q * 3.1 + 9.), noise(q * 3.1 + 21.));
    float cloud = smoothstep(.50, .74, fbm(w * 1.5) + .05 * smoothstep(9., 2., deg) + .06 * smoothstep(38., 58., deg) - .07 * smoothstep(14., 24., deg) * smoothstep(38., 28., deg));
    c = mix(c, vec3(.97, .98, 1.), cloud * .66);
    float sunlight = .12 + 1.34 * pow(max(0., lit), .72);
    vec3 tint = mix(vec3(1., .62, .42), vec3(1.), smoothstep(0., .34, lit));
    vec3 night = c * vec3(.10, .15, .26) + vec3(.008, .016, .032);
    c = mix(night, c * sunlight * tint, day);
    // The blue of real air, a thin skin.
    float rim = pow(1. - z, 3.2);
    c += vec3(.24, .50, .86) * rim * (.10 + .72 * day);
    solid = 1. - smoothstep(1. - pixel, 1. + pixel, b);
    back = c * solid;
    front = z;
  }
  float halo = exp(-max(0., b - 1.) / .016) * smoothstep(1. - pixel, 1. + pixel, b);
  back += vec3(.30, .58, .92) * halo * .55 * smoothstep(-.35, .4, dot(right * p.x + up * p.y, sun));

  // Through the shell from the eye inward.
  const int STEPS = 26;
  float most = floorPpm;
  for (int i = 0; i < 18; i++) most = max(most, air[i]);
  float outer = 1. + (most - floorPpm) * tall + .004;
  vec3 glow = vec3(0.);
  float through = 1.;
  if (b < outer) {
    float z0 = sqrt(outer * outer - b2);
    float z1 = b < 1. ? front : -z0;
    float dz = (z0 - z1) / float(STEPS);
    float shake = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
    for (int i = 0; i < STEPS; i++) {
      float z = z0 - (float(i) + shake) * dz;
      vec3 q = right * p.x + up * p.y + n * z;
      float r = length(q);
      vec3 d = q / r;
      float ppm = over(degrees(asin(clamp(d.z, -1., 1.))));
      float top = (ppm - floorPpm) * tall, h = r - 1.;
      if (h > top || h < 0.) continue;
      float x = h / top;
      float more = clamp((ppm - mean) / 18. + .5, 0., 1.);
      // Densest near the ground as air is, with a bright skin at the top to read the height by. A thin shell shines as well as a tall one.
      float thick = .34 * exp(-2.4 * x) * smoothstep(1., .96, x) * (.75 + .5 * noise(d * vec3(4., 4., 10.) + 40.))
        + .62 * smoothstep(.89, .97, x) * smoothstep(1., .97, x);
      thick *= mix(.62, 1.25, smoothstep(.8, 1., b)) * mix(.4, 1.6, more) * sqrt(.32 / max(top, .04));
      vec3 hue = more < .5 ? mix(vec3(.55, .13, .20), vec3(1., .40, .16), more * 2.) : mix(vec3(1., .40, .16), vec3(1., .82, .40), more * 2. - 1.);
      float a = 1. - exp(-thick * dz * 2.1);
      glow += through * a * hue * (.62 + 1.05 * smoothstep(-.45, .55, dot(d, sun)));
      through *= 1. - a * .45;
    }
  }
  vec3 c = back * through + glow;
  float cover = 1. - (1. - solid) * through;
  c = 1. - exp(-c * 1.28);
  color = vec4(c, clamp(max(cover, max(c.r, max(c.g, c.b))), 0., 1.));
}`;

/** The shader with its land loaded, or null where there is no WebGL 2. */
export async function earthShade(): Promise<Shade | null> {
  const g = shade(EARTH);
  if (!g) return null;
  const img = new Image();
  img.src = picture;
  await img.decode();
  g.picture('earth', img, { repeat: true });
  return g;
}
