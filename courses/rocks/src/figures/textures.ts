// Lesson 12: sorting rocks by texture. Six lens views, one at a time, each a
// patch of rock about a centimetre across: the reader sorts it into one of the
// three textures (interlocking crystals, grains cemented together, aligned and
// banded), is told why, and moves to the next. Done when all six are sorted
// right; a wrong pick explains the clue and lets the reader pick again.
//
// Drawing: crystals are a jittered grid of four-sided cells, which tile with
// no gaps, as interlocking crystals do; grains are rounded pebbles or sand
// placed apart in a cement; foliated rocks are the crystal grid stretched
// along one direction, banded by row or streaked with thin dark flakes.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { redraw } from 'didactics/draw';
import { COL, choices, figure, guessFirst } from './kit';
import { frame, ink, mix, soft } from './art';

export type Texture = 'crystals' | 'grains' | 'aligned';
export const TEXTURES: Texture[] = ['crystals', 'grains', 'aligned'];
const TEXTURE_LABEL: Record<Texture, string> = { crystals: 'Interlocking crystals', grains: 'Grains cemented together', aligned: 'Aligned flakes or bands' };

type Look = { kind: 'cells'; size: number; colours: string[]; weights: number[]; stretch?: number; bands?: boolean; flakes?: boolean }
  | { kind: 'grains'; size: [number, number]; colours: string[]; cement: string };

export const SAMPLES: { name: string; texture: Texture; why: string; look: Look }[] = [
  { name: 'granite', texture: 'crystals', why: 'Pink, white, gray and black crystals fit edge to edge with no gaps: they grew together from a melt.',
    look: { kind: 'cells', size: 26, colours: ['#e3a58e', '#e6e2d6', '#c9cdd0', '#2b2a28'], weights: [0.35, 0.3, 0.25, 0.1] } },
  { name: 'sandstone', texture: 'grains', why: 'Rounded grains of sand sit apart, with paler cement filling the spaces between them.',
    look: { kind: 'grains', size: [6, 10], colours: ['#d8c49a', '#c9b282', '#e2d4b0', '#b89a6a'], cement: '#efe4cc' } },
  { name: 'gneiss', texture: 'aligned', why: 'The crystals are drawn out in one direction and sorted into light and dark bands: the rock was squeezed and heated.',
    look: { kind: 'cells', size: 12, colours: ['#e6e2d6', '#c9cdd0', '#2b2a28', '#e3a58e'], weights: [0.35, 0.25, 0.25, 0.15], stretch: 3.5, bands: true } },
  { name: 'basalt', texture: 'crystals', why: 'Tiny crystals, too small for a hand lens and seen here at stronger magnification, fit together with no grains or cement: a fine-grained rock that cooled from lava.',
    look: { kind: 'cells', size: 7, colours: ['#3a3b38', '#4a4b46', '#2b2c2a', '#5d5f55'], weights: [0.3, 0.3, 0.3, 0.1] } },
  { name: 'conglomerate', texture: 'grains', why: 'Rounded pebbles of different rocks sit in a finer sandy cement: worn by water, then stuck together.',
    look: { kind: 'grains', size: [14, 34], colours: ['#8a7a6a', '#c9b8a0', '#6a5a4a', '#a89a8a', '#e0d6c8'], cement: '#c2ab84' } },
  { name: 'schist', texture: 'aligned', why: 'Flakes of shiny mica all lie the same way, so the rock glitters on one face and splits along it.',
    look: { kind: 'cells', size: 14, colours: ['#b8b2a6', '#d4cfc4', '#9a9488'], weights: [0.4, 0.4, 0.2], stretch: 4, flakes: true } },
];

const VW = 376;
const VH = 186;

/** How long the scale bar is on each sample's view, and what it stands for. */
const BAR: [number, string][] = [[87, '1 cm'], [64, '2 mm'], [120, '1 cm'], [70, '1 mm'], [56, '2 cm'], [70, '5 mm']];

