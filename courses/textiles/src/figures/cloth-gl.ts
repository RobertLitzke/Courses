// The picture of a hanging cloth: its mesh from cloth-sim.ts lit by one soft
// lamp, up on the left, in front of an indigo wall that takes its shadow. The
// weave or the loops are drawn in the cloth's own thread coordinates, so they
// lean and open with it. WebGL 2 with no library; null where there is none.

import type { Cloth, Sheet } from './cloth-sim';
import { WALL } from './cloth-sim';

/** The drawing, in units: how wide a side of the cloth is, and where the middle of the pegs' line lies. */
export const VIEW = { w: 400, h: 392, side: 248, x: 200, y: 44, eye: 4.2, level: -0.62 } as const;
/** A point of the scene on the drawing. */
export function project(x: number, y: number, z: number): [number, number] {
  const k = VIEW.eye / (VIEW.eye - z);
  return [VIEW.x + VIEW.side * x * k, VIEW.y - VIEW.side * (VIEW.level + (y - VIEW.level) * k)];
}
/** And back, for a point `z` in front of the pegs. */
export function unproject(sx: number, sy: number, z: number): [number, number] {
  const k = VIEW.eye / (VIEW.eye - z);
  return [(sx - VIEW.x) / VIEW.side / k, VIEW.level + ((VIEW.y - sy) / VIEW.side - VIEW.level) / k];
}

const LAMP = (() => { const l = [-0.62, 0.55, 0.62]; const n = Math.hypot(...l); return l.map((x) => x / n); })();
/** Threads to a mesh: fewer and thicker than in real cloth, so that they can be seen. */
const THREADS = 1.95;

const COMMON = `#version 300 es
precision highp float; precision highp int;
const vec3 LAMP = vec3(${LAMP.map((x) => x.toFixed(5)).join(',')});
const vec3 ACROSS = normalize(cross(vec3(0., 1., 0.), LAMP));
const vec3 UP = cross(LAMP, ACROSS);
vec3 lampAt(vec3 p) { vec3 q = p - vec3(0., -.7, 0.); return vec3(dot(q, ACROSS), dot(q, UP), -dot(q, LAMP)) / 1.5 * .5 + .5; }
`;
const PLACE = `uniform vec2 view;
vec4 place(vec3 p) {
  float k = ${VIEW.eye.toFixed(2)} / (${VIEW.eye.toFixed(2)} - p.z);
  vec2 s = vec2(${VIEW.x}. + ${VIEW.side}. * p.x * k, ${VIEW.y}. - ${VIEW.side}. * (${VIEW.level} + (p.y - (${VIEW.level})) * k));
  return vec4(s.x / ${VIEW.w}. * 2. - 1., 1. - s.y / ${VIEW.h}. * 2., -p.z * .5, 1.);
}
`;
const SHADOW = `uniform highp sampler2DShadow lamp;
float lit(vec3 p, float wide, float slack, float turn) {
  vec3 q = lampAt(p); q.z -= slack;
  float sum = 0.;
  for (int i = 0; i < 12; i++) {
    float r = sqrt((float(i) + .5) / 12.) * wide, a = float(i) * 2.39996 + turn;
    sum += texture(lamp, vec3(q.xy + r * vec2(cos(a), sin(a)), q.z));
  }
  return sum / 12.;
}
`;

const CLOTH_VS = `${COMMON}${PLACE}
layout(location=0) in vec3 p; layout(location=1) in vec4 n; layout(location=2) in vec2 s; layout(location=3) in vec4 t;
out vec3 at; out vec4 nor; out vec2 size; out vec2 yarn; out vec2 flat_;
void main() { at = p; nor = n; size = s; yarn = t.xy; flat_ = t.zw; gl_Position = place(p); }`;

