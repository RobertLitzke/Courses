// The painter of amp-relief.ts: quads already placed on the screen, sorted from
// the back and drawn see-through with WebGL 2, no library. Where there is no
// WebGL the same quads are filled flat on the stage's own canvas.

import { fade, mix } from '../../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../../models/diagram-art/src/stage';
import { volt } from './look';

/** What a quad is made of; `u`, `v` and `extra` mean something else to each. */
export const KIND = {
  /** One color. u: -1 to 1 across, for a soft edge. */
  plain: 0,
  /** The board: u, v its own plan units. */
  board: 1,
  /** A wall of light under a wire: v the volts at this height, extra the wire's volts. Its color is that of each height. */
  wall: 2,
  /** The wire along the top: u -1 to 1 across. */
  wire: 3,
  /** A mark of current: u 0 at its tail to 1 at its head, v across. */
  mark: 4,
  /** Light the wires throw on the board: u across. */
  spill: 5,
  /** The fall through the transistor: u across, v along it in plan units, extra how strong. */
  fall: 6,
} as const;

/** One corner: place on the stage (0 to 1, y down), nearness w, then u and v, and an `extra` of its own where the quad's will not do. */
export type Corner = readonly [x: number, y: number, w: number, u: number, v: number, extra?: number];

const SIZE = 11; // x y w, r g b a, u v, kind, extra
const MOST = 4000;

/** A pile of quads, kept from frame to frame so that nothing is allocated while it moves. */
export class Quads {
  data = new Float32Array(MOST * 4 * SIZE);
  depth = new Float32Array(MOST);
  count = 0;
  add(depth: number, kind: number, color: readonly [number, number, number, number], extra: number, corners: readonly [Corner, Corner, Corner, Corner]): void {
    if (this.count >= MOST) return;
    let k = this.count * 4 * SIZE;
    for (const [x, y, w, u, v, own] of corners) {
      this.data.set([x, y, w, color[0], color[1], color[2], color[3], u, v, kind, own ?? extra], k);
      k += SIZE;
    }
    this.depth[this.count++] = depth;
  }
  /** The quads from the farthest to the nearest. */
  order(): number[] {
    return Array.from({ length: this.count }, (_, i) => i).sort((a, b) => this.depth[b] - this.depth[a]);
  }
}

const VERT = `#version 300 es
in vec3 a_at; in vec4 a_color; in vec4 a_more;
out vec4 v_color; out vec2 v_uv; flat out int v_kind; out float v_extra;
void main() {
  v_color = a_color; v_uv = a_more.xy; v_kind = int(a_more.z + .5); v_extra = a_more.w;
  gl_Position = vec4((a_at.x * 2. - 1.) * a_at.z, (1. - a_at.y * 2.) * a_at.z, 0., a_at.z);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec4 v_color; in vec2 v_uv; flat in int v_kind; in float v_extra;
uniform vec3 u_low, u_mid, u_high; uniform float u_clock; uniform vec4 u_edge; uniform vec3 u_near, u_far;
out vec4 color;
vec3 tint(float volts) {
  float t = clamp(volts / 9., 0., 1.);
  return t < .5 ? mix(u_low, u_mid, t * 2.) : mix(u_mid, u_high, t * 2. - 1.);
}
float line(float x, float wide) { float d = abs(fract(x + .5) - .5) / max(fwidth(x), 1e-5); return 1. - smoothstep(wide, wide + 1., d); }
void light(vec3 c, float a) { color = vec4(c * a, 0.); }
void solid(vec3 c, float a) { color = vec4(c * a, a); }
void main() {
  vec2 uv = v_uv; float a = v_color.a;
  if (v_kind == 1) {
    vec2 mid = (u_edge.xy + u_edge.zw) * .5;
    vec3 c = mix(u_far, u_near, clamp((uv.y - u_edge.y) / (u_edge.w - u_edge.y), 0., 1.));
    c *= 1. - .3 * smoothstep(.8, 2.9, length((uv - mid) * vec2(.8, 1.1)));
    // The weave of the board under its lacquer, and a printed grid, half a unit to a square.
    vec2 w = uv * 34.; c *= .97 + .05 * sin(w.x) * sin(w.y);
    c += vec3(.5, .9, .7) * .055 * max(line(uv.x * 2., .1), line(uv.y * 2., .1));
    // Four plated holes.
    vec2 q = min(uv - u_edge.xy, u_edge.zw - uv) - .2;
    float r = length(q), px = fwidth(r);
    c = mix(c, vec3(.76, .55, .33) * (.8 + .35 * q.y / .1), 1. - smoothstep(.105 - px, .105 + px, r));
    c = mix(c, vec3(.01, .05, .04), 1. - smoothstep(.06 - px, .06 + px, r));
    color = vec4(c * a, a); return;
  }
  if (v_kind == 2) {
    if (v_extra > 50.) a *= exp(-uv.y * .8); // a reflection, dying away with depth
    float under = v_extra - uv.y;
    vec3 c = tint(uv.y);
    if (under < 0.) { light(tint(v_extra), a * .5 * exp(under * 5.5)); return; }
    float glow = exp(-under * 1.5);
    float body = (.2 + .1 * exp(-under * .35) + .36 * glow) * a;
    float ring = line(uv.y, .35) * step(.3, uv.y) * step(.12, under) * .4 * a * a;
    vec3 shade = c * v_color.r * (.74 + .7 * glow);
    color = vec4(shade * body * 1.12 + c * ring, body + ring * .4); return;
  }
  if (v_kind == 3) {
    float x = abs(uv.x), px = fwidth(uv.x);
    vec3 c = mix(v_color.rgb * 1.08 + .1 * (1. - x), v_color.rgb * .3, smoothstep(.68 - px, .68 + px, x));
    solid(c, a * (1. - smoothstep(1. - px * 1.4, 1., x))); return;
  }
  if (v_kind == 4) {
    float x = uv.x, y = abs(uv.y);
    vec2 h = vec2((x - .8) * v_extra, uv.y);
    float head = exp(-dot(h, h) * 5.5);
    float tail = smoothstep(0., .8, x) * step(x, .8) * exp(-y * y * 26.);
    vec3 c = mix(v_color.rgb, vec3(1., .98, .88), smoothstep(.45, .85, head));
    float k = (head + tail * .6) * a;
    color = vec4(c * k, k * .75); return;
  }
  if (v_kind == 5) { light(v_color.rgb, a * exp(-uv.x * uv.x * 4.5) * (1. - smoothstep(.75, 1., abs(uv.x)))); return; }
  if (v_kind == 6) {
    float x = uv.x, streak = .55 + .45 * sin(uv.y * 26. - u_clock * 9. + sin(x * 9.) * 1.6) * sin(uv.y * 11. - u_clock * 6. + x * 5.);
    float core = exp(-x * x * 5.) * (1. - smoothstep(.8, 1., abs(x)));
    vec3 c = mix(v_color.rgb, vec3(1., .96, .8), core * streak * .8);
    float k = core * (.35 + .75 * streak) * v_extra * a;
    color = vec4(c * k, k * .4); return;
  }
  solid(v_color.rgb, a * (1. - smoothstep(1. - fwidth(uv.x) * 1.4, 1., abs(uv.x))));
}`;

