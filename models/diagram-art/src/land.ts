// A block of real land in perspective, cut out of the ground and lit by a low
// sun, with water that a course's own model moves over it. WebGL draws it into
// a canvas of its own, which a `stage` copies in under its words and grain, so
// there is no library to load. Where WebGL 2 is missing, `make` gives null and
// the figure falls back to a flat map.

import type { Relief } from 'didactics/maps';
import { cellSize, toCell } from 'didactics/maps';

export type Rgb = readonly [number, number, number];

export interface LandColors {
  /** The ground, low and high, and above `treeline` meters. */
  low: Rgb;
  high: Rgb;
  upland: Rgb;
  treeline: number;
  /** Bare rock: on steep ground, and where `scour` has stripped the soil. */
  rock: Rgb;
  /** Beds in the cut sides, light and dark. */
  beds: readonly [Rgb, Rgb];
  ice: Rgb;
  shallow: Rgb;
  deep: Rgb;
  foam: Rgb;
}

export interface LandOptions {
  colors: LandColors;
  /** How many times heights are stretched. */
  tall: number;
  /** The bottom of the block, meters. */
  base: number;
  /** Relief cells to a mesh cell (2). */
  mesh?: number;
  /** Ice on the ground: its top in meters at a relief cell, or null. */
  ice?: (col: number, row: number) => number | null;
  /** Where the camera looks: a point on the ground from the middle of the block (-1 to 1, east and south), and the distance in block widths. */
  look?: readonly [number, number];
  far?: number;
  /** Degrees above the horizon. */
  pitch?: number;
}

/** Water and bare rock on a coarse grid: arrays `w` by `h`, `step` relief cells to one of its own. */
export interface LandWater {
  w: number;
  h: number;
  step: number;
  ground: ArrayLike<number>;
  depth: ArrayLike<number>;
  /** 0 (soil) to 1 (stripped). */
  bare: (i: number) => number;
  /** Water's speed at a cell, meters a second, east and south. */
  speed: (i: number) => readonly [number, number];
}

export interface Land {
  /** Draw at this turn (degrees, 0 looking north) into a canvas `w` by `h` pixels, `clock` seconds into the water's shimmer; the canvas to copy from. */
  draw: (w: number, h: number, turn: number, clock: number) => HTMLCanvasElement;
  /** Give it new water. */
  water: (g: LandWater) => void;
  /** Where a place falls in a picture `w` by `h`, as last turned. */
  at: (lon: number, lat: number, w: number, h: number, turn: number) => [number, number];
  close: () => void;
}

