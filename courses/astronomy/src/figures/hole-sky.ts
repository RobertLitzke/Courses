// The black hole's picture, worked out for every pixel. The rays themselves
// come from hole-rays.ts as a table (where on the sky the ray at each angle
// from the middle came from); this looks up that place on the sky and paints
// what is there. The sky is in two sheets: the Milky Way, painted once by
// SKY, and stars and a graticule drawn fresh so that they stay fine however
// much the bending stretches them.

/** Noise that both shaders use. */
const NOISE = `
float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  vec2 o = vec2(0., 1.);
  return mix(mix(mix(hash(i), hash(i + o.yxx), f.x), mix(hash(i + o.xyx), hash(i + o.yyx), f.x), f.y),
             mix(mix(hash(i + o.xxy), hash(i + o.yxy), f.x), mix(hash(i + o.xyy), hash(i + o.yyy), f.x), f.y), f.z);
}
float cloud(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .52; } return s; }
`;

/** The Milky Way right round the sky, by galactic longitude (across) and latitude: the bulge, its star clouds, and the dust in front of them. Its square root, to keep the darks smooth. */
export const SKY = `${NOISE}
void main() {
  float l = (at.x - .5) * 6.2831853, b = (at.y - .5) * 3.1415927;
  vec3 d = vec3(cos(b) * cos(l), cos(b) * sin(l), sin(b));
  float L = degrees(l), B = degrees(b);
  float inner = .5 + .5 * cos(l);
  float warp = (cloud(d * 3.) - .5) * 5.;
  float y = B + warp;
  float big = cloud(d * 5. + 3.), fine = cloud(d * 15. + 9.);
  float wide = mix(5., 8.5, inner);
  float band = exp(-abs(y) / wide) * mix(.2, 1., pow(inner, 1.6));
  float bulge = exp(-pow(length(vec2(L / 15., (B + 1.5) / 8.5)), 1.5));
  float light = (band * .8 + bulge * .95) * (.3 + 1.35 * big * (.45 + fine * 1.1));
  // Dust: a torn lane along the middle that splits the band north of the center, and loose dark clouds.
  float lane = y - mix(.6, 3.6, smoothstep(0., 35., L) * smoothstep(80., 45., L));
  float torn = cloud(d * vec3(9., 9., 16.) + 21.);
  float dust = smoothstep(.36, .72, torn + .34 * exp(-pow(lane / 3.4, 2.)) - .012 * abs(lane)) * exp(-pow(lane / 11., 2.));
  dust = max(dust, .9 * smoothstep(3.4, 1.6, length(vec2(L + 57., B + .2)) + 2. * fine));
  // Ophiuchus' dark clouds, reaching up toward Antares.
  dust = max(dust, .75 * smoothstep(.45, .7, torn + .2 * exp(-pow(length(vec2(L + 4., B - 9.) / vec2(9., 7.)), 2.)) - .06) * exp(-pow(length(vec2(L + 3., B - 8.) / vec2(14., 10.)), 2.)));
  light *= 1. - .95 * dust;
  float warm = clamp(bulge * 1.3 + .35 * inner * band, 0., 1.);
  vec3 glow = mix(vec3(.50, .60, .98), vec3(1., .80, .56), warm);
  vec3 c = vec3(.0030, .0055, .0215) * (.6 + 1.1 * big) + glow * light * light * .8 + glow * light * .085;
  c += vec3(.13, .042, .022) * dust * (band + bulge) * (.07 + .25 * fine * fine);
  // Rose clouds of lit hydrogen, few and small.
  float rose = smoothstep(.70, .84, cloud(d * 22. + 40.)) * exp(-abs(y) / 3.);
  c += vec3(.75, .16, .30) * rose * .22;
  // Powder of stars too faint to tell apart.
  float p = hash(floor(vec3(at * size, 3.)));
  c += glow * pow(p, 22.) * (.05 + .5 * light);
  color = vec4(sqrt(c), 1.);
}`;

