// Branch M (crystals up close).
//
// tilesFigure (401): why a crystal's repeat can turn only by a half, a third,
// a quarter or a sixth. Regular tiles of one shape are packed round a single
// point: triangles, squares and hexagons close the circle exactly, while
// pentagons leave a 36° gap and octagons a 90° gap, so no repeating pattern
// can have five-fold or eight-fold symmetry.
//
// braggFigure (402): X-rays reflecting from two layers of atoms. The ray from
// the lower layer travels 2 d sin θ further; when that is a whole number of
// wavelengths the reflections from all the layers add up and a bright spot
// appears, and at other angles they cancel. Six layers are summed for the
// brightness; two are drawn.
//
// thinSectionStill (403): one view of a granite thin section in plain
// polarised light and between crossed polarizers.
//
// polarFigure (404): a mineral grain on a microscope stage between crossed
// polarizers. Turning the stage, a doubly refracting grain goes dark four
// times a turn (brightness sin² 2θ); a cubic one such as garnet stays dark at
// every angle. With the top polarizer out, each shows its plain colour.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { COL, choices, dial, figure, guessFirst, slider } from './kit';
import { DUSK, cream, frame, ink, mix, pale, soft, still, words } from './art';

const W = 400;
const H = 262;
const rad = (d: number) => (d * Math.PI) / 180;

// ---------- 401: tiles round a point ----------

export const TILES = [
  { name: 'Triangles', n: 3, L: 88 },
  { name: 'Squares', n: 4, L: 78 },
  { name: 'Pentagons', n: 5, L: 66 },
  { name: 'Hexagons', n: 6, L: 57 },
  { name: 'Octagons', n: 8, L: 43 },
] as const;

/** Interior angle of a regular n-gon, in degrees. */
export const interior = (n: number): number => (180 * (n - 2)) / n;
/** How many regular n-gons fit round a point, and the gap left, in degrees. */
export function around(n: number): { fit: number; gap: number } {
  const a = interior(n);
  const fit = Math.floor(360 / a + 1e-9);
  return { fit, gap: Math.round((360 - fit * a) * 1e6) / 1e6 };
}