/** Fill a w×h box at (x0, y0) with four-sided cells of about sx by sy that tile with no gaps, like interlocking crystals; `fill(row)` colours each. */
export function cells(g: SVGElement, rng: () => number, x0: number, y0: number, w: number, h: number, sx: number, sy: number, fill: (row: number) => string): void {
  const cols = Math.ceil(w / sx) + 2;
  const rows = Math.ceil(h / sy) + 2;
  const P = Array.from({ length: rows + 1 }, (_, r) => Array.from({ length: cols + 1 }, () => 0).map((_, c) =>
    [x0 - sx + c * sx + (rng() - 0.5) * 0.7 * sx + (r % 2) * sx * 0.5, y0 - sy + r * sy + (rng() - 0.5) * 0.7 * sy]));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const pts = [P[r][c], P[r][c + 1], P[r + 1][c + 1], P[r + 1][c]];
      g.append(svg('polygon', { points: pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '), fill: fill(r), stroke: 'rgba(0,0,0,0.3)', 'stroke-width': sx < 6 ? 0.3 : 0.7 }));
      // A crystal big enough to see catches the light on one side.
      if (sy >= 11) {
        const [a, b, , d] = pts;
        const m = [(pts[0][0] + pts[2][0]) / 2, (pts[0][1] + pts[2][1]) / 2];
        g.append(svg('path', { d: `M${a} L${b} L${m} L${d} Z`, fill: '#ffffff', opacity: 0.16 }));
      }
    }
  }
}

export function pickColour(rng: () => number, colours: string[], weights: number[]): string {
  let r = rng();
  for (let i = 0; i < colours.length; i++) { r -= weights[i]; if (r <= 0) return colours[i]; }
  return colours[colours.length - 1];
}

/** A worn grain or pebble, lit from the upper left. */
export function pebble(x: number, y: number, rx: number, ry: number, turn: number, fill: string): SVGElement {
  return svg('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)})` },
    svg('ellipse', { rx, ry, fill, stroke: mix(fill, '#241c18', 0.45), 'stroke-width': 0.9 }),
    svg('ellipse', { cx: -rx * 0.18, cy: -ry * 0.22, rx: rx * 0.62, ry: ry * 0.5, fill: '#ffffff', opacity: 0.2 }));
}

/** A lens view of one sample, drawn from a fixed seed. */
export function drawSample(i: number, x0: number, y0: number): SVGElement[] {
  const s = SAMPLES[i];
  const rng = makeRng(100 + i);
  const out: SVGElement[] = [];
  const clip = `tex-clip-${i}`;
  const defs = svg('defs');
  const cp = svg('clipPath', { id: clip });
  cp.append(svg('rect', { x: x0, y: y0, width: VW, height: VH, rx: 10 }));
  defs.append(cp);
  out.push(defs);
  const g = svg('g', { 'clip-path': `url(#${clip})` });
  const L = s.look;
  if (L.kind === 'cells') {
    const bandRows = (r: number) => Math.floor(r / 3) % 2 === 1;
    cells(g, rng, x0, y0, VW, VH, L.size * (L.stretch ?? 1), L.size, (r) => {
      if (!L.bands) return pickColour(rng, L.colours, L.weights);
      return bandRows(r) ? (rng() < 0.8 ? '#2b2a28' : '#5d5f55') : (rng() < 0.85 ? pickColour(rng, ['#e6e2d6', '#e3a58e', '#c9cdd0'], [0.45, 0.3, 0.25]) : '#2b2a28');
    });
    if (L.flakes) {
      for (let k = 0; k < 70; k++) {
        const x = x0 + rng() * VW;
        const y = y0 + rng() * VH;
        const len = 18 + rng() * 26;
        g.append(svg('line', { x1: x, y1: y, x2: x + len, y2: y + (rng() - 0.5) * 3, stroke: rng() < 0.5 ? '#3a332c' : '#e9e6dc', 'stroke-width': 2, 'stroke-linecap': 'round' }));
      }
    }
  } else {
    g.append(svg('rect', { x: x0, y: y0, width: VW, height: VH, fill: L.cement }));
    const placed: [number, number, number][] = [];
    for (let k = 0; k < 4000 && placed.length < 600; k++) {
      const r = L.size[0] + rng() * (L.size[1] - L.size[0]);
      const x = x0 - 10 + rng() * (VW + 20);
      const y = y0 - 10 + rng() * (VH + 20);
      if (placed.some(([px, py, pr]) => Math.hypot(px - x, py - y) < (pr + r) * 0.92)) continue;
      placed.push([x, y, r]);
      g.append(pebble(x, y, r, r * (0.75 + rng() * 0.25), rng() * 180, pickColour(rng, L.colours, L.colours.map(() => 1 / L.colours.length))));
    }
  }
  out.push(g, svg('rect', { x: x0, y: y0, width: VW, height: VH, rx: 10, fill: 'none', stroke: COL.ink, 'stroke-width': 1.5 }));
  const [len, says] = BAR[i];
  const by = y0 + VH - 12;
  out.push(svg('rect', { x: x0 + VW - len - 20, y: by - 20, width: len + 14, height: 26, rx: 5, fill: '#fbf3e2', opacity: 0.92 }), svg('path', { d: `M${x0 + VW - len - 13},${by - 4} v5 h${len} v-5`, fill: 'none', stroke: COL.ink, 'stroke-width': 1.6 }), ink(x0 + VW - len / 2 - 13, by - 6, says, { as: 'note', anchor: 'middle' }));
  return out;
}

const W = 400;
const H = 252;

export const texturesFigure = figure(['sort'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let at = 0;
  const right = new Set<number>();

  const paint = () => {
    const i = Math.min(at, SAMPLES.length - 1);
    const parts: SVGElement[] = [ink(12, 24, 'Which texture?', { as: 'title' }), soft(388, 24, `rock ${i + 1} of ${SAMPLES.length}`, { anchor: 'end' }), ...drawSample(i, 12, 36)];
    // Once sorted, the rock is named and its clue said in a word or two.
    if (right.has(i)) parts.push(ink(12, 242, SAMPLES[i].name, { as: 'title' }), soft(388, 242, { crystals: 'crystals fitted edge to edge', grains: 'loose pieces held by cement', aligned: 'everything lies one way' }[SAMPLES[i].texture], { anchor: 'end' }));
    else parts.push(soft(12, 241, 'Look at the edges, the gaps and the direction.'));
    redraw(g, ...parts);
  };

  const pick = choices(TEXTURES.map((k) => TEXTURE_LABEL[k]), (i) => {
    if (at >= SAMPLES.length) return;
    const s = SAMPLES[at];
    const k = TEXTURES[i];
    if (k === s.texture) {
      right.add(at);
      paint();
      f.readout.textContent = `Right: ${s.name}. ${s.why}`;
      at += 1;
      if (at >= SAMPLES.length) {
        f.readout.textContent += ' All six sorted.';
        t.done();
      } else {
        next.disabled = false;
      }
    } else {
      f.readout.textContent = `Not ${TEXTURE_LABEL[k].toLowerCase()}. Look again: ${hint(s.texture)}`;
    }
  });
  const next = document.createElement('button');
  next.className = 'chip';
  next.type = 'button';
  next.textContent = 'Next rock';
  next.disabled = true;
  next.onclick = () => { next.disabled = true; f.readout.textContent = 'Which texture is this?'; pick.node.querySelectorAll('button').forEach((b) => b.classList.remove('on')); paint(); };
  f.controls.append(pick.node, next);
  paint();
  f.readout.textContent = 'Which texture is this?';

  guessFirst(t, f, {
    ask: 'Rock 1: is this patch made of interlocking crystals, grains cemented together, or aligned flakes or bands?',
    options: TEXTURES.map((k) => TEXTURE_LABEL[k]),
    answer: 0,
    why: [
      'The colored pieces fit edge to edge with nothing between them: crystals that grew together.',
      'There is no cement between the pieces; their edges are straight and fitted, not rounded.',
      'The pieces point every way, with no direction to them.',
    ],
    sliders: [],
    hidden: [pick.node, next],
    after: () => { pick.pick(0); },
  });
  return f.node;
});

function hint(k: Texture): string {
  return k === 'crystals'
    ? 'do the pieces fit edge to edge, with nothing between them?'
    : k === 'grains'
      ? 'are there rounded pieces with something finer filling the gaps?'
      : 'do the pieces all point the same way, or sit in stripes?';
}

