// The picture of the meanders showpiece: the valley floor from the air with
// the sun low in the northwest. Every pixel reads the river's own record
// (meanders-valley-ground.ts): how near the river is, how old the ground is,
// which flood left it, and what lake still stands there. Trees are drawn crown
// by crown, each as tall and as dark as its ground is old, and both trees and
// hills throw shadows. Where there is no WebGL, `plain` draws a flat version.

import { makeRng } from 'didactics/rng';
import { shade, type Shade } from '../../../../models/diagram-art/src/gl';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { DAWN, ERA, FINE, GH, GW, SEEN, type Ground } from './meanders-valley-ground';
import { H, W, WIDTH, type Line } from './meanders-valley-river';

/** The map's colors, one to an era, in turn: none of them this course's water blue. */
export const ERAS = ['#d98a68', '#a9c49a', '#e6c46a', '#a98bbb', '#c9776f', '#7f9e78', '#e7a75e', '#dcb7a0', '#8c84bd', '#bdb873', '#df9aa0', '#a8785f', '#c9cf9a'] as const;
export const eraOf = (year: number) => Math.floor((year - DAWN) / ERA);
export const eraColor = (era: number) => ERAS[((era % ERAS.length) + ERAS.length) % ERAS.length];

const TILE = 512;
const TILE_UNITS = 84;

/** A patch of forest seen from above, to repeat: the light on each crown, its tone, and the way to its middle. */
function crowns(): ImageData {
  const rng = makeRng(77);
  const at = TILE / TILE_UNITS;
  const top = new Float32Array(TILE * TILE);
  const out = new Uint8ClampedArray(TILE * TILE * 4);
  const wrap = (v: number) => ((v % TILE) + TILE) % TILE;
  for (let i = 0; i < 2100; i++) {
    const [cx, cy, r] = [rng() * TILE, rng() * TILE, (1.05 + 1.15 * rng()) * at];
    const [tone, tall] = [rng(), 0.75 + 0.5 * rng()];
    const ragged = rng() * 7;
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = (x - cx) / r;
      const dy = (y - cy) / r;
      const plain = dx * dx + dy * dy;
      const k = wrap(y) * TILE + wrap(x);
      // Off the crown, or under a taller one, however ragged its edge.
      if (plain > 1.24 || tall * (1 - plain * 0.729) <= top[k]) continue;
      const d = Math.sqrt(plain) * (1 + 0.1 * Math.sin(5 * Math.atan2(dy, dx) + ragged));
      if (d >= 1) continue;
      const h = tall * (1 - d * d * 0.9);
      if (h <= top[k]) continue;
      top[k] = h;
      // Light from the upper left, on a dome.
      const lit = 0.52 - 0.62 * (dx * 0.72 + dy * 0.69) - 0.28 * d * d;
      out[k * 4] = lit * 255;
      out[k * 4 + 1] = 20 + tone * 235;
      out[k * 4 + 2] = 128 - (dx * r * 40) / at;
      out[k * 4 + 3] = 128 - (dy * r * 40) / at;
    }
  }
  return new ImageData(out, TILE, TILE);
}