export const tilesFigure = figure(['gap'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let at = 1;
  const cx = 200;
  const cy = 144;

  const poly = (n: number, L: number, theta: number, fill: string): SVGElement => {
    let x = cx;
    let y = cy;
    let dir = theta;
    const pts: string[] = [];
    for (let i = 0; i < n; i++) {
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      x += L * Math.cos(rad(dir));
      y -= L * Math.sin(rad(dir));
      dir += 360 / n;
    }
    return svg('polygon', { points: pts.join(' '), fill, stroke: '#fff8e8', 'stroke-width': 3, 'stroke-linejoin': 'round' });
  };

  const paint = () => {
    const { name, n, L } = TILES[at];
    const a = interior(n);
    const { fit, gap } = around(n);
    const parts: SVGElement[] = [ink(12, 24, `${name} around one point`, { as: 'title' })];
    const shades = ['#7f9fc0', '#d69a62', '#88ab84', '#b58bab', '#d8bb62', '#7eb0b4'];
    for (let i = 0; i < fit; i++) parts.push(poly(n, L, i * a, shades[i % shades.length]));
    if (gap > 0) {
      const r = L * 0.9;
      const a0 = fit * a;
      const x0 = cx + r * Math.cos(rad(a0));
      const y0 = cy - r * Math.sin(rad(a0));
      const x1 = cx + r;
      const y1 = cy;
      parts.push(svg('path', { d: `M${cx},${cy} L${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 ${gap > 180 ? 1 : 0} 0 ${x1},${y1} Z`, fill: COL.bad, opacity: 0.3, stroke: COL.bad, 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }));
      const mid = rad(a0 + gap / 2);
      parts.push(ink(cx + (r + 8) * Math.cos(mid), cy - (r + 8) * Math.sin(mid) + 4, `gap ${gap}°`, { as: 'title', color: COL.bad }));
    }
    // Each tile's corner, marked at the point they share.
    for (let i = 0; i < fit; i++) {
      const [a0, a1, m] = [rad(i * a), rad((i + 1) * a), rad((i + 0.5) * a)];
      parts.push(svg('path', { d: `M${cx + 17 * Math.cos(a0)},${cy - 17 * Math.sin(a0)} A17,17 0 0 0 ${cx + 17 * Math.cos(a1)},${cy - 17 * Math.sin(a1)}`, fill: 'none', stroke: '#fff8e8', 'stroke-width': 2.4 }), words(cx + 35 * Math.cos(m), cy - 35 * Math.sin(m) + 4, `${Math.round(a)}°`, { edge: 'none', anchor: 'middle', color: '#1d1712' }));
    }
    parts.push(svg('circle', { cx, cy, r: 4.5, fill: COL.ink }));
    parts.push(ink(12, H - 10, `${fit} × ${Math.round(a)}° = ${Math.round(fit * a)}°`, { as: 'title', color: gap ? COL.bad : COL.ink }), soft(388, H - 10, gap ? `${gap}° short of a full circle` : 'a full circle', { anchor: 'end' }));
    redraw(g, ...parts);
    f.readout.textContent = gap === 0
      ? `${fit} ${name.toLowerCase()} close the circle exactly, so they can cover a floor with no gaps, and a crystal's repeat can turn by a ${n === 4 ? 'quarter' : 'sixth'} of a turn and match itself.`
      : `${fit} ${name.toLowerCase()} leave a gap of ${gap}°, and nothing of the same shape fills it, so no repeating pattern of atoms can have ${n === 5 ? 'five' : 'eight'}-fold symmetry.`;
    if (n === 5) t.done();
  };

  const pick = choices(TILES.map((x) => x.name), (i) => { at = i; paint(); });
  f.controls.append(pick.node);
  pick.pick(1);
  guessFirst(t, f, {
    ask: 'A crystal is a pattern that repeats with no gaps. Which shape cannot fit round a point without leaving a gap?',
    options: ['Pentagons', 'Hexagons', 'Triangles'],
    answer: 0,
    why: [
      'Each corner of a pentagon is 108°; three make 324°, leaving 36° that no pentagon can fill.',
      'Each corner of a hexagon is 120°, and three make exactly 360°, as in a honeycomb.',
      'Each corner of a triangle is 60°, and six make exactly 360°.',
    ],
    sliders: [],
    hidden: [pick.node],
    after: () => pick.pick(2),
  });
  return f.node;
});

// ---------- 402: Bragg reflection ----------

/** Wavelength over twice the layer spacing: the first bright angle is asin of this. */
export const RATIO = Math.sin(rad(14));
/** Brightness, 0 to 1, of the reflection from `layers` layers at glancing angle `deg`. */
export function bragg(deg: number, layers = 6): number {
  const x = Math.sin(rad(deg)) / RATIO; // extra path in wavelengths
  const s = Math.sin(Math.PI * x);
  if (Math.abs(s) < 1e-9) return 1;
  const v = Math.sin(layers * Math.PI * x) / (layers * s);
  return v * v;
}
/** The extra path of the lower ray, in wavelengths. */
export const extra = (deg: number): number => Math.sin(rad(deg)) / RATIO;