const VERT = `#version 300 es
precision highp float;
in vec3 a_at;   // east, south (-1..1), height in meters
in vec2 a_side; // 1 on the cut sides; 1 on ice
uniform mat4 u_view;
uniform float u_tall;
uniform vec2 u_size;
uniform sampler2D u_water;
out vec2 v_uv; out float v_z; out float v_side; out float v_ice; out float v_top;
void main() {
  v_uv = (a_at.xy / u_size) * .5 + .5;
  v_z = a_at.z; v_side = a_side.x; v_ice = a_side.y;
  vec4 wet = texture(u_water, v_uv);
  float top = a_at.z;
  if (a_side.x < .5 && a_side.y < .5 && wet.y > .3) top = max(top, wet.x);
  v_top = top;
  gl_Position = u_view * vec4(a_at.x, top * u_tall, a_at.y, 1.);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v_uv; in float v_z; in float v_side; in float v_ice; in float v_top;
uniform sampler2D u_water, u_flow, u_light;
uniform vec3 u_low, u_high, u_upland, u_rock, u_bed0, u_bed1, u_ice, u_shallow, u_deep, u_foam;
uniform vec2 u_range; uniform float u_treeline, u_clock; uniform vec2 u_cells;
out vec4 color;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  if (v_side > .5) {
    // The cut face: flow over flow of rock, darker with depth.
    float bend = noise(v_uv * 9.) * 60.;
    float k = (v_z + bend) / 105.;
    float edge = smoothstep(.0, .09, fract(k));
    vec3 c = mix(u_bed0, u_bed1, hash(vec2(floor(k), 3.)));
    c = mix(c * 1.28, c, edge) * mix(.62, 1.05, clamp((v_z + 900.) / 1700., 0., 1.));
    color = vec4(c, 1.); return;
  }
  vec4 light = texture(u_light, v_uv); // slope, shade, shadow, roughness
  float lit = light.y, sun = light.z;
  vec4 wet = texture(u_water, v_uv);
  vec3 warm = vec3(1.16, 1.0, .82), cool = vec3(.5, .52, .68);
  vec3 shine = cool * .72 + warm * lit * sun * 1.02;
  if (v_ice > .5) {
    float crack = noise(v_uv * vec2(150., 60.)) * .5 + noise(v_uv * 300.) * .5;
    color = vec4(u_ice * (shine * .55 + .5) * (.93 + .1 * crack), 1.); return;
  }
  float depth = wet.x - v_z;
  float grit = noise(v_uv * u_cells * .55);
  float up = clamp((v_z - u_range.x) / (u_range.y - u_range.x), 0., 1.);
  vec3 soil = mix(u_low, u_high, up);
  soil = mix(soil, u_upland, smoothstep(u_treeline - 120., u_treeline + 200., v_z + (grit - .5) * 160.));
  float bare = clamp(max(wet.z + (grit - .5) * .5 * step(.05, wet.z), smoothstep(.16, .34, light.x)), 0., 1.);
  vec3 rock = u_rock * (.78 + .5 * noise(v_uv * u_cells * 1.3));
  vec3 land = mix(soil * (.95 + .1 * grit), rock, smoothstep(.15, .7, bare)) * shine;
  float in_water = smoothstep(.25, .5, wet.y) * smoothstep(0., 3., depth);
  if (in_water > 0.) {
    vec2 flow = (texture(u_flow, v_uv).xy);
    float speed = length(flow);
    // Streaks carried along by the current: two copies that fade over each other, so neither stretches.
    vec2 p = v_uv * u_cells * .32, d = flow * .11;
    float t = u_clock * .55, a = fract(t), b = fract(t + .5);
    vec2 along = speed > .5 ? flow / speed : vec2(1., 0.);
    mat2 turn = mat2(along.x, -along.y, along.y, along.x);
    float s = mix(noise(turn * (p - d * a) * vec2(.7, 2.4)), noise(turn * (p - d * b + 7.3) * vec2(.7, 2.4)), abs(a - .5) * 2.);
    float fine = mix(noise(turn * (p - d * a) * vec2(1.7, 6.)), noise(turn * (p - d * b + 3.1) * vec2(1.7, 6.)), abs(a - .5) * 2.);
    vec3 w = mix(u_shallow, u_deep, 1. - exp(-depth / 70.));
    w *= .86 + .26 * s;
    float rush = smoothstep(7., 24., speed);
    w = mix(w, u_foam, rush * smoothstep(.5, .85, s * .6 + fine * .5) * .85);
    w = mix(w, u_foam, smoothstep(.55, .95, fine) * .16);
    // A pale line where the water meets the land.
    w = mix(w, u_foam, (1. - smoothstep(2., 11., depth)) * .35);
    land = mix(land, w * (.74 + .3 * sun), in_water * (.72 + .28 * smoothstep(0., 18., depth)));
  }
  color = vec4(land, 1.);
}`;

type Mat = Float32Array;
const mul = (a: Mat, b: Mat): Mat => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
};