const CLOTH_FS = `${COMMON}${SHADOW}
in vec3 at; in vec4 nor; in vec2 size; in vec2 yarn; in vec2 flat_;
out vec4 color;
uniform float kind;
uniform vec3 warp, weft, one;
/** A yarn: how far across it (-1 to 1), how far along; its shade of round body and slanted plies. */
struct Hit { vec3 dye; vec2 tilt; float body; };
float plies(float along, float across, float fine) { return mix(1., .84 + .2 * smoothstep(.15, .6, abs(fract(along * 2.6 + across * .42) - .5) * 2.), fine); }
bool dyed(float i) { return mod(i, kind > 1.5 ? 12. : 16.) == 6.; }

Hit weave(vec2 q, float fine) {
  vec2 id = floor(q), f = fract(q) - .5;
  float over;
  float along;            // how far through its float, -1 to 1
  if (kind < .5) { over = mod(id.x + id.y, 2.); along = (over > .5 ? f.y : f.x) * 2.; }
  else {
    float m = mod(id.x + id.y, 4.);
    over = m < 2.5 ? 1. : 0.;
    along = over > .5 ? (m + f.y - 1.) / 1.5 : f.x * 2.;
  }
  bool up = over > .5;
  float across = (up ? f.x : f.y) * 2.;
  vec3 dye = up ? (dyed(id.x) ? one : warp) : (dyed(id.y) ? one : weft);
  float end = along * along * along * along;
  if (kind > .5 && !up) { dye *= .86; across *= 1.25; }
  float round_ = sqrt(max(0.02, 1. - across * across * .86));
  float body = (.34 + .66 * round_) * (1. - .42 * end) * plies(up ? q.y : q.x, across, fine);
  vec2 tilt = up ? vec2(across * .62, along * abs(along) * .5) : vec2(along * abs(along) * .5, across * .62);
  return Hit(dye, tilt, body);
}
Hit knit(vec2 q, float fine) {
  // q.y counts rows downward. The legs of each loop come up through the head of the loop below and lie over it.
  float row = floor(q.y), wide = .235 / max(.7, size.x) + .02;
  Hit best = Hit(warp * .16, vec2(0.), .5);
  float x = fract(q.x) - .5, side = x < 0. ? -1. : 1.;
  for (int k = 1; k >= -1; k--) {
    float r = row + float(k), up = r + 1. - q.y;      // 0 at the foot of the loop, 1 at its head
    if (up < -.32 || up > 1.12) continue;
    float mid = .085 + .30 * smoothstep(-.4, .95, up);
    float across = (abs(x) - mid) / wide;
    if (abs(across) > 1.) continue;
    float ends = smoothstep(-.32, -.05, up) * (1. - .55 * smoothstep(.6, 1.12, up));
    float body = (.36 + .64 * sqrt(1. - across * across * .9)) * (.45 + .55 * ends) * plies(up * .8, across * side, fine);
    best = Hit(dyed(r) ? one : warp, vec2(across * side * .62, (.5 - up) * .3), body);
  }
  return best;
}
// The back of a jersey: the heads of the loops, in rows of short waves.
Hit purl(vec2 q) {
  float y = q.y + .17 * cos(q.x * 6.2832), across = (fract(y) - .5) * 2.2;
  if (abs(across) > 1.) return Hit(warp * .3, vec2(0.), .5);
  return Hit(dyed(floor(y)) ? one : warp, vec2(0., across * .6), .35 + .6 * sqrt(1. - across * across * .9));
}
void main() {
  bool front = gl_FrontFacing;
  vec3 N = normalize(nor.xyz); if (!front) N = -N;
  vec2 q = yarn * vec2(kind > 1.5 ? 1. : ${THREADS}, kind > 1.5 ? 1.3 : ${THREADS}) + (kind > 1.5 ? vec2(.5, 0.) : vec2(0.));
  float px = max(length(dFdx(q)), length(dFdy(q)));
  float fine = 1. - smoothstep(.14, .30, px);
  float show = 1. - smoothstep(.45, .9, px);
  Hit h; 
  if (kind > 1.5) { if (front) h = knit(q, fine); else h = purl(q); } else h = weave(q, fine);
  if (!front) h.dye = kind > .5 && kind < 1.5 ? mix(weft, warp, .22) : h.dye * .93;
  // The directions of the two yarns on the surface, from how the thread count changes across the screen.
  vec3 px1 = dFdx(at), px2 = dFdy(at); vec2 q1 = dFdx(q), q2 = dFdy(q);
  vec3 A = normalize(px1 * q2.y - px2 * q1.y + 1e-9), B = normalize(px2 * q1.x - px1 * q2.x + 1e-9);
  float face = sign(q1.x * q2.y - q1.y * q2.x); A *= face; B *= face;
  vec3 M = normalize(N + (A * h.tilt.x + B * h.tilt.y) * show * .9);
  float body = mix(.8, h.body, show);
  vec3 eye = normalize(vec3(0., ${VIEW.level}, ${VIEW.eye.toFixed(2)}) - at);
  float turn = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) * 6.283;
  float sun = lit(at + N * .012, .011, .006, turn);
  float raw = dot(N, LAMP);
  float day = max(0., mix(raw, dot(M, LAMP), .6));
  float edge = max(max(abs(flat_.x) - .488, -flat_.y - .988), 0.) / .012;
  float hollow = nor.w;
  vec3 c = h.dye * h.dye;                                   // to light
  vec3 light = vec3(1.0, .95, .86) * day * sun * 2.05;
  light += vec3(.20, .24, .42) * (.6 + .4 * N.y) * hollow;   // the room
  light += vec3(.25, .27, .40) * pow(max(0., dot(N, normalize(vec3(.9, .1, .35)))), 2.) * .55 * hollow;
  // Light that comes through the cloth, stronger where it is a single thin layer turned from the lamp.
  light += vec3(1., .78, .55) * max(0., -raw) * .5 * (kind > .5 && kind < 1.5 ? .35 : 1.);
  c *= light * body;
  c += (h.dye * .5 + .12) * pow(1. - max(0., dot(N, eye)), 3.) * .22 * (.35 + .65 * sun);
  c += vec3(1., .96, .9) * pow(max(0., dot(M, normalize(LAMP + eye))), 22.) * .05 * sun * show;
  c *= 1. - .3 * edge;
  c = c * (1. + c * .12) / (1. + c * .42);
  color = vec4(sqrt(max(c, 0.)), 1.);
}`;