export const braggFigure = figure(['bright'], (_ctx, t) => {
  const f = frame(W, 296, 3, DUSK);
  const g = svg('g');
  f.svg.append(g);
  let deg = 8;
  let guessed = false;
  const seen = new Map<number, number>();

  const paint = () => {
    const I = bragg(deg);
    seen.set(Math.round(deg * 2) / 2, I);
    const parts: SVGElement[] = [cream(12, 24, 'X-rays meeting layers of atoms', { as: 'title' })];
    const [gold, amber, red] = ['#ffd257', '#ff9f4a', '#ff6b5e'];
    // Three layers of atoms, lit like small spheres.
    const [y1, d, xHit] = [104, 38, 132];
    for (const y of [y1, y1 + d, y1 + 2 * d]) for (let x = 22; x <= 242; x += 22) parts.push(svg('circle', { cx: x, cy: y, r: 6.5, fill: '#6f7fa6' }), svg('circle', { cx: x - 1.8, cy: y - 2, r: 2.4, fill: '#c3cfe8' }));
    // Two parallel rays, one reflecting from the top layer and one from the layer below it.
    const th = rad(deg);
    const ray = (y: number, color: string) => {
      const len = Math.min(114, (y - 38) / Math.sin(th));
      const [dx, dy] = [len * Math.cos(th), len * Math.sin(th)];
      parts.push(svg('path', { d: `M${xHit - dx},${y - dy} L${xHit},${y} L${xHit + dx},${y - dy}`, fill: 'none', stroke: color, 'stroke-width': 2.8, 'stroke-linejoin': 'round' }), svg('path', { d: 'M0,0 l-11,-5 v10 Z', transform: `translate(${xHit + dx},${y - dy}) rotate(${-deg})`, fill: color }));
    };
    ray(y1, gold);
    ray(y1 + d, amber);
    // Extra path of the lower ray: the two short legs inside the crystal.
    const leg = d * Math.sin(th);
    parts.push(svg('path', { d: `M${xHit - leg * Math.cos(th)},${y1 + d - leg * Math.sin(th)} L${xHit},${y1 + d} L${xHit + leg * Math.cos(th)},${y1 + d - leg * Math.sin(th)}`, fill: 'none', stroke: red, 'stroke-width': 6, 'stroke-linejoin': 'round' }));
    parts.push(svg('line', { x1: xHit - 40, x2: xHit + 40, y1, y2: y1, stroke: '#ffffff', 'stroke-width': 0.8, opacity: 0.4 }), cream(12, 206, 'the lower ray goes'), cream(12, 222, `${extra(deg).toFixed(2)} wavelengths farther`, { color: red }));
    // The two waves as they leave, the lower one late by the extra path.
    const wave = (late: number) => Array.from({ length: 89 }, (_, i) => `${12 + i * 2.5},${(258 - 12 * Math.sin((i / 88) * 8 * Math.PI - late * 2 * Math.PI)).toFixed(1)}`).join(' L');
    parts.push(svg('path', { d: `M${wave(0)}`, fill: 'none', stroke: gold, 'stroke-width': 3.4 }), svg('path', { d: `M${wave(extra(deg))}`, fill: 'none', stroke: amber, 'stroke-width': 2 }), pale(12, 289, I > 0.8 ? 'the two waves leave in step' : 'the two waves leave out of step'));
    // The film: a spot as bright as the reflection.
    parts.push(svg('rect', { x: 272, y: 40, width: 114, height: 84, rx: 6, fill: '#0f0a16', stroke: '#6d5b80' }), svg('circle', { cx: 329, cy: 82, r: 10 + 26 * I, fill: gold, opacity: 0.35 * I }), svg('circle', { cx: 329, cy: 82, r: 4 + 11 * I, fill: '#fff3c9', opacity: 0.08 + 0.92 * I }), pale(329, 140, 'the film', { anchor: 'middle' }));
    // Brightness against angle, for the angles visited.
    const px = (a: number) => 268 + ((a - 4) / 36) * 118;
    const py = (v: number) => 262 - v * 72;
    parts.push(cream(266, 178, 'brightness'), line(266, 262, 388, 262, '#9d8bae', 1.4), line(266, 262, 266, 186, '#9d8bae', 1.4), pale(266, 278, '4°'), pale(388, 278, '40°', { anchor: 'end' }), pale(327, 291, 'glancing angle', { anchor: 'middle' }));
    for (const [a, v] of [...seen].sort((p, q) => p[0] - q[0])) parts.push(svg('circle', { cx: px(a), cy: py(v), r: 2.2, fill: gold }));
    parts.push(svg('circle', { cx: px(deg), cy: py(I), r: 5.5, fill: 'none', stroke: '#ffffff', 'stroke-width': 2 }));
    redraw(g, ...parts);
    const x = extra(deg);
    const near = Math.round(x);
    f.readout.textContent = I > 0.8
      ? `The lower ray travels ${near === 1 ? 'one whole wavelength' : `${near} whole wavelengths`} further, so its waves stay in step with the upper one, and the reflections from every layer add up: a bright spot.`
      : `The lower ray travels ${x.toFixed(2)} wavelengths further, not a whole number, so the reflections from the many layers fall out of step and cancel. Almost nothing reaches the film.`;
    if (guessed && I > 0.8) t.done();
  };

  const angle = slider('Glancing angle', { min: 4, max: 40, step: 0.5, value: deg, show: (v) => `${v}°`, onInput: (v) => { deg = v; paint(); }, color: 'light' });
  f.controls.append(angle.node);
  paint();
  guessFirst(t, f, {
    ask: 'A beam of X-rays strikes a crystal, and the crystal is tilted slowly. How does the reflected beam behave?',
    options: ['It flashes bright only at a few exact angles', 'It stays equally bright at every angle', 'It grows steadily brighter as the angle grows'],
    answer: 0,
    why: [
      'Each layer reflects a little; only where the extra path is a whole number of wavelengths do all those reflections add up.',
      'A mirror would; a stack of layers of atoms reflects only where the waves from every layer are in step.',
      'Brightness rises and falls; it peaks at a few angles set by the spacing of the layers.',
    ],
    sliders: [angle],
    hidden: [angle.node],
    after: () => { guessed = true; paint(); },
  });
  return f.node;
});