/** The land of `r`, or null where the page cannot draw it. */
export function land(r: Relief, o: LandOptions): Land | null {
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
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const u = (name: string) => gl.getUniformLocation(program, name);

  // ---- The mesh: the land, then its four cut sides ----
  const { width: W, height: H, z } = r;
  const mesh = o.mesh ?? 2;
  const nx = Math.floor((W - 1) / mesh) + 1;
  const ny = Math.floor((H - 1) / mesh) + 1;
  const sizeY = H / W;
  const tops = new Float32Array(nx * ny);
  const icy = new Uint8Array(nx * ny);
  const at: number[] = [];
  const point = (x: number, y: number, h: number, side: number, ice: number) => at.push(((x * mesh) / W) * 2 - 1, (((y * mesh) / H) * 2 - 1) * sizeY, h, side, ice);
  for (let y = 0; y < ny; y++)
    for (let x = 0; x < nx; x++) {
      const i = y * nx + x;
      const ice = o.ice?.(x * mesh, y * mesh) ?? null;
      const ground = z[y * mesh * W + x * mesh];
      icy[i] = ice !== null && ice > ground ? 1 : 0;
      tops[i] = icy[i] ? ice! : ground;
      point(x, y, tops[i], 0, icy[i]);
    }
  const index: number[] = [];
  for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) { const i = y * nx + x; index.push(i, i + nx, i + 1, i + 1, i + nx, i + nx + 1); }
  const rim = [
    Array.from({ length: nx }, (_, x) => [x, ny - 1]), Array.from({ length: nx }, (_, x) => [x, 0]),
    Array.from({ length: ny }, (_, y) => [0, y]), Array.from({ length: ny }, (_, y) => [nx - 1, y]),
  ];
  for (const edge of rim) {
    const from = at.length / 5;
    for (const [x, y] of edge) { point(x, y, tops[y * nx + x], 1, 0); point(x, y, o.base, 1, 0); }
    for (let k = 0; k < edge.length - 1; k++) { const i = from + k * 2; index.push(i, i + 1, i + 2, i + 2, i + 1, i + 3); }
  }
  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(at), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), gl.STATIC_DRAW);
  for (const [name, n, off] of [['a_at', 3, 0], ['a_side', 2, 12]] as const) {
    const loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 20, off);
  }

  // ---- Light: slope, shade and long shadows from a sun low in the west, worked out once ----
  const cell = cellSize(r);
  const stretch = o.tall;
  const topOf = (x: number, y: number) => tops[Math.min(ny - 1, (y / mesh) | 0) * nx + Math.min(nx - 1, (x / mesh) | 0)];
  const heights = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) heights[y * W + x] = icy[Math.min(ny - 1, (y / mesh) | 0) * nx + Math.min(nx - 1, (x / mesh) | 0)] ? topOf(x, y) : z[y * W + x];
  const sun = [-0.72, -0.34, 0.6]; // west and north, and up
  const px = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const gx = (heights[y * W + Math.min(W - 1, x + 1)] - heights[y * W + Math.max(0, x - 1)]) / (2 * cell);
      const gy = (heights[Math.min(H - 1, y + 1) * W + x] - heights[Math.max(0, y - 1) * W + x]) / (2 * cell);
      const k = stretch * 0.62;
      const len = Math.hypot(gx * k, gy * k, 1);
      const shade = Math.max(0, (-gx * k * sun[0] - gy * k * sun[1] + sun[2]) / len / Math.hypot(sun[0], sun[1], sun[2]));
      let dark = 0;
      const rise = (0.3 * cell) / stretch; // a low sun: the shadow of a hill reaches a few times its (stretched) height
      for (let s = 2, h = heights[i]; s < 46; s += 1 + (s >> 3)) {
        const xx = Math.round(x - s * 0.9);
        const yy = Math.round(y - s * 0.42);
        if (xx < 0 || yy < 0) break;
        dark = Math.max(dark, (heights[yy * W + xx] - h - rise * s * 2) / 40);
      }
      px[i * 4] = Math.min(255, Math.hypot(gx, gy) * 255 * 2.2);
      px[i * 4 + 1] = Math.min(255, shade * 255);
      px[i * 4 + 2] = 255 * (1 - 0.72 * Math.min(1, Math.max(0, dark)));
      px[i * 4 + 3] = 255;
    }
  const texture = (unit: number, name: string) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.uniform1i(u(name), unit);
  };
  texture(0, 'u_light');
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
  texture(1, 'u_water');
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 1, 1, 0, gl.RGBA, gl.FLOAT, new Float32Array(4));
  texture(2, 'u_flow');
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, 1, 1, 0, gl.RG, gl.FLOAT, new Float32Array(2));

  let low = Infinity;
  let high = -Infinity;
  for (const h of z) { if (h < low) low = h; if (h > high) high = h; }
  const k = o.colors;
  for (const [name, c] of [['u_low', k.low], ['u_high', k.high], ['u_upland', k.upland], ['u_rock', k.rock], ['u_bed0', k.beds[0]], ['u_bed1', k.beds[1]], ['u_ice', k.ice], ['u_shallow', k.shallow], ['u_deep', k.deep], ['u_foam', k.foam]] as const) gl.uniform3f(u(name), c[0] / 255, c[1] / 255, c[2] / 255);
  gl.uniform2f(u('u_range'), low, Math.min(high, k.treeline));
  gl.uniform1f(u('u_treeline'), k.treeline);
  gl.uniform2f(u('u_cells'), W, H);
  gl.uniform2f(u('u_size'), 1, sizeY);
  // Heights in the block's own units: its width is 2.
  const tall = (stretch * 2) / (W * cell);
  gl.uniform1f(u('u_tall'), tall);
  gl.enable(gl.DEPTH_TEST);
  const clock = u('u_clock');
  const uView = u('u_view');

  const view = (w: number, h: number, turn: number): Mat => {
    const a = (turn * Math.PI) / 180;
    const p = ((o.pitch ?? 40) * Math.PI) / 180;
    const far = (o.far ?? 2.6) * 2;
    const [lx, ly] = o.look ?? [0, 0];
    const f = 1 / Math.tan(((26 / 2) * Math.PI) / 180);
    const [n0, n1] = [0.5, 20];
    // The picture's width sets the scale, so a block fits whatever the shape.
    const lens = new Float32Array([f, 0, 0, 0, 0, (f * w) / h, 0, 0, 0, 0, (n1 + n0) / (n0 - n1), -1, 0, 0, (2 * n1 * n0) / (n0 - n1), 0]);
    const back = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -far, 1]);
    const tilt = new Float32Array([1, 0, 0, 0, 0, Math.cos(p), Math.sin(p), 0, 0, -Math.sin(p), Math.cos(p), 0, 0, 0, 0, 1]);
    const spin = new Float32Array([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1]);
    const shift = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -lx, 0, -ly * sizeY, 1]);
    // The camera's own aim moves with the turn only about the block's middle, so nothing swings off the picture.
    return mul(lens, mul(back, mul(tilt, mul(shift, spin))));
  };

  return {
    draw(w, h, turn, time) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(uView, false, view(w, h, turn));
      gl.uniform1f(clock, time);
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0);
      return canvas;
    },
    water(g) {
      const n = g.w * g.h;
      // The grid covers a whole number of its own cells; the picture's edge past them repeats the last.
      const surface = new Float32Array(n * 4);
      const flow = new Float32Array(n * 2);
      const wet = (i: number) => g.depth[i] > 1;
      for (let y = 0; y < g.h; y++)
        for (let x = 0; x < g.w; x++) {
          const i = y * g.w + x;
          surface[i * 4 + 2] = g.bare(i);
          if (wet(i)) {
            surface[i * 4] = g.ground[i] + g.depth[i];
            surface[i * 4 + 1] = 1;
            const [vx, vy] = g.speed(i);
            flow[i * 2] = vx;
            flow[i * 2 + 1] = vy;
            continue;
          }
          // A dry cell beside water takes its neighbors' level, so the shore falls where the land does.
          let sum = 0;
          let count = 0;
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const [xx, yy] = [x + dx, y + dy];
              if (xx < 0 || yy < 0 || xx >= g.w || yy >= g.h) continue;
              const j = yy * g.w + xx;
              if (wet(j)) { sum += g.ground[j] + g.depth[j]; count++; }
            }
          surface[i * 4] = count ? sum / count : g.ground[i];
        }
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, g.w, g.h, 0, gl.RGBA, gl.FLOAT, surface);
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, g.w, g.h, 0, gl.RG, gl.FLOAT, flow);
    },
    at(lon, lat, w, h, turn) {
      const [c, row] = toCell(r, lon, lat);
      const m = view(w, h, turn);
      const p = [(c / W) * 2 - 1, topOf(Math.max(0, Math.min(W - 1, c)), Math.max(0, Math.min(H - 1, row))) * tall, ((row / H) * 2 - 1) * sizeY];
      const q = [0, 1, 2, 3].map((k2) => m[k2] * p[0] + m[4 + k2] * p[1] + m[8 + k2] * p[2] + m[12 + k2]);
      return [((q[0] / q[3]) * 0.5 + 0.5) * w, (0.5 - (q[1] / q[3]) * 0.5) * h];
    },
    close: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}