export interface ReliefPainter {
  draw: (w: number, h: number, quads: Quads, clock: number) => HTMLCanvasElement;
  close: () => void;
}

const rgb = (hex: string) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255) as [number, number, number];

/** `volts`: the lit colors of 0, half and full supply. `ground`: the board far and near. `edge`: its corners, plan units. */
export function reliefPainter(o: { volts: readonly [string, string, string]; ground: readonly [string, string]; edge: readonly [number, number, number, number] }): ReliefPainter | null {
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
    console.warn('relief:', ...(gl.getAttachedShaders(program) ?? []).map((s) => gl.getShaderInfoLog(s)));
    return null;
  }
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, name);
  o.volts.forEach((c, i) => gl.uniform3f(at(['u_low', 'u_mid', 'u_high'][i]), ...rgb(c)));
  o.ground.forEach((c, i) => gl.uniform3f(at(['u_far', 'u_near'][i]), ...rgb(c)));
  gl.uniform4f(at('u_edge'), ...o.edge);
  const clockAt = at('u_clock');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, MOST * 4 * SIZE * 4, gl.DYNAMIC_DRAW);
  for (const [name, n, off] of [['a_at', 3, 0], ['a_color', 4, 3], ['a_more', 4, 7]] as const) {
    const loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, n, gl.FLOAT, false, SIZE * 4, off * 4);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  const index = new Uint16Array(MOST * 6);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    draw(w, h, quads, clock) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(clockAt, clock);
      let n = 0;
      for (const q of quads.order()) for (const c of [0, 1, 2, 2, 1, 3]) index[n++] = q * 4 + c;
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, quads.data.subarray(0, quads.count * 4 * SIZE));
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index.subarray(0, n), gl.DYNAMIC_DRAW);
      gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0);
      return canvas;
    },
    close: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}

/** The same quads without WebGL, on a stage `w` by `h`. */
export function plainly(c: Ctx, w: number, h: number, quads: Quads): void {
  const d = quads.data;
  for (const q of quads.order()) {
    const k = q * 4 * SIZE;
    const kind = d[k + 9];
    if (kind === KIND.spill || kind === KIND.mark && d[k + 6] < 0.3) continue;
    if (kind === KIND.mark) {
      // The head alone, a dot: four fifths of the way along the quad.
      const at = (j: number) => ((d[k + j] + d[k + 2 * SIZE + j]) * 0.2 + (d[k + SIZE + j] + d[k + 3 * SIZE + j]) * 0.8) / 2;
      c.fillStyle = '#ffe9a6';
      c.beginPath(); c.arc(at(0) * w, at(1) * h, 2.2, 0, 7); c.fill();
      continue;
    }
    const own = `rgba(${[3, 4, 5].map((j) => Math.round(Math.min(1, d[k + j]) * 255)).join(',')},${d[k + 6].toFixed(2)})`;
    c.fillStyle = kind === KIND.board ? mix('#124b38', '#0a2c22', 0.4) : kind === KIND.wall ? volt((d[k + 8] + d[k + 2 * SIZE + 8]) / 2, 9, true).replace(/[\d.]+\)$/, '0.4)') : kind === KIND.fall ? fade('#ffdf72', Math.min(0.5, 0.35 * d[k + 10])) : own;
    c.beginPath();
    for (const j of [0, 1, 3, 2]) c.lineTo(d[k + j * SIZE] * w, d[k + j * SIZE + 1] * h);
    c.fill();
  }
}