const BODY = `
uniform sampler2D water, land, wood, eras;
uniform float map;
const vec2 SCENE = vec2(${W}., ${H}.);
const vec2 GRID = vec2(${GW}., ${GH}.);
const vec2 SUN = vec2(-.74, -.67);
vec2 uv(vec2 p) { return (p * ${FINE.toFixed(3)} + .5) / GRID; }
float hash(vec2 p) { p = fract(p * vec2(.1031, .1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
// Meters matter little here; units do. Old trees stand 5.5 units (about 40 m), hills up to 20.
float height(vec2 p) { vec4 l = texture(land, uv(p)); return l.r * 12.75 + l.a * 20.; }
vec3 forest(float g) {
  vec3 c = mix(vec3(.82, .74, .55), vec3(.74, .72, .48), smoothstep(.01, .07, g));
  c = mix(c, vec3(.58, .62, .38), smoothstep(.07, .22, g));
  c = mix(c, vec3(.34, .46, .27), smoothstep(.24, .5, g));
  c = mix(c, vec3(.17, .32, .24), smoothstep(.5, .78, g));
  return mix(c, vec3(.09, .22, .22), smoothstep(.8, .985, g));
}
void main() {
  vec2 p = vec2(at.x, 1. - at.y) * SCENE;
  float wob = noise(p * .55) - .5;
  vec4 w = texture(water, uv(p + wob * .5));
  vec4 l = texture(land, uv(p));
  float hill = l.a;
  float flat_ = 1. - smoothstep(0., .05, hill);
  float d = w.r * ${SEEN.toFixed(2)};                    // widths from the middle of the river
  float wet = 1. - smoothstep(.455, .505, d);
  float lake = smoothstep(.03, .10, w.a + wob * .05) * (1. - wet);
  float ridge = (w.b - texture(water, uv(p + SUN * 1.3)).b);

  // The trees: big crowns on old ground, thickets on young. A crown takes its age from the ground under its own middle.
  vec4 big = texture(wood, p / ${TILE_UNITS}.);
  vec4 small = texture(wood, p.yx / ${(TILE_UNITS / 2.3).toFixed(2)} + .37);
  vec2 mid = p + (big.ba - .502) * 6.375;
  vec4 lm = texture(land, uv(mid)), wm = texture(water, uv(mid));
  float g = max(lm.g, step(.02, lm.a));
  float gs = max(l.g, step(.02, hill));
  float stands = step(.5, big.g * .55 + smoothstep(.16, .42, g)) * step(.02, big.g) * step(.05, lm.r + lm.a) * step(.42, wm.r) * step(wm.a, .05);
  float thicket = step(.55, small.g * .5 + smoothstep(.0, .13, gs)) * step(.02, small.g) * (1. - lake) * (1. - wet);
  float tone = (l.b - .5);
  float damp = 1. - w.b;

  // Bare ground: sand and gravel, brighter on the flood ridges, then grass.
  vec3 sand = mix(vec3(.96, .87, .68), vec3(.66, .59, .45), damp * .75) * (.93 + .14 * noise(p * 3.1));
  vec3 grass = mix(vec3(.66, .64, .42), vec3(.40, .48, .30), damp);
  vec3 c = mix(sand, grass, smoothstep(.015, .11, gs + .05 * wob));
  float lit = 1. + ridge * 1.5 * flat_ * (1. - smoothstep(.3, .9, gs) * .5);
  vec3 low = forest(gs) * (.62 + .85 * small.r);
  c = mix(c, low, thicket * .85);
  float lum = .42 + 1.15 * big.r;
  // Wet hollows between old flood ridges keep paler trees: the forest is combed with them.
  float comb = smoothstep(.62, .30, wm.b) * (1. - step(.02, lm.a));
  vec3 tree = forest(g) * (1. + tone * .5 + (big.g - .5) * .35);
  tree = mix(tree, vec3(.40, .47, .29), comb * .45 * smoothstep(.4, .8, g));
  c = mix(c, tree * lum * 1.12, stands);

  // The hills: older forest over a shape the sun rakes.
  float rise = texture(land, uv(p + SUN * 1.6)).a - texture(land, uv(p - SUN * 1.6)).a;
  lit *= mix(1., clamp(1. - rise * 4.2, .4, 1.6), 1. - flat_);
  float slope = noise(p * .06 + 7.);
  c = mix(c, mix(vec3(.17, .30, .25), vec3(.27, .36, .27), smoothstep(.4, .9, slope)) * (.55 + .9 * big.r) , (1. - flat_) * .8);

  // Still water going green from its edges, and the river: pale over the bar, deep under the outer bank.
  vec3 pond = mix(vec3(.42, .52, .26), mix(vec3(.27, .50, .50), vec3(.17, .40, .48), smoothstep(.3, .8, w.a)), smoothstep(.06, .24, w.a));
  c = mix(c, pond, lake);
  float deep = clamp((w.g - .5) * 2., -1., 1.);
  vec3 run = mix(vec3(.72, .88, .87), vec3(.27, .60, .74), smoothstep(-.55, .75, deep + .25 - d * .3));
  run = mix(run, vec3(.86, .84, .66), smoothstep(-.35, -.95, deep) * .6);
  run += .06 * (noise(p * vec2(.9, 1.3)) - .5);
  c = mix(c, run, wet);
  lit = mix(lit, 1.05, max(wet, lake));

  // Shadows of trees and hills, marched toward the sun.
  float own = height(p), dark = 0., far = .9 + .5 * hash(at * size);
  for (int i = 0; i < 11; i++) {
    float over = height(p + SUN * far) - own - far * .42;
    dark = max(dark, smoothstep(-.1, 1.1, over));
    far *= 1.36;
  }
  dark *= .86;
  vec3 light = mix(vec3(1.18, 1.05, .84) * lit, vec3(.38, .48, .62), dark);
  c *= light;
  // A glint where the open river faces the sky.
  c += wet * (1. - dark) * vec3(.16, .15, .11) * smoothstep(.45, .1, abs(d - .12)) * (.5 + .5 * noise(p * .22));

  // The map: the same ground, colored by the span of years in which the river last ran over it.
  if (map > 0.) {
    vec3 e = texture(eras, uv(p)).rgb;
    vec2 o = vec2(.55, 0.);
    float edge = length(texture(eras, uv(p + o)).rgb - texture(eras, uv(p - o)).rgb) + length(texture(eras, uv(p + o.yx)).rgb - texture(eras, uv(p - o.yx)).rgb);
    vec3 m = e * (.98 + ridge * .9) * (.95 + .08 * noise(p * 1.7));
    m = mix(m, vec3(.10, .17, .19), smoothstep(.10, .5, edge) * .55);
    m = mix(m, vec3(.60, .80, .86), lake * .8);
    float ring = smoothstep(.43, .47, d) * (1. - smoothstep(.55, .62, d));
    m = mix(m, vec3(.95, .97, .93), wet);
    m = mix(m, vec3(.05, .16, .21), ring);
    vec3 side = vec3(.10, .27, .32) * clamp(1. - rise * 3.4, .45, 1.6) * (.95 + .1 * noise(p * 1.3));
    m = mix(side, m, smoothstep(.03, .0, hill));
    c = mix(c, m, map);
  }
  vec2 q = at - vec2(.42, .55);
  c *= 1.06 - .42 * dot(q, q);
  color = vec4(pow(clamp(c, 0., 1.), vec3(.94)), 1.);
}`;