// ---------- 403: a thin section ----------

export function thinSectionStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 282, DUSK);
  s.append(cream(12, 24, 'A granite, sliced to 0.03 mm', { as: 'title' }));
  const rng = makeRng(403);
  // A mosaic of grains: quadrilaterals on a jittered grid of shared corners, so they interlock.
  const N = 5;
  const corner: [number, number][][] = [];
  for (let j = 0; j <= N; j++) {
    corner.push([]);
    for (let i = 0; i <= N; i++) {
      const edge = i === 0 || j === 0 || i === N || j === N;
      corner[j].push([i * 38 - 95 + (edge ? 0 : rng() * 24 - 12), j * 38 - 95 + (edge ? 0 : rng() * 24 - 12)]);
    }
  }
  type Kind = 'quartz' | 'feldspar' | 'plag' | 'biotite';
  const Q = 'quartz', F = 'feldspar', P = 'plag', B = 'biotite';
  const order: Kind[] = [Q, F, P, Q, F, P, Q, B, F, Q, F, P, Q, P, Q, Q, F, B, Q, P, P, Q, F, Q, F];
  const grains: { pts: [number, number][]; kind: Kind; gray: number; tw: number }[] = [];
  let k = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    grains.push({ pts: [corner[j][i], corner[j][i + 1], corner[j + 1][i + 1], corner[j + 1][i]], kind: order[k++], gray: rng(), tw: rng() * 180 });
  }
  const plain: Record<Kind, string> = { quartz: '#fbf9f2', feldspar: '#e2d3bf', plag: '#eee8da', biotite: '#9a5a24' };
  const view = (ox: number, crossed: boolean, title: string, subs: string[]) => {
    const id = crossed ? 'x' : 'p';
    s.append(svg('clipPath', { id: `ts-${id}` }, svg('circle', { cx: ox, cy: 136, r: 88 })));
    const gg = svg('g', { 'clip-path': `url(#ts-${id})` });
    gg.append(svg('rect', { x: ox - 90, y: 46, width: 180, height: 180, fill: crossed ? '#111' : '#faf7ee' }));
    grains.forEach((gr, n) => {
      const pts = gr.pts.map(([x, y]) => `${(ox + x).toFixed(1)},${(136 + y).toFixed(1)}`).join(' ');
      let fill = plain[gr.kind];
      if (crossed) {
        if (gr.kind === 'biotite') fill = ['#a5662a', '#6d8a34', '#b8823c'][Math.floor(gr.gray * 3) % 3];
        else { const v = Math.round(40 + gr.gray * 200); fill = `rgb(${v},${v},${v})`; }
      }
      gg.append(svg('polygon', { points: pts, fill, stroke: crossed ? '#222' : '#9a948a', 'stroke-width': 0.8 }));
      const cx = ox + gr.pts.reduce((a, p) => a + p[0], 0) / 4;
      const cy = 136 + gr.pts.reduce((a, p) => a + p[1], 0) / 4;
      if (gr.kind === 'plag' && crossed) {
        const cid = `ts-g${n}`;
        s.append(svg('clipPath', { id: cid }, svg('polygon', { points: pts })));
        const stripes = svg('g', { 'clip-path': `url(#${cid})` });
        for (let i = -5; i <= 5; i++) {
          const v = i % 2 ? 70 : 205;
          stripes.append(svg('rect', { x: cx - 40, y: cy + i * 5 - 2.5, width: 80, height: 5, fill: `rgb(${v},${v},${v})`, transform: `rotate(${gr.tw},${cx},${cy})` }));
        }
        gg.append(stripes);
      }
      if (gr.kind === 'feldspar' && !crossed) for (let i = 0; i < 7; i++) gg.append(svg('circle', { cx: cx + rng() * 18 - 9, cy: cy + rng() * 18 - 9, r: 1.7, fill: '#a18b6b' }));
      if (gr.kind === 'biotite' && !crossed) for (let i = -2; i <= 2; i++) gg.append(line(cx - 12, cy + i * 4, cx + 12, cy + i * 4 + 3, '#5e3010', 1.4));
    });
    s.append(gg, svg('circle', { cx: ox, cy: 136, r: 88, fill: 'none', stroke: '#130d1c', 'stroke-width': 6 }));
    s.append(cream(ox, 244, title, { anchor: 'middle' }), ...subs.map((t2, i) => pale(ox, 259 + i * 14, t2, { anchor: 'middle' })));
  };
  view(102, false, 'one polarizer', ['quartz clear, feldspar', 'cloudy, mica brown']);
  view(298, true, 'crossed polarizers', ['grays, striped plagioclase,', 'mottled brown mica']);
  s.append(line(178, 52, 222, 52, '#fbeedb', 2.4), pale(200, 45, 'about 1 mm', { anchor: 'middle' }));
  return { node };
}

