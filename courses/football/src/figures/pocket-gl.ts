// A football field at night, lit by four towers, with its players: WebGL with
// no library. Each player's pieces (pocket-body.ts) are one mesh drawn many
// times, once for each tower's shadow on the grass and once for himself.

import type { FigureContext } from 'didactics/figure';
import { MEN, TO_GAIN } from './pocket-sim';
import { NUMBERS, PIECE } from './pocket-body';
import { matrixOf, type View } from './pocket-view';

export const TOWERS = [[-19, 100, 37], [19, 100, 37], [-46, -34, 34], [46, -34, 34]] as const;
/** The grass the open-ground picture covers: x from, x to, y from, y to, and its cells. */
export const PATCH = { x0: -26.67, x1: 26.67, y0: 0, y1: 42, w: 54, h: 42 } as const;

export interface Stadium {
  /** Draw `w` by `h` device pixels; the canvas to copy from. `open` is how strongly the open grass shows. */
  draw: (w: number, h: number, v: View, pieces: Float32Array, count: number, open: number) => HTMLCanvasElement;
  /** Yards of room in each cell of PATCH. */
  room: (yards: Float32Array) => void;
}

const LIGHTS = TOWERS.map((t) => `vec3(${t.map((n) => n.toFixed(1)).join(',')})`).join(',');

const BODY_V = `#version 300 es
precision highp float;
layout(location=0) in vec4 a_n; // a point of a unit ball (width, depth, length) and which end it belongs to
layout(location=1) in vec4 a_a; layout(location=2) in vec4 a_b; layout(location=3) in vec4 a_side; layout(location=4) in vec4 a_color;
uniform mat4 u_view; uniform vec4 u_from; // a tower to cast shadows from
out vec3 v_at; out vec3 v_n; out vec3 v_loc; flat out vec4 v_color;
void main() {
  vec3 axis = a_b.xyz - a_a.xyz; float len = length(axis);
  vec3 w = len > .001 ? axis / len : vec3(0., 0., 1.);
  vec3 u = normalize(a_side.xyz - w * dot(a_side.xyz, w));
  vec3 v = cross(w, u);
  float r = mix(a_a.w, a_b.w, a_n.w);
  vec3 p = mix(a_a.xyz, a_b.xyz, a_n.w) + r * (u * a_n.x + v * a_n.y * a_side.w + w * a_n.z);
  v_n = normalize(u * a_n.x + v * a_n.y / a_side.w + w * a_n.z);
  v_loc = vec3(a_n.x, a_n.y, a_n.z);
  if (len > .2) v_loc.z = (a_n.w * len + a_n.z * r) / len;
  v_at = p; v_color = a_color;
  if (u_from.w > .5) p = u_from.xyz + (p - u_from.xyz) * u_from.z / (u_from.z - min(p.z, u_from.z - 1.));
  gl_Position = u_view * vec4(p, 1.);
}`;

