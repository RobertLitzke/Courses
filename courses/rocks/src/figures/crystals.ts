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
// polarised light and between crossed polarisers.
//
// polarFigure (404): a mineral grain on a microscope stage between crossed
// polarisers. Turning the stage, a doubly refracting grain goes dark four
// times a turn (brightness sin² 2θ); a cubic one such as garnet stays dark at
// every angle. With the top polariser out, each shows its plain colour.

import { svg } from 'didactics/dom';
import { label, line, redraw, still } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { COL, choices, dial, figure, frame, guessFirst, slider } from './kit';

const W = 400;
const H = 240;
const rad = (d: number) => (d * Math.PI) / 180;

// ---------- 401: tiles round a point ----------

export const TILES = [
  { name: 'Triangles', n: 3, L: 72 },
  { name: 'Squares', n: 4, L: 64 },
  { name: 'Pentagons', n: 5, L: 58 },
  { name: 'Hexagons', n: 6, L: 50 },
  { name: 'Octagons', n: 8, L: 38 },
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
  const cy = 130;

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
    return svg('polygon', { points: pts.join(' '), fill, stroke: COL.ink, 'stroke-width': 1.2 });
  };

  const paint = () => {
    const { name, n, L } = TILES[at];
    const a = interior(n);
    const { fit, gap } = around(n);
    const parts: SVGElement[] = [label(16, 18, `${name} round one point`, { bold: true })];
    const shades = ['#c9d6e3', '#a9bed3', '#d8c9e3', '#bfd3c0', '#e3d2b8', '#d3bfbf'];
    for (let i = 0; i < fit; i++) parts.push(poly(n, L, i * a, shades[i % shades.length]));
    if (gap > 0) {
      const r = L * 0.9;
      const a0 = fit * a;
      const x0 = cx + r * Math.cos(rad(a0));
      const y0 = cy - r * Math.sin(rad(a0));
      const x1 = cx + r;
      const y1 = cy;
      parts.push(svg('path', { d: `M${cx},${cy} L${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 ${gap > 180 ? 1 : 0} 0 ${x1},${y1} Z`, fill: COL.bad, opacity: 0.35, stroke: COL.bad, 'stroke-width': 1 }));
      const mid = rad(a0 + gap / 2);
      parts.push(label(cx + (r + 18) * Math.cos(mid), cy - (r + 18) * Math.sin(mid) + 4, `gap ${gap}°`, { bold: true, size: 'small', anchor: 'middle', fill: COL.bad }));
    }
    parts.push(svg('circle', { cx, cy, r: 3, fill: COL.ink }));
    parts.push(label(16, H - 12, `each corner ${Math.round(a * 10) / 10}°; ${fit} fit; ${fit} × ${Math.round(a * 10) / 10}° = ${Math.round(fit * a * 10) / 10}°`, { size: 'small', soft: true }));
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
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let deg = 8;
  let guessed = false;
  const seen = new Map<number, number>();

  const paint = () => {
    const I = bragg(deg);
    seen.set(Math.round(deg * 2) / 2, I);
    const parts: SVGElement[] = [label(16, 18, 'X-rays meeting layers of atoms', { bold: true })];
    // Two rows of atoms.
    const y1 = 120;
    const d = 36;
    for (const y of [y1, y1 + d, y1 + 2 * d]) for (let x = 24; x <= 236; x += 22) parts.push(svg('circle', { cx: x, cy: y, r: 5, fill: COL.metal, stroke: COL.ink, 'stroke-width': 0.5 }));
    // Two parallel rays, one reflecting from the top layer and one from the layer below it.
    const th = rad(deg);
    const hit = (y: number, x: number, colour: string, w: number) => {
      const len = 112;
      parts.push(line(x - len * Math.cos(th), y - len * Math.sin(th), x, y, colour, w));
      parts.push(line(x, y, x + len * Math.cos(th), y - len * Math.sin(th), colour, w));
    };
    const xTop = 130;
    const xLow = xTop; // the lower ray hits straight below the upper one
    hit(y1, xTop, COL.light, 2.4);
    hit(y1 + d, xLow, '#c77d1a', 2.4);
    // Extra path of the lower ray: the two short legs inside the crystal, highlighted.
    const leg = d * Math.sin(th);
    parts.push(line(xLow - leg * Math.cos(th), y1 + d - leg * Math.sin(th), xLow, y1 + d, COL.bad, 4));
    parts.push(line(xLow, y1 + d, xLow + leg * Math.cos(th), y1 + d - leg * Math.sin(th), COL.bad, 4));
    parts.push(label(16, 40, `Glancing angle ${deg}°`, { size: 'small' }));
    parts.push(label(16, 54, `Extra path of the lower ray: ${extra(deg).toFixed(2)} wavelengths`, { size: 'small', fill: COL.bad }));
    // Detector: a spot whose brightness is I.
    parts.push(svg('rect', { x: 286, y: 30, width: 100, height: 60, rx: 6, fill: '#1d1b1a' }));
    parts.push(svg('circle', { cx: 336, cy: 60, r: 6 + 16 * I, fill: COL.light, opacity: 0.1 + 0.9 * I }));
    parts.push(label(336, 104, 'the film', { size: 'small', soft: true, anchor: 'middle' }));
    // A trace of brightness against angle for the angles visited.
    const px = (a: number) => 260 + ((a - 4) / 36) * 128;
    const py = (v: number) => 220 - v * 80;
    parts.push(line(260, 220, 388, 220, COL.soft, 1), line(260, 220, 260, 136, COL.soft, 1));
    parts.push(label(324, 236, 'angle, 4° to 40°', { size: 'small', soft: true, anchor: 'middle' }));
    parts.push(label(264, 134, 'brightness', { size: 'small', soft: true }));
    for (const [a, v] of seen) parts.push(svg('circle', { cx: px(a), cy: py(v), r: 1.8, fill: COL.light, stroke: '#9a6a10', 'stroke-width': 0.4 }));
    parts.push(svg('circle', { cx: px(deg), cy: py(I), r: 4, fill: 'none', stroke: COL.ink, 'stroke-width': 1.2 }));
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
  const { node, svg: s } = still(W, 262);
  s.append(label(16, 18, 'A granite, sliced to 0.03 mm', { bold: true }));
  const rng = makeRng(403);
  // A mosaic of grains: quadrilaterals on a jittered grid of shared corners, so they interlock.
  const N = 5;
  const corner: [number, number][][] = [];
  for (let j = 0; j <= N; j++) {
    corner.push([]);
    for (let i = 0; i <= N; i++) {
      const edge = i === 0 || j === 0 || i === N || j === N;
      corner[j].push([i * 36 - 90 + (edge ? 0 : rng() * 24 - 12), j * 36 - 90 + (edge ? 0 : rng() * 24 - 12)]);
    }
  }
  type Kind = 'quartz' | 'feldspar' | 'plag' | 'biotite';
  const Q = 'quartz', F = 'feldspar', P = 'plag', B = 'biotite';
  const order: Kind[] = [Q, F, P, Q, F, P, Q, B, F, Q, F, P, Q, P, Q, Q, F, B, Q, P, P, Q, F, Q, F];
  const grains: { pts: [number, number][]; kind: Kind; grey: number; tw: number }[] = [];
  let k = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    grains.push({ pts: [corner[j][i], corner[j][i + 1], corner[j + 1][i + 1], corner[j + 1][i]], kind: order[k++], grey: rng(), tw: rng() * 180 });
  }
  const plain: Record<Kind, string> = { quartz: '#f4f4f1', feldspar: '#e8e2d8', plag: '#efede6', biotite: '#8a5a2e' };
  const view = (ox: number, crossed: boolean, title: string, sub: string) => {
    const id = crossed ? 'x' : 'p';
    s.append(svg('clipPath', { id: `ts-${id}` }, svg('circle', { cx: ox, cy: 128, r: 80 })));
    const gg = svg('g', { 'clip-path': `url(#ts-${id})` });
    gg.append(svg('rect', { x: ox - 82, y: 46, width: 164, height: 164, fill: crossed ? '#111' : '#faf7ee' }));
    grains.forEach((gr, n) => {
      const pts = gr.pts.map(([x, y]) => `${(ox + x).toFixed(1)},${(128 + y).toFixed(1)}`).join(' ');
      let fill = plain[gr.kind];
      if (crossed) {
        if (gr.kind === 'biotite') fill = ['#7a5a2a', '#5f6a2e', '#8a6a3a'][Math.floor(gr.grey * 3) % 3];
        else { const v = Math.round(40 + gr.grey * 200); fill = `rgb(${v},${v},${v})`; }
      }
      gg.append(svg('polygon', { points: pts, fill, stroke: crossed ? '#222' : '#9a948a', 'stroke-width': 0.8 }));
      const cx = ox + gr.pts.reduce((a, p) => a + p[0], 0) / 4;
      const cy = 128 + gr.pts.reduce((a, p) => a + p[1], 0) / 4;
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
      if (gr.kind === 'feldspar' && !crossed) for (let i = 0; i < 7; i++) gg.append(svg('circle', { cx: cx + rng() * 18 - 9, cy: cy + rng() * 18 - 9, r: 1.2, fill: '#b8ad9a' }));
      if (gr.kind === 'biotite' && !crossed) for (let i = -2; i <= 2; i++) gg.append(line(cx - 12, cy + i * 4, cx + 12, cy + i * 4 + 3, '#5e3a1a', 0.8));
    });
    s.append(gg, svg('circle', { cx: ox, cy: 128, r: 80, fill: 'none', stroke: COL.ink, 'stroke-width': 1.5 }));
    s.append(label(ox, 40, title, { bold: true, size: 'small', anchor: 'middle' }));
    s.append(label(ox, 226, sub, { size: 'small', soft: true, anchor: 'middle' }));
  };
  view(104, false, 'One polariser', 'quartz clear, feldspar cloudy, mica brown');
  view(296, true, 'Crossed polarisers', 'greys, striped plagioclase, muddy brown mica');
  s.append(line(14, 250, 58, 250, COL.ink, 2), label(64, 254, 'about 1 mm', { size: 'small' }));
  return { node };
}

