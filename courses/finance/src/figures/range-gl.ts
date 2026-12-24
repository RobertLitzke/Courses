// The range of retirements in WebGL 2, with no library: a mesh over the
// ground of range-view.ts, engraved with one line to a retiree, standing in a
// sea at zero under a low sun. Null where the page has no WebGL 2, and the
// figure draws its flat ridges. The way of it is land.ts's in
// models/diagram-art, which takes only real relief.

import { DEEP, SUN, type Camera, type Ground } from './range-view';

const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D u_land; uniform mat4 u_view; uniform vec3 u_eye, u_sun; uniform float u_deep, u_tall, u_rows, u_clock;
`;
const VERT = `${HEAD}
in vec3 a_at; // across and along, 0 to 1, and 1 at the foot of a cut side; 2 is the sea
out vec3 v_at; out vec2 v_uv; out float v_kind;
void main() {
  v_uv = a_at.xy; v_kind = a_at.z;
  if (a_at.z > 1.5) v_at = vec3(a_at.x, 0., a_at.y);
  else {
    float h = texelFetch(u_land, ivec2(a_at.xy * vec2(textureSize(u_land, 0) - 1) + .5), 0).x;
    v_at = vec3(a_at.x * 2. - 1., a_at.z > .5 ? -.16 : h, (a_at.y - .5) * u_deep);
  }
  gl_Position = u_view * vec4(v_at, 1.);
}`;
const FRAG = `${HEAD}
in vec3 v_at; in vec2 v_uv; in float v_kind;
uniform float u_side;
out vec4 color;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec4 land(vec2 uv) { vec2 n = vec2(textureSize(u_land, 0)); return texture(u_land, (uv * (n - 1.) + .5) / n); }
const vec3 SEA = vec3(.085, .045, .115), GLOW = vec3(.94, .42, .33), HAZE = vec3(.44, .17, .27), CORAL = vec3(1., .55, .42);
void main() {
  vec3 look = v_at - u_eye; float far = length(look); look /= far;
  if (v_kind > 1.5) {
    // The sea: dark near by, taking the color of the sky toward the horizon, with the sun's road on it.
    vec2 p = v_at.xz;
    float calm = smoothstep(9., 1.5, far);
    vec2 q = p * vec2(11., 26.) + vec2(u_clock * .35, u_clock * .8);
    float a = noise(q), b = noise(q * 2.3 + 9.1 - u_clock * .5);
    vec3 n = normalize(vec3((a - .5) * .1, 1., (b - .5) * .2 * calm + (a - .5) * .1));
    float up = max(0., -dot(look, n));
    float sky = pow(1. - up, 4.);
    vec3 c = mix(SEA, HAZE, clamp(sky * 1.5, 0., 1.));
    vec3 mirror = reflect(look, n);
    float road = pow(max(0., dot(normalize(vec3(mirror.x, 0., mirror.z)), normalize(vec3(u_sun.x, 0., u_sun.z)))), 26.);
    c += GLOW * road * (.18 + .9 * smoothstep(.55, .85, b * .6 + a * .4)) * (.25 + sky);
    // Over a retirement that ran out: the drowned ground, and a bright line at the shore.
    vec2 uv = vec2(p.x * .5 + .5, p.y / u_deep + .5);
    vec2 off = max(abs(uv - .5) - .5, 0.) * vec2(2., u_deep);
    float edge = length(off);
    vec4 g = land(clamp(uv, 0., 1.));
    float under = edge > 0. ? 1. : -g.x;
    if (under < .5) {
      // Shallow water shows a little of the ground; deeper, it is only dark.
      c = mix(c * .8, vec3(.42, .2, .27), .7 * exp(-under * 55.));
      float shore = under / max(fwidth(g.x), 1e-5);
      c = mix(c, CORAL, (1. - smoothstep(.6, 1.9, shore)) * .85);
    }
    c = mix(c, HAZE * 1.05, smoothstep(3.2, 13., far));
    color = vec4(c, 1.); return;
  }
  vec4 g = land(v_uv);
  float up = v_at.y / u_tall;
  vec3 warm = vec3(1.2, .86, .6), cool = vec3(.33, .2, .36);
  vec3 low = vec3(.56, .5, .45), mid = vec3(.72, .77, .66), top = vec3(1., .96, .86);
  vec3 c = mix(mix(low, mid, smoothstep(0., 1.1, up)), top, smoothstep(1.4, 3.4, up));
  if (v_kind > .5 || u_side > .5) {
    // The cut sides: a fine rule at every half balance, a firm one at each whole.
    float w = fwidth(up);
    float k = abs(fract(up * 2. + .5) - .5) * .5, one = abs(up - 1.);
    float rule = 1. - smoothstep(w * .4, w * 1.4, k);
    float lit = v_uv.x < .001 ? .75 : v_uv.y > .999 ? .42 : .32;
    c *= mix(cool * 1.15, warm, lit * .55) * (.52 + .3 * clamp(up * .5, 0., 1.));
    c = mix(c, vec3(.92, .84, .76), rule * (one < .1 ? .75 : .2));
    c = mix(CORAL * .9, c, smoothstep(0., .05, up));
    color = vec4(c, 1.); return;
  }
  vec3 n = normalize(vec3(-g.y, 1.5, -g.z));
  float sun = max(0., dot(n, normalize(u_sun))) * g.w;
  float sky = .5 + .5 * n.y;
  float tone = clamp(sun * 1.35, 0., 1.);
  c *= cool * (.75 + .75 * sky) + warm * sun * 1.2;
  // Engraved: one line to a retiree, thicker in the shade and fine in the sun.
  float s = abs(fract(v_uv.x * (u_rows - 1.) + .5) - .5);
  float w = fwidth(v_uv.x * (u_rows - 1.));
  float wide = mix(.2, .07, tone);
  float line = (1. - smoothstep(wide, wide + w * 1.1, s)) * smoothstep(.75, .3, w);
  c = mix(c, tone > .4 ? c * .62 : c * 1.35 + vec3(.04, .02, .03), line * .62);
  // The level they all began at.
  float z = fwidth(up);
  c = mix(c, vec3(1., .95, .84), (1. - smoothstep(z * .5, z * 1.6, abs(up - 1.))) * .5 * smoothstep(.02, .06, v_uv.y));
  c = mix(c, CORAL, 1. - smoothstep(z * .2, z * 1.4, up));
  c = mix(c, HAZE * 1.1, smoothstep(2.4, 6., far) * .55);
  color = vec4(c, 1.);
}`;

export interface RangeLand {
  /** Take in new ground. */
  lay: (g: Ground) => void;
  draw: (w: number, h: number, cam: Camera, clock: number) => HTMLCanvasElement;
  close: () => void;
}

export function rangeLand(g: Ground, rows: number, tall: number): RangeLand | null {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext?.('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true }) as WebGL2RenderingContext | null;
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, text);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('range:', ...(gl.getAttachedShaders(program) ?? []).map((s) => gl.getShaderInfoLog(s)));
    return null;
  }
  gl.useProgram(program);
  const u = (name: string) => gl.getUniformLocation(program, name);

  const { nx, nz } = g;
  const at: number[] = [];
  const top: number[] = [];
  const side: number[] = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    at.push(i / (nx - 1), j / (nz - 1), 0);
    const k = j * nx + i;
    if (i < nx - 1 && j < nz - 1) top.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1);
  }
  const rim = [
    ...[0, 1].map((v) => Array.from({ length: nx }, (_, i) => [i / (nx - 1), v])),
    ...[0, 1].map((v) => Array.from({ length: nz }, (_, j) => [v, j / (nz - 1)])),
  ];
  for (const edge of rim) {
    const from = at.length / 3;
    for (const [x, y] of edge) at.push(x, y, 0, x, y, 1);
    for (let k = 0; k < edge.length - 1; k++) { const i = from + k * 2; side.push(i, i + 1, i + 2, i + 2, i + 1, i + 3); }
  }
  const sea = at.length / 3;
  for (const [x, z] of [[-50, -50], [50, -50], [-50, 50], [50, 50]]) at.push(x, z, 2);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(at), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array([...top, ...side, sea, sea + 1, sea + 2, sea + 2, sea + 1, sea + 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'a_at');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, nx, nz, 0, gl.RGBA, gl.FLOAT, g.data);
  gl.uniform1i(u('u_land'), 0);
  gl.uniform1f(u('u_deep'), DEEP);
  gl.uniform1f(u('u_tall'), tall);
  gl.uniform1f(u('u_rows'), rows);
  gl.uniform3f(u('u_sun'), ...SUN);
  gl.enable(gl.DEPTH_TEST);
  const [uView, uEye, uClock, uSide] = ['u_view', 'u_eye', 'u_clock', 'u_side'].map(u);

  return {
    lay: (next) => gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, nx, nz, gl.RGBA, gl.FLOAT, next.data),
    draw(w, h, cam, clock) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(uView, false, cam.matrix);
      gl.uniform3f(uEye, ...cam.eye);
      gl.uniform1f(uClock, clock);
      gl.uniform1f(uSide, 0);
      gl.drawElements(gl.TRIANGLES, top.length, gl.UNSIGNED_INT, 0);
      gl.uniform1f(uSide, 1);
      gl.drawElements(gl.TRIANGLES, side.length, gl.UNSIGNED_INT, top.length * 4);
      gl.uniform1f(uSide, 0);
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_INT, (top.length + side.length) * 4);
      return canvas;
    },
    close: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}