const BODY_F = `#version 300 es
precision highp float;
in vec3 v_at; in vec3 v_n; in vec3 v_loc; flat in vec4 v_color;
uniform vec3 u_eye; uniform vec4 u_from; uniform sampler2D u_numbers;
out vec4 color;
const vec3 TOWER[4] = vec3[4](${LIGHTS});
void main() {
  if (u_from.w > .5) { color = vec4(.02, .035, .06, mix(.27, .1, clamp(v_at.z / 1.9, 0., 1.))); return; }
  vec3 c = v_color.rgb; float kind = v_color.a; float shine = .06, tight = 12.;
  if (kind >= 1. && kind < 2.) {
    // The number, front and back.
    float man = floor((kind - 1.) * 100.);
    float s = (v_loc.y < 0. ? v_loc.x : -v_loc.x) / .62 * .5 + .5, t = (v_loc.z - .3) / .62;
    if (abs(v_loc.y) > .35 && s > 0. && s < 1. && t > 0. && t < 1.) {
      float ink = texture(u_numbers, vec2((man + s) / 22., 1. - t)).r;
      c = mix(c, vec3(.95), ink);
    }
  } else if (kind == 2.) {
    shine = .75; tight = 46.;
    float front = v_loc.y;
    if (front > .48 && v_loc.z < .34 && v_loc.z > -.75) {
      float bar = smoothstep(.55, .75, abs(fract(v_loc.z * 2.7 + .1) - .5) * 2.);
      c = mix(vec3(.05, .045, .06), vec3(.62, .64, .7), bar * .8); shine = .2;
    } else if (abs(v_loc.x) < .16) c = mix(c, v_color.b > v_color.r ? vec3(.15, .3, .68) : vec3(.95), .92);
  } else if (kind == 4.) { shine = .25; if (abs(v_loc.y) > .0 && abs(abs(v_loc.z - .5) - .75) < .1) c = vec3(.95); }
  vec3 n = normalize(v_n), eye = normalize(u_eye - v_at);
  vec3 lit = vec3(.17, .2, .29) + vec3(.05, .09, .05) * max(0., -n.z);
  vec3 gloss = vec3(0.);
  for (int i = 0; i < 4; i++) {
    vec3 l = normalize(TOWER[i] - v_at);
    float k = max(0., dot(n, l) * .86 + .14);
    lit += vec3(1., .97, .9) * k * .47;
    gloss += vec3(1., .98, .93) * pow(max(0., dot(n, normalize(l + eye))), tight) * shine;
  }
  // A cold edge from the stands behind, so a man stands clear of the man behind him.
  float rim = pow(1. - max(0., dot(n, eye)), 3.);
  c = c * lit + gloss + vec3(.35, .45, .7) * rim * .28;
  float low = smoothstep(0., .5, v_at.z); c *= mix(.72, 1., low);
  float far = length(u_eye - v_at);
  c = mix(c, vec3(.2, .26, .38), smoothstep(14., 90., far) * .28 * step(u_eye.z, 20.));
  color = vec4(c, 1.);
}`;

const LAND_V = `#version 300 es
precision highp float;
layout(location=0) in vec3 a_at; layout(location=1) in vec3 a_kind;
uniform mat4 u_view; out vec3 v_at; out vec3 v_kind;
void main() { v_at = a_at; v_kind = a_kind; gl_Position = u_view * vec4(a_at, 1.); }`;