export interface Picture {
  /** Take in the ground as it is now. */
  take: (g: Ground, map: boolean) => void;
  /** Draw it, `map` 0 for the valley and 1 for the map. */
  draw: (w: number, h: number, map: number) => HTMLCanvasElement;
  close: () => void;
}

const NEVER = [58, 92, 94];
const bytes = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export function picture(): Picture | null {
  const s: Shade | null = shade(BODY);
  if (!s) return null;
  s.picture('wood', crowns(), { repeat: true, smooth: false });
  const eras = new Uint8ClampedArray(GW * GH * 4).fill(255);
  s.picture('eras', new ImageData(eras, GW, GH));
  const inks = ERAS.map(bytes);
  return {
    take(g, map) {
      const { water, land } = g.look();
      s.picture('water', new ImageData(water as Uint8ClampedArray<ArrayBuffer>, GW, GH));
      s.picture('land', new ImageData(land as Uint8ClampedArray<ArrayBuffer>, GW, GH));
      if (!map) return;
      for (let k = 0, o = 0; k < g.left.length; k++, o += 4) {
        // Ground the river has not touched in all this time stays the color of the hills.
        const ink = g.left[k] < DAWN ? NEVER : inks[eraOf(g.left[k]) % inks.length];
        eras[o] = ink[0];
        eras[o + 1] = ink[1];
        eras[o + 2] = ink[2];
      }
      s.picture('eras', new ImageData(eras, GW, GH));
    },
    draw: (w, h, map) => s.draw(w, h, { map }),
    close: s.close,
  };
}

/** A line through the river's points. */
export function trail(c: Ctx, { x, y }: Line): void {
  c.beginPath();
  x.forEach((v, i) => (i ? c.lineTo(v, y[i]) : c.moveTo(v, y[i])));
}

/** The valley without WebGL: flat ground, the old channels by age, and the river. */
export function plain(c: Ctx, g: Ground, map: boolean): void {
  const step = 4;
  for (let j = 0; j < GH; j += step) for (let i = 0; i < GW; i += step) {
    const k = j * GW + i;
    const age = g.year - g.left[k];
    const t = 1 - Math.exp(-age / 260);
    c.fillStyle = g.hill[k] > 0 ? '#14352f' : map ? eraColor(Math.max(0, eraOf(g.left[k]))) : g.lake[k] * 320 > age ? '#2c6a72' : `rgb(${Math.round(205 - 180 * t)},${Math.round(180 - 118 * t)},${Math.round(120 - 72 * t)})`;
    c.fillRect(i / FINE, j / FINE, step / FINE + 0.3, step / FINE + 0.3);
  }
  c.lineJoin = 'round';
  for (const [color, width] of [['#0d3040', WIDTH + 2], ['#8cc6d8', WIDTH]] as const) {
    trail(c, g.line);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
}