const WALL_VS = `${COMMON}${PLACE}
out vec3 at; out vec2 scr;
void main() {
  vec2 s = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; scr = s;
  float k = ${VIEW.eye.toFixed(2)} / (${VIEW.eye.toFixed(2)} - (${WALL}));
  at = vec3(s.x * ${VIEW.w / 2}. / ${VIEW.side}. / k, ${VIEW.level} + ((${VIEW.y}. - (1. - s.y) * ${VIEW.h / 2}.) / ${VIEW.side}. - (${VIEW.level})) / k, ${WALL});
  gl_Position = vec4(s, .99, 1.);
}`;
const WALL_FS = `${COMMON}${SHADOW}
in vec3 at; in vec2 scr; out vec4 color;
uniform vec3 top, low;
void main() {
  float turn = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) * 6.283;
  vec3 c = mix(low, top, scr.y * .5 + .5);
  float pool = exp(-dot((at.xy - vec2(-.12, -.38)) * vec2(.8, .9), (at.xy - vec2(-.12, -.38)) * vec2(.8, .9)) * 1.9);
  float sun = lit(at, .05, .004, turn);
  c += vec3(.25, .31, .50) * pool * (.12 + .5 * sun) * .72;
  c *= .62 + .38 * mix(sun, 1., .1);
  color = vec4(c, 1.);
}`;
const DEPTH_VS = `${COMMON}layout(location=0) in vec3 p; void main() { gl_Position = vec4(lampAt(p) * 2. - 1., 1.); }`;
const DEPTH_FS = `#version 300 es
precision mediump float; void main() {}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
export interface Dyes { warp: string; weft: string; one: string }

export interface Painter {
  draw: (w: number, h: number, sheet: Sheet, cloth: Cloth, dyes: Dyes) => HTMLCanvasElement;
  close: () => void;
}

export function painter(ground: readonly [string, string]): Painter | null {
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
  const gl = (canvas?.getContext?.('webgl2', { alpha: false, antialias: true }) ?? null) as WebGL2RenderingContext | null;
  if (!canvas || !gl) return null;
  const build = (vs: string, fs: string) => {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (gl.getProgramParameter(p, gl.LINK_STATUS)) return p;
    console.warn('cloth:', ...(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)), gl.getProgramInfoLog(p));
    return null;
  };
  const [cloth, wall, depth] = [build(CLOTH_VS, CLOTH_FS), build(WALL_VS, WALL_FS), build(DEPTH_VS, DEPTH_FS)];
  if (!cloth || !wall || !depth) return null;

  const SIZE = 640;
  const map = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, map);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SIZE, SIZE);
  for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]] as const) gl.texParameteri(gl.TEXTURE_2D, k, x);
  const target = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
  gl.drawBuffers([gl.NONE]);
  gl.enable(gl.DEPTH_TEST);
  gl.frontFace(gl.CW);

  const [moving, fixed, faces] = [gl.createBuffer(), gl.createBuffer(), gl.createBuffer()];
  let known: Sheet | null = null;
  let live = new Float32Array(0);
  const learn = (s: Sheet) => {
    known = s;
    live = new Float32Array(s.count * 9);
    const still = new Float32Array(s.count * 4);
    for (let k = 0; k < s.count; k++) still.set([s.thread[2 * k], s.thread[2 * k + 1], s.flat[2 * k], s.flat[2 * k + 1]], 4 * k);
    gl.bindBuffer(gl.ARRAY_BUFFER, fixed);
    gl.bufferData(gl.ARRAY_BUFFER, still, gl.STATIC_DRAW);
    gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.tri, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, moving);
    gl.bufferData(gl.ARRAY_BUFFER, live.byteLength, gl.DYNAMIC_DRAW);
    for (const [i, n, at] of [[0, 3, 0], [1, 4, 3], [2, 2, 7]]) gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, at * 4);
    for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
  };
  const at = (p: WebGLProgram, name: string) => gl.getUniformLocation(p, name);

  return {
    draw(w, h, sheet, kind, dyes) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (sheet !== known) learn(sheet);
      relief(sheet, live);
      gl.bindBuffer(gl.ARRAY_BUFFER, moving);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, live);

      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.viewport(0, 0, SIZE, SIZE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(depth);
      gl.drawElements(gl.TRIANGLES, sheet.tri.length, gl.UNSIGNED_SHORT, 0);

      gl.bindTexture(gl.TEXTURE_2D, map);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      gl.useProgram(wall);
      gl.uniform3fv(at(wall, 'top'), rgb(ground[0]));
      gl.uniform3fv(at(wall, 'low'), rgb(ground[1]));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.useProgram(cloth);
      gl.uniform1f(at(cloth, 'kind'), kind === 'plain' ? 0 : kind === 'denim' ? 1 : 2);
      for (const n of ['warp', 'weft', 'one'] as const) gl.uniform3fv(at(cloth, n), rgb(dyes[n]));
      gl.drawElements(gl.TRIANGLES, sheet.tri.length, gl.UNSIGNED_SHORT, 0);
      return canvas;
    },
    close: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}

/** What the lamp needs at every point: place, facing, how deep it lies in a fold, and how far its meshes are drawn out. Nine numbers a point. */
export function relief(s: Sheet, out: Float32Array): void {
  const { at, tri, count } = s;
  const n = count * 9;
  out.fill(0, 0, n);
  for (let t = 0; t < tri.length; t += 3) {
    const [a, b, c] = [3 * tri[t], 3 * tri[t + 1], 3 * tri[t + 2]];
    const ux = at[b] - at[a], uy = at[b + 1] - at[a + 1], uz = at[b + 2] - at[a + 2];
    const vx = at[c] - at[a], vy = at[c + 1] - at[a + 1], vz = at[c + 2] - at[a + 2];
    // Facing the viewer when hung flat, whichever way round the corners run.
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const p of [a, b, c]) { out[3 * p + 3] -= x; out[3 * p + 4] -= y; out[3 * p + 5] -= z; }
  }
  for (let k = 0; k < count; k++) {
    const o = 9 * k;
    out[o] = at[3 * k]; out[o + 1] = at[3 * k + 1]; out[o + 2] = at[3 * k + 2];
    const l = Math.hypot(out[o + 3], out[o + 4], out[o + 5]) || 1;
    out[o + 3] /= l; out[o + 4] /= l; out[o + 5] /= l;
    out[o + 6] = Math.max(0.35, Math.min(1, 0.72 + at[3 * k + 2] * 2.2));
    for (let c = 0; c < 2; c++) {
      const b = 3 * s.next[2 * k + c];
      out[o + 7 + c] = b < 0 ? 1 : Math.hypot(at[b] - at[3 * k], at[b + 1] - at[3 * k + 1], at[b + 2] - at[3 * k + 2]) / s.mesh;
    }
  }
}
