// The slice under the microscope, a color for every point from
// slice-optics.ts: `look` in plain TypeScript, which the tests check, and the
// same sums in a shader for the screen. Without WebGL `look` paints it itself.

import { shade } from '../../../../models/diagram-art/src/gl';
import { crossed, encode, lag, LAG_MAX, LAG_STEPS, lagTable, single, type Vec } from './slice-optics';
import { KEYS, MINERALS, type Slice } from './slice-rocks';

export interface View {
  /** The stage, radians clockwise. */
  turn: number;
  /** Thickness of the slice, mm. */
  thick: number;
  /** The left edge of the top polarizer, in half widths of the field from its middle. Right of it the polarizers are crossed. */
  sheet: number;
  /** The crystal outlined, or -1. */
  picked: number;
}

/** The point of the map under a place in the field, or -1 off the slice. */
function under(s: Slice, x: number, y: number, turn: number): number {
  if (x * x + y * y >= 1) return -1;
  const [co, si] = [Math.cos(turn), Math.sin(turn)];
  const [i, j] = [x * co + y * si, -x * si + y * co].map((v) => Math.min(s.size - 1, Math.max(0, Math.floor(((v + 1) / 2) * s.size))));
  return j * s.size + i;
}
/** The crystal under a place in the field, or -1. */
export const crystalAt = (s: Slice, x: number, y: number, turn: number): number => { const p = under(s, x, y, turn); return p < 0 ? -1 : s.map[p * 4]; };

const colorOf = (nm: number): Vec => { const i = Math.min(LAG_STEPS - 1, Math.round((nm / LAG_MAX) * (LAG_STEPS - 1))) * 4; const t = lagTable(); return [t[i], t[i + 1], t[i + 2]]; };

/** Linear light at a place in the field, which runs from -1 to 1 with y down. */
export function look(s: Slice, x: number, y: number, v: View): Vec {
  const p = under(s, x, y, v.turn);
  if (p < 0) return [0, 0, 0];
  const c = s.crystals[s.map[p * 4]];
  const [clear, wedge, stray] = [s.map[p * 4 + 1], s.map[p * 4 + 2], s.map[p * 4 + 3]];
  const m = MINERALS[c.kind];
  const pass = (t: Vec) => t.map((k) => k ** (v.thick / 0.03)) as unknown as Vec;
  const a = c.slow + stray + v.turn;
  const light = x < v.sheet ? single(a, pass(m.slow), pass(m.fast)) : crossed(a, colorOf(lag(c.split, v.thick) * wedge), pass(m.slow), pass(m.fast));
  return light.map((k) => k * clear) as unknown as Vec;
}

export interface Viewer { draw: (px: number, v: View) => HTMLCanvasElement | null; close: () => void }

const SHADER = `
uniform highp sampler2D map, grains, tints, lags;
uniform float turn, thick, sheet, picked;
vec3 pass(int k, int row) { return pow(texelFetch(tints, ivec2(k, row), 0).rgb, vec3(thick / .03)); }
vec4 there(vec2 p) {
  float c = cos(turn), s = sin(turn);
  return texture(map, vec2(p.x * c + p.y * s, -p.x * s + p.y * c) * .5 + .5);
}
float who(vec2 p) { return texelFetch(grains, ivec2(int(there(p).x + .5), 0), 0).w; }
vec3 look(vec2 p) {
  vec4 m = there(p);
  vec4 g = texelFetch(grains, ivec2(int(m.x + .5), 0), 0);
  int k = int(g.z + .5);
  float a = g.x + m.w + turn;
  vec3 slow = pass(k, 0), fast = pass(k, 1), light;
  if (p.x < sheet) light = mix(fast, slow, cos(a) * cos(a));
  else {
    float lag = g.y * thick * 1e6 * m.z;
    vec3 c = texture(lags, vec2((lag / ${LAG_MAX}. * ${LAG_STEPS - 1}. + .5) / ${LAG_STEPS}., .5)).rgb;
    vec3 d = sqrt(slow) - sqrt(fast);
    light = pow(sin(2. * a), 2.) * (d * d / 4. + sqrt(slow * fast) * c);
  }
  return light * m.y;
}
void main() {
  vec2 p = vec2(at.x, 1. - at.y) * 2. - 1.;
  float px = 2. / size.x;
  vec3 light = vec3(0.);
  for (int i = 0; i < 4; i++) light += look(p + px * vec2(i < 2 ? -.25 : .25, i % 2 == 0 ? -.25 : .25)) / 4.;
  // The lamp is a little brighter in the middle.
  float r = length(p);
  light *= 1. - .24 * r * r;
  light = mix(12.92 * light, 1.055 * pow(max(light, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, light));
  if (picked >= 0. && abs(who(p) - picked) < .5) {
    float w = .011, same = 1.;
    for (int i = 0; i < 8; i++) { float a = float(i) * .7854; same = min(same, step(abs(who(p + w * vec2(cos(a), sin(a))) - picked), .5)); }
    light = mix(p.x < sheet ? vec3(.12, .06, .16) : vec3(1.), light, same);
  }
  float inside = 1. - smoothstep(1. - px * 1.5, 1., r);
  color = vec4(light * inside, inside);
}`;

/** The first of a crystal's twins, by which the whole of it is known. */
const root = (s: Slice, id: number): number => (id > 0 && s.crystals[id - 1].twin ? id - 1 : id);
export const wholeAt = (s: Slice, x: number, y: number, turn: number): number => { const id = crystalAt(s, x, y, turn); return id < 0 ? -1 : root(s, id); };

export interface Viewer {
  /** Put a slice on the stage. */
  load: (s: Slice) => void;
  /** The field, about `px` device pixels across; null before a slice is loaded, or where there is no canvas. */
  draw: (px: number, v: View) => HTMLCanvasElement | null;
  close: () => void;
}

/** What draws a slice, by shader where there is one. */
export function viewer(): Viewer {
  const gl = shade(SHADER);
  let s: Slice | null = null;
  if (gl) {
    gl.picture('tints', { w: KEYS.length, h: 2, data: Float32Array.from([...KEYS.flatMap((k) => [...MINERALS[k].slow, 1]), ...KEYS.flatMap((k) => [...MINERALS[k].fast, 1])]) }, { smooth: false });
    gl.picture('lags', { w: LAG_STEPS, h: 1, data: lagTable() });
    return {
      load: (next) => {
        s = next;
        gl.picture('map', { w: s.size, h: s.size, data: s.map }, { smooth: false });
        gl.picture('grains', { w: s.crystals.length, h: 1, data: Float32Array.from(s.crystals.flatMap((c, i) => [c.slow, c.split, KEYS.indexOf(c.kind), root(next, i)])) }, { smooth: false });
      },
      draw: (px, v) => (s ? gl.draw(px, px, { ...v }) : null),
      close: gl.close,
    };
  }
  const canvas = document.createElement('canvas');
  const c = canvas.getContext?.('2d') ?? null;
  const size = 200;
  return { load: (next) => { s = next; }, close: () => {}, draw: (_px, v) => {
    if (!c || !s) return null;
    canvas.width = canvas.height = size;
    const im = c.createImageData(size, size);
    for (let i = 0; i < size * size; i++) {
      const [x, y] = [((i % size) + 0.5) / size * 2 - 1, (Math.floor(i / size) + 0.5) / size * 2 - 1];
      look(s, x, y, v).forEach((k, q) => { im.data[i * 4 + q] = 255 * encode(k); });
      im.data[i * 4 + 3] = x * x + y * y < 1 ? 255 : 0;
    }
    c.putImageData(im, 0, 0);
    return canvas;
  } };
}