const LAND_F = `#version 300 es
precision highp float;
in vec3 v_at; in vec3 v_kind; // kind (0 grass, 1 stands, 2 wall), then a place along and up the stands
uniform vec3 u_eye; uniform float u_open; uniform sampler2D u_room, u_numerals;
out vec4 color;
const vec3 TOWER[4] = vec3[4](${LIGHTS});
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float stripe(float d, float half_, float w) { return clamp((half_ - abs(d)) / w + .5, 0., 1.) * min(1., half_ * 2. / w + .15); }
void main() {
  float far = length(u_eye - v_at);
  if (v_kind.x > .5) {
    vec2 p = v_kind.yz;
    if (v_kind.x > 1.5) { float glow = smoothstep(.3, .75, p.y) * smoothstep(1., .8, p.y); color = vec4(mix(vec3(.035, .045, .08), vec3(.24, .34, .62), glow * .45), 1.); return; }
    vec2 cell = vec2(p.x * 1.5, p.y * 1.25); float w = max(fwidth(cell.x), fwidth(cell.y));
    vec2 id = floor(cell); vec2 q = fract(cell) - .5;
    float seat = hash(id), face = 1. - smoothstep(.2, .45, length(q));
    vec3 shirt = mix(vec3(.16, .23, .44), vec3(.5, .5, .56), step(.62, seat)); shirt = mix(shirt, vec3(.48, .2, .2), step(.88, seat));
    vec3 crowd = mix(vec3(.05, .06, .11), shirt * (.5 + .5 * hash(id + 7.)), face * .75 * (1. - smoothstep(.5, 2., w)) + .32 * smoothstep(.5, 2., w));
    crowd *= 1. - .75 * step(.955, fract(p.x / 14.));
    crowd *= mix(1.7, .5, smoothstep(0., 46., p.y));
    color = vec4(mix(crowd, vec3(.14, .18, .3), .3), 1.); return;
  }
  vec2 g = v_at.xy; vec2 fw = max(fwidth(g), vec2(.0005));
  float fine = 1. - smoothstep(.08, .5, max(fw.x, fw.y));
  float blade = noise(g * vec2(26., 9.)) * .6 + noise(g * vec2(60., 24.)) * .4;
  float patch_ = noise(g * .35) * .6 + noise(g * 1.3) * .4;
  float mow = smoothstep(-.02, .02, sin(g.y * 3.14159 / 5. + .0001));
  vec3 grass = mix(vec3(.135, .285, .165), vec3(.17, .345, .19), mow);
  grass *= .86 + .2 * patch_ + (blade - .5) * .42 * fine;
  bool inside = abs(g.x) < 26.67 && g.y > -60. && g.y < 70.;
  if (!inside) grass = mix(grass, vec3(.11, .15, .16), .55);
  float chalk = 0.;
  if (inside) {
    float y5 = abs(fract(g.y / 5. + .5) - .5) * 5.;
    if (g.y < 60.5) chalk = max(chalk, stripe(y5, .06, fw.y));
    float y1 = abs(fract(g.y + .5) - .5);
    float hashes = max(max(stripe(abs(g.x) - 3.08, .33, fw.x), stripe(abs(g.x) - 26., .33, fw.x)), stripe(abs(g.x) - 20., .0, fw.x));
    if (g.y < 60.5) chalk = max(chalk, hashes * stripe(y1, .055, fw.y));
    // Numerals nine yards in from each side, read from that side.
    float ten = floor(g.y / 10. + .5) * 10.;
    vec2 q = vec2((g.y - ten) / 4.2, (abs(g.x) - 15.6) / 2.); // the ball is on the offense's 40
    q.x *= sign(g.x);
    if (abs(q.x) < .5 && q.y > 0. && q.y < 1. && ten > -40. && ten < 60.) {
      float yard = 40. + ten; yard = yard > 50. ? 100. - yard : yard;
      chalk = max(chalk, textureLod(u_numerals, vec2((yard / 10. - 1. + q.x + .5) / 5., q.y), log2(max(1., max(fw.x, fw.y) * 38.))).r * .8);
    }
  }
  chalk = max(chalk, max(stripe(abs(g.x) - 27.2, .5, fw.x) * step(-60., g.y) * step(g.y, 70.), 0.));
  grass = mix(grass, vec3(.86, .9, .88), chalk * .82);
  if (inside) {
    float room = texture(u_room, vec2((g.x + 26.67) / 53.34, g.y / 42.)).r * 12.;
    float open = smoothstep(2.2, 5.2, room) * u_open * step(.2, g.y) * smoothstep(42., 34., g.y);
    float edge = smoothstep(2.6, 3.0, room) * smoothstep(3.6, 3.1, room) * u_open * step(.2, g.y) * smoothstep(42., 34., g.y);
    grass = mix(grass, vec3(.95, .87, .44), open * .62 + edge * .22);
    grass = mix(grass, vec3(1., .88, .29), stripe(g.y - ${TO_GAIN.toFixed(1)}, .13, fw.y) * .95);
    grass = mix(grass, vec3(.35, .63, 1.), stripe(g.y, .1, fw.y) * .65);
  }
  float lit = .22;
  for (int i = 0; i < 4; i++) { vec3 l = TOWER[i] - v_at; float d = length(l); lit += .52 * (.35 + .65 * l.z / d) * 11000. / (d * d + 6500.); }
  // Damp grass takes the light of the towers beyond it.
  vec3 look = normalize(v_at - u_eye); float sheen = 0.;
  for (int i = 0; i < 2; i++) { vec3 l = normalize(TOWER[i] - v_at); sheen += pow(max(0., dot(reflect(look, vec3(0., 0., 1.)), l)), 10.); }
  vec3 c = grass * lit + vec3(.55, .6, .5) * sheen * .16 * (.6 + .8 * blade * fine);
  c = mix(c, vec3(.2, .27, .36), smoothstep(25., 130., far) * .5 * step(u_eye.z, 20.));
  color = vec4(c, 1.);
}`;