// ---------- 404: a grain between crossed polarisers ----------

export const GRAINS = [
  { name: 'Quartz', plain: '#f3f3ef', lit: '#e9e9e4', doubles: true },
  { name: 'Calcite', plain: '#f2efe6', lit: '#f1d9e6', doubles: true },
  { name: 'Garnet', plain: '#f0c9c4', lit: '#000000', doubles: false },
] as const;
/** Brightness, 0 to 1, of a doubly refracting grain at stage angle `deg` between crossed polarisers. */
export const shine = (deg: number): number => Math.sin(rad(2 * deg)) ** 2;

export const polarFigure = figure(['dark'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let at = 0;
  let deg = 30;
  let crossed = true;
  let guessed = false;

  const paint = () => {
    const gr = GRAINS[at];
    const b = gr.doubles ? shine(deg) : 0;
    const parts: SVGElement[] = [label(16, 18, crossed ? 'Between crossed polarisers' : 'With the top polariser out', { bold: true })];
    const cx = 150;
    const cy = 128;
    parts.push(svg('circle', { cx, cy, r: 92, fill: crossed ? '#0d0d0f' : '#f6f2e6', stroke: COL.ink, 'stroke-width': 1.5 }));
    const lit = crossed ? mix('#0d0d0f', gr.lit, b) : gr.plain;
    const shape = gr.name === 'Garnet'
      ? Array.from({ length: 8 }, (_, i) => { const a = rad(i * 45 + 22.5 + deg); return `${(cx + 46 * Math.cos(a)).toFixed(1)},${(cy + 46 * Math.sin(a)).toFixed(1)}`; }).join(' ')
      : [[-54, -22], [40, -34], [58, 10], [-30, 32]].map(([x, y]) => { const a = rad(deg); return `${(cx + x * Math.cos(a) - y * Math.sin(a)).toFixed(1)},${(cy + x * Math.sin(a) + y * Math.cos(a)).toFixed(1)}`; }).join(' ');
    parts.push(svg('polygon', { points: shape, fill: lit, stroke: crossed ? '#333' : '#9a948a', 'stroke-width': 1 }));
    // Crosshairs: the two polariser directions.
    parts.push(line(cx - 92, cy, cx + 92, cy, crossed ? '#555' : '#bbb', 0.8), line(cx, cy - 92, cx, cy + 92, crossed ? '#555' : '#bbb', 0.8));
    parts.push(label(260, 60, 'lower polariser: lets through', { size: 'small', soft: true }), label(260, 72, 'light vibrating left to right', { size: 'small', soft: true }));
    if (crossed) parts.push(label(260, 92, 'top polariser: only light', { size: 'small', soft: true }), label(260, 104, 'vibrating up and down', { size: 'small', soft: true }));
    parts.push(label(260, 140, `${gr.name}`, { bold: true }), label(260, 156, `stage turned ${deg}°`, { size: 'small' }));
    if (crossed) parts.push(label(260, 172, `brightness ${Math.round(b * 100)}%`, { size: 'small' }));
    redraw(g, ...parts);
    f.readout.textContent = !crossed
      ? `With one polariser, ${gr.name.toLowerCase()} shows its own colour, the same at every angle.`
      : !gr.doubles
        ? 'Garnet is a cubic mineral: light goes through it at one speed whatever its direction, so it does not turn the light, and the top polariser blocks it at every angle.'
        : b < 0.03
          ? `Dark: the grain's two directions line up with the polarisers, so the light passes through unchanged and the top polariser stops it. This happens four times a turn.`
          : `The grain splits the light into two beams vibrating at right angles, and part of each gets through the top polariser: the grain shines${at === 1 ? ' in pale, pearly colours' : ' grey-white'}.`;
    if (guessed && crossed && gr.doubles && b < 0.03) t.done();
  };

  const pick = choices(GRAINS.map((x) => x.name), (i) => { at = i; paint(); });
  const top = choices(['Top polariser in', 'Top polariser out'], (i) => { crossed = i === 0; paint(); });
  const stage = dial('Turn the stage', { value: deg, step: 5, labels: ['0°', '90°', '180°', '270°'], show: (v) => `${v}°`, onInput: (v) => { deg = v; paint(); }, color: 'cool' });
  f.controls.append(pick.node, top.node, stage.node);
  pick.pick(0);
  top.pick(0);
  guessFirst(t, f, {
    ask: 'A quartz grain sits between crossed polarisers. As the stage turns one full circle, how many times does it go dark?',
    options: ['Four times', 'Twice', 'Never'],
    answer: 0,
    why: [
      'It goes dark each time one of its two vibration directions lines up with a polariser: every quarter turn.',
      'Each of its two directions lines up with each polariser in turn, so dark comes every 90°, not every 180°.',
      'Quartz refracts doubly, so it shines at most angles but goes dark whenever its directions line up with the polarisers.',
    ],
    sliders: [stage],
    hidden: [pick.node, top.node, stage.node],
    after: () => { guessed = true; paint(); },
  });
  return f.node;
});

/** Mix two hex colours, `k` of the way from a to b. */
function mix(a: string, b: string, k: number): string {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const c = [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16).padStart(2, '0'));
  return `#${c.join('')}`;
}