// ---------- 404: a grain between crossed polarizers ----------

export const GRAINS = [
  { name: 'Quartz', plain: '#f3f3ef', lit: '#e9e9e4', doubles: true },
  { name: 'Calcite', plain: '#f2efe6', lit: '#f1d9e6', doubles: true },
  { name: 'Garnet', plain: '#f0c9c4', lit: '#000000', doubles: false },
] as const;
/** Brightness, 0 to 1, of a doubly refracting grain at stage angle `deg` between crossed polarizers. */
export const shine = (deg: number): number => Math.sin(rad(2 * deg)) ** 2;

export const polarFigure = figure(['dark'], (_ctx, t) => {
  const f = frame(W, H, 3, DUSK);
  const g = svg('g');
  f.svg.append(g);
  let at = 0;
  let deg = 30;
  let crossed = true;
  let guessed = false;

  const paint = () => {
    const gr = GRAINS[at];
    const b = gr.doubles ? shine(deg) : 0;
    const parts: SVGElement[] = [cream(12, 24, crossed ? 'Between crossed polarizers' : 'With the top polarizer out', { as: 'title' })];
    const cx = 122;
    const cy = 146;
    parts.push(svg('circle', { cx, cy, r: 104, fill: crossed ? '#0d0d0f' : '#f6f2e6', stroke: '#6d5b80', 'stroke-width': 3 }));
    const lit = crossed ? mix('#0d0d0f', gr.lit, b) : gr.plain;
    const shape = gr.name === 'Garnet'
      ? Array.from({ length: 8 }, (_, i) => { const a = rad(i * 45 + 22.5 + deg); return `${(cx + 54 * Math.cos(a)).toFixed(1)},${(cy + 54 * Math.sin(a)).toFixed(1)}`; }).join(' ')
      : [[-66, -28], [48, -42], [70, 12], [-36, 40]].map(([x, y]) => { const a = rad(deg); return `${(cx + x * Math.cos(a) - y * Math.sin(a)).toFixed(1)},${(cy + x * Math.sin(a) + y * Math.cos(a)).toFixed(1)}`; }).join(' ');
    parts.push(svg('polygon', { points: shape, fill: lit, stroke: crossed ? '#5b5468' : '#9a8f78', 'stroke-width': 1.6 }));
    // Crosshairs: the two polarizer directions.
    const hair = crossed ? '#6c6480' : '#b9ae95';
    parts.push(line(cx - 104, cy, cx + 104, cy, hair, 1.2), line(cx, cy - 104, cx, cy + 104, hair, 1.2));
    // The two polarizers, as the way each lets light vibrate.
    const way = (y: number, flat: boolean, color: string) => svg('path', { d: flat ? `M242,${y} h24 m-5,-4 l5,4 l-5,4 M247,${y - 4} l-5,4 l5,4` : `M254,${y - 12} v24 m-4,-5 l4,5 l4,-5 M250,${y - 7} l4,-5 l4,5`, fill: 'none', stroke: color, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    parts.push(way(56, true, '#ffd257'), cream(274, 52, 'light comes in'), pale(274, 67, 'side to side'));
    if (crossed) parts.push(way(94, false, '#8fd0ea'), cream(274, 90, 'only this gets out'), pale(274, 105, 'up and down'));
    parts.push(cream(242, 140, gr.name, { as: 'title' }), pale(242, 157, `stage turned ${deg}°`));
    // Brightness round the whole turn, with a marker at this angle; not before the guess, since it gives the answer.
    if (crossed) {
      parts.push(cream(242, 178, `brightness ${Math.round(b * 100)}%`));
      if (guessed) {
        const X = (a: number) => 242 + (a / 360) * 144;
        const Y = (v: number) => 238 - v * 46;
        const at0 = (a: number) => (gr.doubles ? shine(a) : 0);
        parts.push(svg('path', { d: `M${X(0)},238 ${Array.from({ length: 73 }, (_, i) => `L${X(i * 5).toFixed(1)},${Y(at0(i * 5)).toFixed(1)}`).join(' ')} L${X(360)},238 Z`, fill: '#e9e2f2', opacity: 0.3 }), svg('path', { d: `M${Array.from({ length: 73 }, (_, i) => `${X(i * 5).toFixed(1)},${Y(at0(i * 5)).toFixed(1)}`).join(' L')}`, fill: 'none', stroke: '#f2ecfa', 'stroke-width': 2 }),
          svg('line', { x1: X(deg % 360), x2: X(deg % 360), y1: 188, y2: 241, stroke: '#ffd257', 'stroke-width': 1.6 }), svg('circle', { cx: X(deg % 360), cy: Y(b), r: 5, fill: '#ffd257' }), pale(242, 254, '0°'), pale(314, 254, 'one full turn', { anchor: 'middle' }), pale(388, 254, '360°', { anchor: 'end' }));
      }
    }
    redraw(g, ...parts);
    f.readout.textContent = !crossed
      ? `With one polarizer, ${gr.name.toLowerCase()} shows its own color, the same at every angle.`
      : !gr.doubles
        ? 'Garnet is a cubic mineral: light goes through it at one speed whatever its direction, so it does not turn the light, and the top polarizer blocks it at every angle.'
        : b < 0.03
          ? `Dark: the grain's two directions line up with the polarizers, so the light passes through unchanged and the top polarizer stops it. This happens four times a turn.`
          : `The grain splits the light into two beams vibrating at right angles, and part of each gets through the top polarizer: the grain shines${at === 1 ? ' in pale, pearly colors' : ' gray-white'}.`;
    if (guessed && crossed && gr.doubles && b < 0.03) t.done();
  };

  const pick = choices(GRAINS.map((x) => x.name), (i) => { at = i; paint(); });
  const top = choices(['Top polarizer in', 'Top polarizer out'], (i) => { crossed = i === 0; paint(); });
  const stage = dial('Turn the stage', { value: deg, step: 5, labels: ['0°', '90°', '180°', '270°'], show: (v) => `${v}°`, onInput: (v) => { deg = v; paint(); }, color: 'cool' });
  f.controls.append(pick.node, top.node, stage.node);
  pick.pick(0);
  top.pick(0);
  guessFirst(t, f, {
    ask: 'A quartz grain sits between crossed polarizers. As the stage turns one full circle, how many times does it go dark?',
    options: ['Four times', 'Twice', 'Never'],
    answer: 0,
    why: [
      'It goes dark each time one of its two vibration directions lines up with a polarizer: every quarter turn.',
      'Each of its two directions lines up with each polarizer in turn, so dark comes every 90°, not every 180°.',
      'Quartz refracts doubly, so it shines at most angles but goes dark whenever its directions line up with the polarizers.',
    ],
    sliders: [stage],
    hidden: [pick.node, top.node, stage.node],
    after: () => { guessed = true; paint(); },
  });
  return f.node;
});