/** What the eye sees. `n`, `right`, `up`: which way the middle faces in the sky. */
export const VIEW = `${NOISE}
uniform highp sampler2D bent, stars, sky;
uniform vec3 n, right, up;
uniform float tanHalf, edge, wide, body, shine, count;

const float CELLS = 16.;
vec3 onCube(vec3 d) {
  vec3 a = abs(d);
  if (a.x >= a.y && a.x >= a.z) return vec3(d.x > 0. ? 0. : 1., atan(d.yz / a.x) * 1.2732395);
  if (a.y >= a.z) return vec3(d.y > 0. ? 2. : 3., atan(d.zx / a.y) * 1.2732395);
  return vec3(d.z > 0. ? 4. : 5., atan(d.xy / a.z) * 1.2732395);
}
vec3 offCube(float face, vec2 uv) {
  vec2 q = tan(uv * .78539816);
  float s = mod(face, 2.) < .5 ? 1. : -1.;
  return normalize(face < 1.5 ? vec3(s, q) : face < 3.5 ? vec3(q.y, s, q.x) : vec3(q, s));
}
vec3 tintOf(float t) { return t < 0. ? mix(vec3(1., .97, .92), vec3(.62, .77, 1.), -t) : mix(vec3(1., .97, .92), vec3(1., .56, .27), t); }

// The place on the sky this pixel shows, the way it was carried there, and how
// large the pixel is there, inward and sideways.
vec3 s, er, et; float fr, ft;
// Light of a star of width w at direction p: a soft round disc on the sky, however the pixel is stretched over it.
vec2 spot(vec3 p, float w) {
  vec3 o = p - s;
  float a = dot(o, er), b = dot(o, et);
  if (dot(p, s) < .5) return vec2(0.);
  float r2 = w * w + fr * fr, t2 = w * w + ft * ft;
  float h = w * 4.2, hr = h * h + fr * fr, ht = h * h + ft * ft;
  return vec2(exp(-.5 * (a * a / r2 + b * b / t2)) * w * w / sqrt(r2 * t2), exp(-1.4 * sqrt(a * a / hr + b * b / ht)) * h * h / sqrt(hr * ht));
}
vec3 bright(vec3 look) {
  vec3 f = onCube(look);
  vec2 k = clamp(floor((f.yz + 1.) * .5 * CELLS), 0., CELLS - 1.);
  vec3 c = vec3(0.);
  for (int j = 0; j < 3; j++) {
    vec4 t = texelFetch(stars, ivec2(f.x * CELLS + k.x, k.y + float(j) * CELLS), 0);
    if (t.z <= 0.) continue;
    // Antares is drawn larger than the rest: it is the one to steer.
    float gold = t.w >= .99 && t.z > .99 && t.z < 1.01 ? 1. : 0.;
    vec2 v = spot(offCube(f.x, t.xy), mix(.00125 + .0011 * min(t.z, 1.7), .0062, gold));
    vec3 q = tintOf(t.w);
    c = max(c, mix(q, vec3(1.), .55 * v.x) * v.x * mix(1.5, 2.2, gold) * min(1., .45 + t.z) + q * v.y * mix(.13 * t.z, .3, gold));
  }
  return c;
}
// Faint stars, made up: one to a small cell, in most cells near the Milky Way and in few far from it.
vec3 faint(vec3 look, float cells) {
  vec3 f = onCube(look);
  vec2 k = clamp(floor((f.yz + 1.) * .5 * cells), 0., cells - 1.);
  vec3 key = vec3(k, f.x * 31. + cells);
  float a = hash(key + 5.);
  if (a > .3 + .5 * exp(-abs(look.z) * 5.)) return vec3(0.);
  vec2 in01 = vec2(hash(key + 11.), hash(key + 17.));
  vec3 p = offCube(f.x, (k + .15 + .7 * in01) / cells * 2. - 1.);
  float m = pow(hash(key + 23.), 5.);
  return tintOf(hash(key + 29.) * 1.7 - 1.) * spot(p, .0008 + .0007 * m).x * (.10 + 1.2 * m);
}
float rule(float off, vec2 way) { float w = length(way * vec2(fr, ft)) * .85 + 1e-6; return exp(-off * off / (2. * w * w)) * min(1., .0022 / w); }

void main() {
  vec2 p = (at * 2. - 1.) * vec2(tanHalf, tanHalf * size.y / size.x);
  float psi = atan(length(p)), pixel = tanHalf * 2. / size.x * cos(psi);
  vec3 e = normalize(right * p.x + up * p.y + 1e-6 * right);
  et = cross(n, e);
  float rim = smoothstep(-.8, .8, (psi - edge) / pixel);
  vec3 c = vec3(0.);
  if (rim > 0.) {
    float t = pow(clamp((psi - edge) / (wide - edge), 0., 1.), 1. / 3.);
    vec4 b = texture(bent, vec2((t * (count - 1.) + .5) / count, .25));
    float beta = b.x + b.y;
    s = cos(beta) * n + sin(beta) * e;
    er = cos(beta) * e - sin(beta) * n;
    fr = pixel * .62 * abs(b.z);
    ft = pixel * .62 * abs(sin(beta)) / max(sin(psi), 1e-4);
    c = texture(sky, vec2(atan(s.y, s.x) / 6.2831853 + .5, asin(clamp(s.z, -1., 1.)) / 3.1415927 + .5)).rgb;
    c *= c;
    // The graticule, every 15 degrees.
    float lat = asin(clamp(s.z, -1., 1.)), g = .2617994;
    vec3 north = normalize(vec3(0., 0., 1.) - s * s.z), east = cross(north, s);
    float dLat = (fract(lat / g + .5) - .5) * g, dLon = (fract(atan(s.y, s.x) / g + .5) - .5) * g * cos(lat);
    float lines = max(rule(dLat, vec2(dot(north, er), dot(north, et))), rule(dLon, vec2(dot(east, er), dot(east, et))) * smoothstep(1.45, 1.3, abs(lat)));
    c += vec3(.21, .30, .62) * lines * .16 / (1. + .5 * b.z * b.z);
    // Every cell a star near here could be in: the four corners round this place.
    vec3 A = normalize(cross(s, abs(s.z) < .7 ? vec3(0., 0., 1.) : vec3(1., 0., 0.))), B = cross(s, A);
    vec3 far = vec3(0.), dim = vec3(0.), dim2 = vec3(0.);
    for (int i = 0; i < 4; i++) {
      vec3 q = A * (i % 2 == 0 ? 1. : -1.) + B * (i < 2 ? 1. : -1.);
      far = max(far, bright(normalize(s + q * .032)));
      dim = max(dim, faint(normalize(s + q * .006), 64.));
      dim2 = max(dim2, faint(normalize(s + q * .004), 110.));
    }
    c += far + dim + .55 * dim2;
  }
  vec3 inner = vec3(0.);
  if (body > 0. && rim < 1.) {
    // A neutron star's own surface, engraved with its own graticule; its poles stand along the sky's.
    float k = clamp(psi / edge, 0., 1.);
    float phi = texture(bent, vec2(((1. - sqrt(1. - k)) * (count - 1.) + .5) / count, .75)).x;
    vec3 q = -cos(phi) * n + sin(phi) * e;
    vec3 axis = normalize(vec3(.35, -.5, .8));
    vec3 X = normalize(cross(axis, vec3(1., 0., 0.))), Y = cross(axis, X);
    float lat = asin(clamp(dot(q, axis), -1., 1.)), lon = atan(dot(q, Y), dot(q, X)), g = .2617994;
    float slant = sqrt(max(0., 1. - k * k));
    float w = pixel / edge * .75 / max(.2, slant) + .004;
    float a = abs(fract(lat / g + .5) - .5) * g, o = abs(fract(lon / g + .5) - .5) * g * cos(lat);
    float line = max(smoothstep(w * 1.7, w * .5, a), smoothstep(w * 1.7, w * .5, o) * smoothstep(1.5, 1.3, abs(lat)));
    // Past a quarter turn round, it is the side that faces away from the eye.
    float back = smoothstep(1.54, 1.60, phi);
    vec3 hot = mix(mix(vec3(.30, .44, 1.), vec3(.86, .92, 1.), slant * slant), vec3(.40, .22, .86), back);
    inner = hot * mix(.26 + .85 * slant * slant, .30 + .55 * slant, back) * (1. - .5 * line) * (.86 + .28 * cloud(q * 5.)) * shine;
  }
  if (body > 0. && psi > edge) c += vec3(.35, .47, 1.) * (.55 * exp(-(psi - edge) / (edge * .06)) + .12 * exp(-(psi - edge) / (edge * .25))) * shine;
  c = mix(inner, c, rim);
  // Rolled off gently, so that a bright star keeps its color.
  c = 1. - exp(-c * 1.35);
  c = pow(c, vec3(1. / 2.2));
  color = vec4(c + (hash(vec3(gl_FragCoord.xy, 1.)) - .5) / 255., 1.);
}`;