/** The stands and the field, as triangles: position, and kind, along, up. */
function ground(): Float32Array {
  const out: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => out.push(...a, ...b, ...c, ...a, ...c, ...d);
  quad([-90, -110, 0, 0, 0, 0], [90, -110, 0, 0, 0, 0], [90, 130, 0, 0, 0, 0], [-90, 130, 0, 0, 0, 0]);
  const ring = (x: number, y0: number, y1: number, cut: number) => [[-x + cut, y1], [x - cut, y1], [x, y1 - cut], [x, y0 + cut], [x - cut, y0], [-x + cut, y0], [-x, y0 + cut], [-x, y1 - cut]];
  const [inner, outer] = [ring(37, -66, 80, 12), ring(82, -112, 126, 40)];
  let run = 0;
  for (let i = 0; i < 8; i++) {
    const [p, q, s, r] = [inner[i], inner[(i + 1) % 8], outer[(i + 1) % 8], outer[i]];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const wide = Math.hypot(s[0] - r[0], s[1] - r[1]);
    quad([...p, 0, 2, run, 0], [...q, 0, 2, run + long, 0], [...q, 1.7, 2, run + long, 1], [...p, 1.7, 2, run, 1]);
    quad([...p, 1.7, 1, run, 0], [...q, 1.7, 1, run + long, 0], [...s, 29, 1, run + (long + wide) / 2, 52], [...r, 29, 1, run - (wide - long) / 2, 52]);
    run += long;
  }
  return new Float32Array(out);
}

/** A unit ball in two halves, so it can be drawn out into a capsule. */
function ball(): { at: Float32Array; index: Uint16Array } {
  const [around, rows] = [16, 5];
  const at: number[] = [];
  const index: number[] = [];
  for (let j = 0; j < rows * 2; j++) {
    const end = j < rows ? 0 : 1;
    const a = end ? ((j - rows) / (rows - 1)) * (Math.PI / 2) : (j / (rows - 1) - 1) * (Math.PI / 2);
    for (let i = 0; i <= around; i++) at.push(Math.cos((i / around) * Math.PI * 2) * Math.cos(a), Math.sin((i / around) * Math.PI * 2) * Math.cos(a), Math.sin(a), end);
  }
  const n = around + 1;
  for (let j = 0; j < rows * 2 - 1; j++) for (let i = 0; i < around; i++) { const k = j * n + i; index.push(k, k + 1, k + n, k + 1, k + n + 1, k + n); }
  return { at: new Float32Array(at), index: new Uint16Array(index) };
}

function sheetOf(texts: readonly string[], w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w * texts.length;
  c.height = h;
  const x = c.getContext('2d')!;
  x.fillStyle = '#000';
  x.fillRect(0, 0, c.width, h);
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = `800 ${Math.round(h * 0.98)}px "Arial Narrow", Impact, Arial, sans-serif`;
  texts.forEach((t, i) => { x.save(); x.translate((i + 0.5) * w, h * 0.54); const wide = x.measureText(t).width; x.scale(Math.min(1.1, (w * 0.92) / wide), 1); x.fillText(t, 0, 0); x.restore(); });
  return c;
}

