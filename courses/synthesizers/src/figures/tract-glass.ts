// The fragment shader behind the mouth figure's head (tract-art.ts): the head
// and the tongue as soft solids of violet glass, whose height comes from how
// far inside their outlines a point is, and the lit air between them.

/** How many points of the head's outline and the tongue's it is given. */
export const HEAD = 96;
export const TONGUE = 60;

export const GLASS = `
uniform float head[${HEAD * 2}];
uniform float tongue[${TONGUE * 2}];
uniform float wall[82];
uniform float flesh[82];
uniform float press[41];
uniform vec3 view; // units to a centimeter, and the roof of the mouth
uniform vec2 box;
uniform vec2 lips;
uniform float part; // 0 the glass, 1 the light in it

float seg(vec2 p, vec2 a, vec2 b) { vec2 e = b - a, w = p - a; vec2 q = w - e * clamp(dot(w, e) / dot(e, e), 0., 1.); return dot(q, q); }
bool cross_(vec2 p, vec2 a, vec2 b) { return (a.y > p.y) != (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x; }
// A swelling (or a hollow) on the face, height a.
float lump(vec2 p, vec2 at, vec2 r, float turn, float a) { vec2 d = p - at; float c = cos(turn), s = sin(turn); d = vec2(c * d.x + s * d.y, c * d.y - s * d.x) / r; return a * exp(-dot(d, d)); }

// How far inside, true near the edge and smooth in the middle (x), and whether inside (y).
vec2 inHead(vec2 p) {
  float sum = 0., near = 1e9; bool in_ = false;
  for (int i = 0; i < ${HEAD}; i++) { int k = (i + 1) % ${HEAD}; vec2 a = vec2(head[2*i], head[2*i+1]), b = vec2(head[2*k], head[2*k+1]); float d = seg(p, a, b) + 1e-5; near = min(near, d); sum += 1. / (d * d); if (cross_(p, a, b)) in_ = !in_; }
  near = sqrt(near);
  return vec2(mix(near, pow(sum, -.25), smoothstep(0., 1.8, near)), (in_ ? 1. : -1.) * near);
}
vec2 inTongue(vec2 p) {
  float sum = 0., near = 1e9; bool in_ = false;
  for (int i = 0; i < ${TONGUE}; i++) { int k = (i + 1) % ${TONGUE}; vec2 a = vec2(tongue[2*i], tongue[2*i+1]), b = vec2(tongue[2*k], tongue[2*k+1]); float d = seg(p, a, b) + 1e-5; near = min(near, d); sum += 1. / (d * d); if (cross_(p, a, b)) in_ = !in_; }
  near = sqrt(near);
  return vec2(mix(near, pow(sum, -.25), smoothstep(0., 1.8, near)), (in_ ? 1. : -1.) * near);
}
float face(vec2 p, float d) {
  float t = clamp(d / 3.6, 0., 1.);
  float h = 3.1 * sqrt(1. - (1. - t) * (1. - t));
  h += lump(p, vec2(6.0, -1.5), vec2(2., 1.5), .5, .34);    // cheekbone
  h += lump(p, vec2(7.15, -4.15), vec2(1.45, .95), .1, -.62); // the eye's hollow
  h += lump(p, vec2(6.95, -4.0), vec2(.9, .62), .12, .5);   // the lid over the eye
  h += lump(p, vec2(8.9, -.25), vec2(.62, .52), 0., .5);    // the wing of the nose
  h += lump(p, vec2(8.1, -.7), vec2(.35, .8), -.5, -.26);
  h += lump(p, vec2(7.5, .4), vec2(.4, 1.5), -.55, -.2);    // the fold from nose to mouth
  h += lump(p, vec2(7.4, -5.75), vec2(1.9, .5), -.12, .3);   // brow
  h += lump(p, vec2(-1.6, 6.5), vec2(.8, 4.8), -.42, .42);  // the muscle down the neck
  // The ear: a rim, the bowl inside it, and the lobe.
  vec2 q = p - vec2(-1.35, -1.75);
  q = vec2(q.x * .96 - q.y * .26, q.x * .26 + q.y * .96) / vec2(1.5, 2.75);
  q.x *= 1. + .28 * q.y;
  float r = length(q);
  if (r < 1.6) {
    float open = smoothstep(-.1, -.55, q.x - q.y * .1) + smoothstep(-.35, -.75, q.y) + smoothstep(.55, .85, q.y);
    h += .46 * exp(-pow((r - .86) / .13, 2.)) * min(1., open);
    h += .24 * exp(-pow((r - .55) / .13, 2.)) * smoothstep(.1, -.35, q.x);
    h -= .5 * exp(-dot(q - vec2(.12, .12), (q - vec2(.12, .12)) * vec2(8., 5.)));
    h += .3 * exp(-dot(q - vec2(.5, .16), (q - vec2(.5, .16)) * vec2(60., 26.)));
    h += .3 * exp(-dot(q - vec2(.1, .86), (q - vec2(.1, .86)) * vec2(14., 16.)));
  }
  return h;
}

void main() {
  vec2 p = (vec2(at.x, 1. - at.y) * box - view.yz) / view.x;
  float aa = box.x / size.x / view.x;
  float e = .13;
  // The air: how deep in it, how far along, and its pressure there.
  float sum = 0., run = 0., near = 1e9; bool air = false;
  for (int i = 0; i < 40; i++) {
    vec2 a = vec2(wall[2*i], wall[2*i+1]), b = vec2(wall[2*i+2], wall[2*i+3]);
    vec2 f = vec2(flesh[2*i], flesh[2*i+1]), g = vec2(flesh[2*i+2], flesh[2*i+3]);
    float da = seg(p, a, b) + 1e-4, df = seg(p, f, g) + 1e-4;
    near = min(near, min(da, df));
    float w = 1. / (da * da) + 1. / (df * df);
    sum += w; run += w * (float(i) + .5);
    if (cross_(p, a, b)) air = !air;
    if (cross_(p, f, g)) air = !air;
  }
  vec2 a0 = vec2(wall[0], wall[1]), f0 = vec2(flesh[0], flesh[1]), a1 = vec2(wall[80], wall[81]), f1 = vec2(flesh[80], flesh[81]);
  if (cross_(p, a0, f0)) air = !air;
  if (cross_(p, a1, f1)) air = !air;
  float dAir = (air ? 1. : -1.) * sqrt(near);
  float s = clamp(run / sum, 0., 39.99);
  float here = mix(press[int(s)], press[int(s) + 1], fract(s));
  float lit = .22 + .78 * here * here * (3. - 2. * here);

  float gone = smoothstep(12.1, 10.4, p.y) * smoothstep(-7.2, -3.2, p.x);
  if (part > .5) {
    // The air itself, and its glow on what is round it.
    vec3 breath = mix(vec3(.02, .05, .10), vec3(.20, .78, .88), lit * (.3 + .7 * smoothstep(0., .5, dAir)));
    breath += vec3(.55, .9, .92) * pow(lit, 2.5) * smoothstep(.12, .85, dAir) * .55;
    float m = smoothstep(-aa, aa, dAir) * (1. - smoothstep(37., 39.8, s));
    vec3 halo = vec3(.08, .48, .56) * exp(-max(0., -dAir) * 2.3) * lit * .6;
    color = vec4(mix(halo, breath, m) * gone, m * gone);
    return;
  }

  // The head, as violet glass: light from the front, and a bright skin where it turns away.
  vec2 d = inHead(p);
  if (d.y < -.2) { color = vec4(0.); return; }
  float inside = smoothstep(-.12, -.06, d.y);
  float h = face(p, d.x);
  vec3 n = normalize(vec3(h - face(p + vec2(e, 0.), inHead(p + vec2(e, 0.)).x), h - face(p + vec2(0., e), inHead(p + vec2(0., e)).x), e));
  vec3 key = normalize(vec3(.72, -.42, .55));
  float dif = max(0., dot(n, key));
  float fill = max(0., dot(n, normalize(vec3(-.7, -.5, .4))));
  float skin = pow(1. - n.z, 2.2);
  float shine = pow(max(0., dot(reflect(-key, n), vec3(0., 0., 1.))), 22.);
  vec3 c = vec3(.085, .066, .175) + vec3(.40, .31, .70) * dif * .72 + vec3(.16, .13, .36) * fill * .5;
  c += vec3(.62, .52, .95) * skin * (.16 + .62 * dif) + vec3(.8, .76, 1.) * shine * .22;
  float lip = exp(-dot(p - lips, p - lips) / .85) * smoothstep(8.2, 9., p.x);
  c = mix(c, c * vec3(1.25, 1.12, 1.2) + vec3(.16, .11, .2), lip);
  // The cut: bone and flesh round the way through, a little darker and flatter.
  float cut = exp(-max(0., -dAir) * .9);
  c = mix(c, vec3(.13, .10, .25) + c * .35, cut * .75);

  // The tongue: the same glass, brighter, since it is what moves.
  vec2 dt = inTongue(p);
  if (dt.y > -.1) {
    vec2 tx = inTongue(p + vec2(e, 0.)), ty = inTongue(p + vec2(0., e));
    #define DOME(q) (1.9 * sqrt(1. - pow(1. - clamp(q / 1.9, 0., 1.), 2.)))
    float th = DOME(dt.x);
    vec3 m = normalize(vec3(th - DOME(tx.x), th - DOME(ty.x), e));
    float td = max(0., dot(m, normalize(vec3(.35, -.75, .55))));
    float ts = pow(max(0., dot(reflect(-normalize(vec3(.3, -.7, .62)), m), vec3(0., 0., 1.))), 26.);
    vec3 tc = vec3(.17, .12, .34) + vec3(.56, .45, .92) * td * .78 + vec3(.7, .6, 1.) * pow(1. - m.z, 2.) * .22 + vec3(1., .95, 1.) * ts * .3;
    float low = smoothstep(8.4, 4.9, p.y + max(0., p.x - 5.) * .8);
    c = mix(c, tc, smoothstep(-aa, aa, dt.y) * low);
  }
  color = vec4(c * inside * gone, inside * gone);
}`;