/** The stadium, or null where the page has no WebGL 2. */
export function stadium(ctx: FigureContext): Stadium | null {
  const canvas = document.createElement('canvas');
  const gl = (canvas.getContext?.('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, stencil: true }) ?? null) as WebGL2RenderingContext | null;
  if (!gl) return null;
  const make = (vert: string, frag: string) => {
    const p = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn('pocket:', gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p);
    const known = new Map<string, WebGLUniformLocation | null>();
    return { p, at: (name: string) => { if (!known.has(name)) known.set(name, gl.getUniformLocation(p, name)); return known.get(name)!; } };
  };
  const [body, land] = [make(BODY_V, BODY_F), make(LAND_V, LAND_F)];
  if (![body, land].every((x) => gl.getProgramParameter(x.p, gl.LINK_STATUS))) return null;

  const fill = (data: Float32Array, slots: readonly (readonly [number, number, number])[], bytes: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const [loc, n, off] of slots) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, bytes, off); }
  };
  const landArray = gl.createVertexArray();
  gl.bindVertexArray(landArray);
  const field = ground();
  fill(field, [[0, 3, 0], [1, 3, 12]], 24);
  const bodyArray = gl.createVertexArray();
  gl.bindVertexArray(bodyArray);
  const mesh = ball();
  fill(mesh.at, [[0, 4, 0]], 16);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW);
  const parts = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, parts);
  for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, PIECE * 4, i * 16); gl.vertexAttribDivisor(i + 1, 1); }

  const texture = (unit: number, wrap: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
  };
  for (const [unit, sheet] of [[0, sheetOf(MEN.map((id) => String(NUMBERS[id])), 64, 64)], [1, sheetOf(['1 0', '2 0', '3 0', '4 0', '5 0'], 160, 96)]] as const) {
    texture(unit, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  texture(2, gl.CLAMP_TO_EDGE);
  const cells = new Uint8Array(PATCH.w * PATCH.h);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const send = () => { gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, PATCH.w, PATCH.h, 0, gl.RED, gl.UNSIGNED_BYTE, cells); };
  send();
  ctx.closed.addEventListener('abort', () => gl.getExtension('WEBGL_lose_context')?.loseContext(), { once: true });

  return {
    room(yards) { for (let i = 0; i < cells.length; i++) cells[i] = Math.min(255, (yards[i] / 12) * 255); send(); },
    draw(w, h, v, pieces, count, open) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.disable(gl.STENCIL_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      const m = matrixOf(v);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(land.p);
      gl.uniformMatrix4fv(land.at('u_view'), false, m);
      gl.uniform3f(land.at('u_eye'), ...(v.eye as [number, number, number]));
      gl.uniform1f(land.at('u_open'), open);
      gl.uniform1i(land.at('u_numerals'), 1);
      gl.uniform1i(land.at('u_room'), 2);
      gl.bindVertexArray(landArray);
      gl.drawArrays(gl.TRIANGLES, 0, field.length / 6);

      gl.useProgram(body.p);
      gl.uniformMatrix4fv(body.at('u_view'), false, m);
      gl.uniform3f(body.at('u_eye'), ...(v.eye as [number, number, number]));
      gl.uniform1i(body.at('u_numbers'), 0);
      gl.bindVertexArray(bodyArray);
      gl.bindBuffer(gl.ARRAY_BUFFER, parts);
      gl.bufferData(gl.ARRAY_BUFFER, pieces.subarray(0, count * PIECE), gl.DYNAMIC_DRAW);
      const all = () => gl.drawElementsInstanced(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0, count);
      // Each tower's shadows once over the grass, however many pieces cross.
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      gl.enable(gl.STENCIL_TEST);
      TOWERS.forEach((t, i) => {
        gl.stencilFunc(gl.GREATER, i + 1, 255);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        gl.uniform4f(body.at('u_from'), t[0], t[1], t[2], 1);
        all();
      });
      gl.disable(gl.STENCIL_TEST);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.uniform4f(body.at('u_from'), 0, 0, 0, 0);
      all();
      return canvas;
    },
  };
}
