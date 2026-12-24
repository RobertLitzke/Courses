// The field guide's plates (Didactics field-guide.ts): a page of a pocket
// guide to cloth for each lesson, drawn in code in the course's look
// (figures/look.ts), so a plate costs no image file. The kinds, each fed by
// the lesson's "plate" options:
//
// `cloth`: up to four swatches seen close, on the indigo ground: a weave
//   (plain, twill, its back, satin), a knit, felt, pile loops, tapestry,
//   two embroidery stitches, a yarn (Z, S, plied), a yarn cut across, a
//   wool fiber's scales, kente strips, adire, or a pattern on squared paper
//   as it would be stored (`paper`, `cards`, `knots`).
// `steps`: a chain or a key on the linen ground: rows of a chip of dye or
//   cloth, a name and a line under it, with arrows when `chain` is true.
// `timeline`: events at their true dates, down the page.
// `bars`: a true bar chart, one bar or a range per row, with an optional
//   mark (a threshold) across all of them.
// `figure`: one of the lesson's own stills (a chart of years, an hours bar,
//   a drawing), so the plate never disagrees with the lesson.
// `layout`: the pattern pieces of a garment on a length of cloth, from the
//   cut lesson's figure, with the share of cloth each uses.
// `khipu`: pendant cords knotted with numbers, as Inca accountants tied them.
//
// Colors keep their meanings from kit.ts: warp indigo, weft pale, yarn rose,
// the dyes their own colors.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { blend } from '../../../models/diagram-art/src/tone';
import { COL } from './figures/kit';
import { linen, LIT, LOOK, stitch, strand, woven } from './figures/look';
import { knitTile, rnd, weaveTile } from './figures/cloth-art';
import { seriesStill } from './figures/series';
import { hoursStill } from './figures/hours';
import { fibresStill } from './figures/fibres';
import { sericultureStill } from './figures/sericulture';
import { polymersStill } from './figures/polymers';
import { corsetStill } from './figures/corset';
import { stitchedStill } from './figures/stitched';
import { pileStill } from './figures/pile';
import { waxprintStill } from './figures/waxprint';
import { kimonoStill } from './figures/kimono';
import { wordsStill } from './figures/words';
import { flowsStill } from './figures/flows';
import { GARMENTS, used } from './figures/layout';
import { knotsFor } from './figures/khipu';

const W = 420;
const DARK = '#0d1130';
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
/** A palette key, or a color given as it is. */
const color = (v: unknown, d: string): string => {
  const s = str(v);
  if (!s) return d;
  return (COL as Record<string, string>)[s] ?? (LIT as Record<string, string>)[s] ?? s;
};
/** Words at a size of the plate's own, in drawing units: a plate is 420 wide and shown about 300 px wide on a phone, so 15 units read at 11 px. */
function sized<T extends SVGElement>(t: T, units: number): T {
  t.style.fontSize = `calc(${units}px * var(--type, 1))`;
  return t;
}
const [BIG, MID, SMALL] = [18, 16, 15];
/** Lines of at most `width` units, at `units` a letter's size (about half a letter's width on average). */
function wrap(text: string, width: number, units: number): string[] {
  const most = Math.max(8, Math.floor(width / (units * 0.5)));
  const out: string[] = [];
  for (const word of text.split(' ')) {
    const last = out.at(-1);
    if (last !== undefined && (last + ' ' + word).length <= most) out[out.length - 1] = last + ' ' + word;
    else out.push(word);
  }
  return out;
}
let ids = 0;
const uid = (p: string) => `pl-${p}-${++ids}`;

// ---------------------------------------------------------------- cloth

interface Box { x: number; y: number; w: number; h: number }

/** A woven swatch from a rule: `up(i, j)` says whether warp `i` lies over pick `j`. Floats join into one run. */
function weave(b: Box, n: number, up: (i: number, j: number) => boolean, warp: string, weft: string): SVGElement[] {
  const p = b.w / n;
  const rows = Math.floor(b.h / p);
  const out: SVGElement[] = [svg('rect', { x: b.x, y: b.y, width: b.w, height: rows * p, fill: DARK })];
  const g = p * 0.08;
  for (let j = 0; j < rows; j++) {
    const y = b.y + j * p;
    out.push(svg('rect', { x: b.x, y: y + g, width: b.w, height: p - 2 * g, rx: p * 0.3, fill: blend(weft, DARK, 0.3) }),
      svg('rect', { x: b.x, y: y + g * 1.6, width: b.w, height: p - 3.6 * g, rx: p * 0.28, fill: weft }),
      svg('rect', { x: b.x, y: y + p * 0.2, width: b.w, height: p * 0.14, fill: '#ffffff', opacity: 0.22 }));
  }
  for (let i = 0; i < n; i++) {
    const x = b.x + i * p;
    let j = 0;
    while (j < rows) {
      if (!up(i, j)) { j++; continue; }
      let k = j;
      while (k < rows && up(i, k)) k++;
      const [y0, y1] = [b.y + j * p + (j ? g : 0), b.y + k * p - (k < rows ? g : 0)];
      out.push(svg('rect', { x: x + g, y: y0, width: p - 2 * g, height: y1 - y0, rx: p * 0.3, fill: blend(warp, DARK, 0.35) }),
        svg('rect', { x: x + g * 1.6, y: y0 + g * 0.6, width: p - 3.6 * g, height: y1 - y0 - g * 1.2, rx: p * 0.28, fill: warp }),
        svg('rect', { x: x + p * 0.22, y: y0 + p * 0.12, width: p * 0.14, height: Math.max(0, y1 - y0 - p * 0.24), rx: p * 0.07, fill: '#ffffff', opacity: 0.25 }));
      j = k;
    }
  }
  return out;
}

const RULES: Record<string, (i: number, j: number) => boolean> = {
  plain: (i, j) => (i + j) % 2 === 0,
  // Denim's 3/1: each warp over three picks and under one, stepping one thread a row.
  twill: (i, j) => (((i - j) % 4) + 4) % 4 !== 3,
  'twill-back': (i, j) => (((i - j) % 4) + 4) % 4 === 3,
  // A five-end satin: each warp over four and under one, the tie-downs scattered by a step of two.
  satin: (i, j) => (((j - 2 * i) % 5) + 5) % 5 !== 0,
};

/** One yarn standing upright, its plies slanting like the middle of a Z or an S. */
function yarnUp(cx: number, y0: number, y1: number, wide: number, dye: string, twist: 'S' | 'Z'): SVGElement[] {
  const id = uid('yc');
  const lean = twist === 'Z' ? -1 : 1;
  const out: SVGElement[] = [
    svg('defs', {}, svg('clipPath', { id }, svg('rect', { x: cx - wide / 2, y: y0, width: wide, height: y1 - y0, rx: wide / 2 }))),
    svg('rect', { x: cx - wide / 2 - 1.2, y: y0 - 1.2, width: wide + 2.4, height: y1 - y0 + 2.4, rx: wide / 2 + 1.2, fill: blend(dye, DARK, 0.5) }),
    svg('rect', { x: cx - wide / 2, y: y0, width: wide, height: y1 - y0, rx: wide / 2, fill: dye }),
  ];
  const g = svg('g', { 'clip-path': `url(#${id})` });
  const every = wide * 0.55;
  for (let y = y0 - wide; y < y1 + wide; y += every) {
    // Z: rising to the right, like the middle stroke of a Z.
    g.append(svg('line', { x1: cx - wide / 2, y1: y + (lean < 0 ? wide * 0.9 : 0), x2: cx + wide / 2, y2: y + (lean < 0 ? 0 : wide * 0.9), stroke: blend(dye, DARK, 0.45), 'stroke-width': wide * 0.12 }));
  }
  g.append(svg('rect', { x: cx - wide * 0.28, y: y0, width: wide * 0.14, height: y1 - y0, fill: '#ffffff', opacity: 0.28 }));
  out.push(g);
  return out;
}

/** Two singles twisted round each other, the ply in the opposite direction to their own twist: plied S, the crossings rising to the left. */
function pliedUp(cx: number, y0: number, y1: number, wide: number, dye: string): SVGElement[] {
  const half = wide * 1.5;
  const amp = wide * 0.42;
  const back: SVGElement[] = [];
  const front: SVGElement[] = [];
  const steps = Math.floor((y1 - y0) / half);
  for (let k = 0; k < steps; k++) {
    const [ya, yb] = [y1 - k * half, y1 - (k + 1) * half];
    for (const one of [0, 1]) {
      // Each single swings from one side to the other every half turn; the two are half a turn apart.
      const side = (k + one) % 2 ? 1 : -1;
      const [xa, xb] = [cx + side * amp, cx - side * amp];
      const d = `M${xa.toFixed(1)},${ya.toFixed(1)} C${xa.toFixed(1)},${((ya + yb) / 2).toFixed(1)} ${xb.toFixed(1)},${((ya + yb) / 2).toFixed(1)} ${xb.toFixed(1)},${yb.toFixed(1)}`;
      // In front, the strand runs from lower right to upper left, as the middle of an S.
      const shade = one ? blend(dye, DARK, 0.22) : dye;
      (side > 0 ? front : back).push(strand(d, wide * 0.72, side > 0 ? shade : blend(shade, DARK, 0.3)));
    }
  }
  return [...back, ...front];
}

/** A yarn cut across: fibers in a ring, dyed only at the surface (ring dyeing) when `ring` is set. */
function yarnEnd(cx: number, cy: number, r: number, outer: string, core: string): SVGElement[] {
  const out: SVGElement[] = [svg('circle', { cx, cy, r: r + 2, fill: DARK, opacity: 0.6 })];
  const f = r / 7.5;
  for (let k = 0; k < 260; k++) {
    const a = rnd(k) * Math.PI * 2;
    const d = Math.sqrt(rnd(k + 900)) * (r - f);
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d;
    const dyed = d > r * 0.68;
    out.push(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: f, fill: dyed ? outer : core, stroke: blend(dyed ? outer : core, DARK, 0.35), 'stroke-width': 0.5 }));
  }
  return out;
}

/** A wool fiber lying across the swatch, its scale edges pointing to the tip, on the right. */
function scales(b: Box, dye: string): SVGElement[] {
  const cy = b.y + b.h / 2;
  const t = Math.min(34, b.h * 0.34);
  const [x0, x1] = [b.x + 6, b.x + b.w - 6];
  const out: SVGElement[] = [svg('rect', { x: x0, y: cy - t / 2 - 1.5, width: x1 - x0, height: t + 3, rx: t / 2, fill: blend(dye, DARK, 0.45) }),
    svg('rect', { x: x0, y: cy - t / 2, width: x1 - x0, height: t, rx: t / 2, fill: dye })];
  for (let x = x0 + t * 0.6; x < x1 - t * 0.4; x += t * 0.62) {
    const wob = (rnd(x) - 0.5) * t * 0.18;
    out.push(svg('path', { d: `M${x + wob},${cy - t / 2 + 1} q${t * 0.32},${t / 2 - 1} 0,${t - 2}`, fill: 'none', stroke: blend(dye, DARK, 0.45), 'stroke-width': 1.3 }));
  }
  out.push(svg('rect', { x: x0 + t * 0.3, y: cy - t * 0.3, width: x1 - x0 - t * 0.6, height: t * 0.12, rx: t * 0.06, fill: '#ffffff', opacity: 0.3 }));
  out.push(sized(LOOK.pale(x0, cy + t / 2 + 20, 'root'), SMALL), sized(LOOK.pale(x1, cy + t / 2 + 20, 'tip', { anchor: 'end' }), SMALL));
  return out;
}

/** Felt: short curling fibers matted every way, too dense to see through. */
function felt(b: Box, dye: string, seed = 1): SVGElement[] {
  const out: SVGElement[] = [svg('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 3, fill: blend(dye, DARK, 0.3) })];
  const n = Math.round((b.w * b.h) / 34);
  for (let k = 0; k < n; k++) {
    const x = b.x + 4 + rnd(seed * 31 + k) * (b.w - 8);
    const y = b.y + 4 + rnd(seed * 57 + k + 400) * (b.h - 8);
    const a = rnd(k + 1700) * Math.PI * 2;
    const L = 9 + rnd(k + 2100) * 9;
    const bend = (rnd(k + 2500) - 0.5) * 12;
    const [ex, ey] = [x + Math.cos(a) * L, y + Math.sin(a) * L];
    const [mx, my] = [(x + ex) / 2 - Math.sin(a) * bend, (y + ey) / 2 + Math.cos(a) * bend];
    const light = rnd(k + 3000);
    out.push(svg('path', { d: `M${x.toFixed(1)},${y.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${Math.max(b.x, Math.min(b.x + b.w, ex)).toFixed(1)},${Math.max(b.y, Math.min(b.y + b.h, ey)).toFixed(1)}`, fill: 'none', stroke: blend(dye, light > 0.5 ? '#ffffff' : DARK, Math.abs(light - 0.5) * 0.7), 'stroke-width': 1.5, 'stroke-linecap': 'round' }));
  }
  return out;
}

/** Terry: loops of pile standing up from a ground weave, rows of them. */
function loops(b: Box, dye: string): SVGElement[] {
  const ground = weaveTile({ pitch: 6, wide: 4.6, warp: blend(dye, DARK, 0.2), weft: blend(dye, '#ffffff', 0.2), x: b.x, y: b.y });
  const out: SVGElement[] = [ground.defs, svg('rect', { x: b.x, y: b.y, width: b.w, height: b.h, fill: ground.url })];
  const s = 15;
  for (let y = b.y + s * 0.9, r = 0; y < b.y + b.h; y += s * 0.8, r++) {
    for (let x = b.x + (r % 2 ? s : s / 2); x < b.x + b.w - 4; x += s) {
      const d = `M${x - s * 0.32},${y} C${x - s * 0.5},${y - s * 0.95} ${x + s * 0.5},${y - s * 0.95} ${x + s * 0.32},${y}`;
      out.push(svg('path', { d, fill: 'none', stroke: blend(dye, DARK, 0.4), 'stroke-width': 4.6, 'stroke-linecap': 'round' }),
        svg('path', { d, fill: 'none', stroke: dye, 'stroke-width': 3.2, 'stroke-linecap': 'round' }),
        svg('path', { d, fill: 'none', stroke: '#ffffff', 'stroke-width': 0.9, opacity: 0.4, transform: 'translate(-0.6 -0.8)' }));
    }
  }
  return out;
}

/** Tapestry: weft packed so densely it hides the warp, each color turning back at the edge of its own area. */
function tapestry(b: Box, dyes: string[]): SVGElement[] {
  const out: SVGElement[] = [svg('rect', { x: b.x, y: b.y, width: b.w, height: b.h, fill: DARK })];
  const p = 3.4;
  const rows = Math.floor(b.h / p);
  const cx = b.x + b.w / 2;
  for (let j = 0; j < rows; j++) {
    const y = b.y + j * p;
    const t = j / rows;
    // A stepped diamond in the middle, a band at the foot.
    const half = (0.5 - Math.abs(t - 0.45)) * b.w * 0.9;
    const segs: [number, number, string][] = t > 0.86 ? [[b.x, b.x + b.w, dyes[2] ?? dyes[0]]]
      : half > 6 ? [[b.x, cx - half, dyes[0]], [cx - half, cx + half, dyes[1]], [cx + half, b.x + b.w, dyes[0]]] : [[b.x, b.x + b.w, dyes[0]]];
    for (const [a, z, dye] of segs) {
      const sx = Math.round((a - b.x) / 6) * 6 + b.x;
      const ex = Math.round((z - b.x) / 6) * 6 + b.x;
      if (ex - sx < 1) continue;
      out.push(svg('rect', { x: sx + 0.4, y: y + 0.3, width: ex - sx - 0.8, height: p - 0.6, rx: 1.4, fill: j % 2 ? dye : blend(dye, DARK, 0.14) }));
    }
  }
  return out;
}

/** Embroidery stitches on plain linen: a stem-stitch line, or laid threads couched down. */
function embroidery(b: Box, kind: 'stem' | 'couched', dye: string): SVGElement[] {
  const ground = weaveTile({ pitch: 4.4, wide: 3.4, warp: '#d8d2bd', weft: '#e6e0cb', x: b.x, y: b.y });
  const out: SVGElement[] = [ground.defs, svg('rect', { x: b.x, y: b.y, width: b.w, height: b.h, fill: ground.url })];
  if (kind === 'stem') {
    // Short stitches along a curve, each overlapping the one before.
    const at = (t: number): [number, number] => [b.x + 14 + t * (b.w - 28), b.y + b.h * 0.55 - Math.sin(t * Math.PI * 1.4) * b.h * 0.28];
    for (let k = 0; k < 15; k++) {
      const [x0, y0] = at(k / 15);
      const [x1, y1] = at((k + 1.6) / 15);
      const d = `M${x0.toFixed(1)},${(y0 + 3).toFixed(1)} L${x1.toFixed(1)},${(y1 - 3).toFixed(1)}`;
      out.push(svg('path', { d, stroke: blend(dye, DARK, 0.4), 'stroke-width': 5.4, 'stroke-linecap': 'round' }),
        svg('path', { d, stroke: dye, 'stroke-width': 3.8, 'stroke-linecap': 'round' }),
        svg('path', { d, stroke: '#ffffff', 'stroke-width': 1, opacity: 0.35, 'stroke-linecap': 'round', transform: 'translate(-0.5 -0.7)' }));
    }
  } else {
    const [x0, x1, y0, y1] = [b.x + 16, b.x + b.w - 16, b.y + 14, b.y + b.h - 14];
    for (let y = y0; y <= y1; y += 4.2) out.push(svg('line', { x1: x0, y1: y, x2: x1, y2: y, stroke: blend(dye, DARK, 0.25), 'stroke-width': 4.4, 'stroke-linecap': 'round' }), svg('line', { x1: x0, y1: y - 0.6, x2: x1, y2: y - 0.6, stroke: dye, 'stroke-width': 2.8, 'stroke-linecap': 'round' }));
    for (let x = x0 + 14; x < x1; x += 22) {
      out.push(svg('line', { x1: x, y1: y0 - 4, x2: x, y2: y1 + 4, stroke: blend(dye, DARK, 0.5), 'stroke-width': 3.2, 'stroke-linecap': 'round' }), svg('line', { x1: x, y1: y0 - 4, x2: x, y2: y1 + 4, stroke: blend(dye, '#ffffff', 0.2), 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
      for (let y = y0 + 6; y < y1; y += 14) out.push(svg('line', { x1: x - 3.5, y1: y, x2: x + 3.5, y2: y, stroke: '#e9e2cc', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
    }
  }
  return out;
}

/** Kente: narrow strips sewn edge to edge, each alternating warp stripes with weft-faced blocks, every other strip shifted by a block. */
function kente(b: Box, dyes: string[]): SVGElement[] {
  const n = 5;
  const sw = b.w / n;
  const blocks = 4;
  const bh = b.h / blocks;
  const out: SVGElement[] = [];
  for (let i = 0; i < n; i++) {
    const x = b.x + i * sw;
    for (let k = 0; k < blocks; k++) {
      const y = b.y + k * bh;
      if ((k + i) % 2 === 0) {
        // Weft-faced block: colored bars across, a small motif.
        out.push(svg('rect', { x, y, width: sw, height: bh, fill: dyes[1] }));
        for (let r = 0; r < 4; r++) out.push(svg('rect', { x: x + 3, y: y + 5 + r * (bh - 10) / 3.4, width: sw - 6, height: 4, fill: r % 2 ? dyes[2] : dyes[3] ?? dyes[0] }));
      } else {
        // Warp stripes, lengthwise.
        out.push(svg('rect', { x, y, width: sw, height: bh, fill: dyes[0] }));
        for (let s = 0; s < 5; s++) out.push(svg('rect', { x: x + 3 + s * (sw - 6) / 5, y, width: (sw - 6) / 10, height: bh, fill: s % 2 ? dyes[2] : dyes[3] ?? dyes[1] }));
      }
    }
    // The seam between strips.
    if (i) out.push(svg('line', { x1: x, y1: b.y, x2: x, y2: b.y + b.h, stroke: DARK, 'stroke-width': 1.6, opacity: 0.7 }));
  }
  return out;
}

/** Adire oniko: indigo with pale rings where the tied bunches kept the dye out. */
function adire(b: Box): SVGElement[] {
  const blue = woven('#1d2f6b', 3.2);
  const out: SVGElement[] = [blue.defs, svg('rect', { x: b.x, y: b.y, width: b.w, height: b.h, fill: blue.url })];
  const s = 34;
  for (let y = b.y + s / 2, r = 0; y < b.y + b.h; y += s * 0.86, r++) {
    for (let x = b.x + (r % 2 ? s : s / 2); x < b.x + b.w - 6; x += s) {
      out.push(svg('circle', { cx: x, cy: y, r: 10, fill: 'none', stroke: '#c9d3ea', 'stroke-width': 2.4, opacity: 0.9 }),
        svg('circle', { cx: x, cy: y, r: 4.6, fill: 'none', stroke: '#c9d3ea', 'stroke-width': 1.6, opacity: 0.75 }),
        svg('circle', { cx: x, cy: y, r: 1.6, fill: '#c9d3ea', opacity: 0.8 }));
    }
  }
  return out;
}

/** A pattern as it is stored: squares on point paper, holes in a chain of punched cards, or knots in a carpet. */
function grid(b: Box, rows: string[], style: 'paper' | 'cards' | 'knots', dyes: string[]): SVGElement[] {
  const n = Math.max(1, ...rows.map((r) => r.length));
  const cell = Math.min(b.w / n, b.h / rows.length);
  const [gx, gy] = [b.x + (b.w - cell * n) / 2, b.y + (b.h - cell * rows.length) / 2];
  const out: SVGElement[] = [];
  if (style === 'cards') {
    rows.forEach((r, j) => {
      const y = gy + j * cell;
      out.push(svg('rect', { x: gx - 4, y: y + 0.6, width: cell * n + 8, height: cell - 1.2, rx: 1.5, fill: '#d9c9a3', stroke: '#9c8a62', 'stroke-width': 0.6 }));
      [...r].forEach((ch, i) => { if (ch !== '.') out.push(svg('circle', { cx: gx + (i + 0.5) * cell, cy: y + cell / 2, r: cell * 0.3, fill: DARK })); });
    });
    // The laces that tie the cards into a chain.
    for (const x of [gx - 1, gx + cell * n + 1]) out.push(svg('line', { x1: x, y1: gy, x2: x, y2: gy + cell * rows.length, stroke: '#7d6b45', 'stroke-width': 1.4, 'stroke-dasharray': '3 3' }));
    return out;
  }
  out.push(svg('rect', { x: gx, y: gy, width: cell * n, height: cell * rows.length, fill: style === 'knots' ? dyes[0] : '#eef0ea' }));
  rows.forEach((r, j) => [...r].forEach((ch, i) => {
    const k = '.123456789'.indexOf(ch);
    const dye = ch === '#' ? dyes[1] : k > 0 ? dyes[k] ?? dyes[1] : null;
    if (!dye) return;
    if (style === 'knots') out.push(svg('rect', { x: gx + i * cell + 0.25, y: gy + j * cell + 0.25, width: cell - 0.5, height: cell - 0.5, rx: cell * 0.28, fill: dye }));
    else out.push(svg('rect', { x: gx + i * cell, y: gy + j * cell, width: cell, height: cell, fill: dye }));
  }));
  if (style === 'paper' || cell > 7) {
    const lines: string[] = [];
    for (let i = 0; i <= n; i++) lines.push(`M${gx + i * cell},${gy} V${gy + cell * rows.length}`);
    for (let j = 0; j <= rows.length; j++) lines.push(`M${gx},${gy + j * cell} H${gx + cell * n}`);
    out.push(svg('path', { d: lines.join(' '), stroke: style === 'paper' ? '#7a8aa8' : DARK, 'stroke-width': style === 'paper' ? 0.6 : 0.5, opacity: style === 'paper' ? 0.7 : 0.35, fill: 'none' }));
  }
  return out;
}

/** A rosette sampled on `n` by `n` squares, as a knotted design would be charted: 1 the field, 2 the petals, 3 the heart. */
function rosette(n: number): string[] {
  return Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, i) => {
    const [x, y] = [(i + 0.5) / n - 0.5, (j + 0.5) / n - 0.5];
    const r = Math.hypot(x, y);
    const a = Math.atan2(y, x);
    if (r < 0.1) return '3';
    if (r < 0.2 + 0.17 * Math.abs(Math.cos(a * 3))) return '2';
    if (r > 0.44 && r < 0.49) return '3';
    return '1';
  }).join(''));
}

type Swatch = Record<string, unknown>;

/** One swatch drawn into its box. */
function swatch(s: Swatch, b: Box): SVGElement[] {
  const kind = str(s.kind, 'plain');
  const warp = color(s.warp, LIT.warp);
  const weft = color(s.weft, LIT.weft);
  const dye = color(s.color, LIT.yarn);
  const dyes = list(s.colors).map((c) => color(c, LIT.yarn));
  if (kind in RULES) return weave(b, num(s.threads, 12), RULES[kind], warp, weft);
  if (kind === 'knit') {
    const k = knitTile(16, 14, dye, b.x, b.y);
    return [k.defs, svg('rect', { x: b.x, y: b.y, width: b.w, height: b.h, fill: k.url })];
  }
  if (kind === 'felt') return felt(b, dye);
  if (kind === 'loops') return loops(b, dye);
  if (kind === 'tapestry') return tapestry(b, dyes.length ? dyes : [LIT.weft, COL.madder, LIT.warp]);
  if (kind === 'stem' || kind === 'couched') return embroidery(b, kind, dye);
  if (kind === 'kente') return kente(b, dyes.length ? dyes : [COL.gold, '#2f7a4a', COL.madder, '#1b1b1b']);
  if (kind === 'adire') return adire(b);
  if (kind === 'scales') return scales(b, dye);
  if (kind === 'Z' || kind === 'S') return yarnUp(b.x + b.w / 2, b.y + 6, b.y + b.h - 6, Math.min(30, b.w * 0.3), dye, kind);
  if (kind === 'plied') return pliedUp(b.x + b.w / 2, b.y + 6, b.y + b.h - 6, Math.min(24, b.w * 0.24), dye);
  if (kind === 'end') return yarnEnd(b.x + b.w / 2, b.y + b.h / 2, Math.min(b.w, b.h) * 0.42, color(s.outer, LIT.warp), color(s.core, '#f1ecdf'));
  if (kind === 'paper' || kind === 'cards' || kind === 'knots') {
    const rows = s.rosette ? rosette(num(s.rosette, 12)) : list(s.rows).map(String);
    return grid(b, rows, kind, dyes.length ? dyes : ['#c8b48a', COL.madder, '#e9dfc4', '#24315f']);
  }
  throw new Error(`No swatch ${kind}`);
}

const cloth: PlateDrawing = (o) => {
  const all = list(o.swatches).map(rec).slice(0, 4);
  const n = all.length;
  const cols = n === 4 ? 2 : n;
  const rowsOf = Math.ceil(n / cols);
  const gap = 18;
  const cw = (W - gap * (cols + 1)) / cols;
  const ch = num(o.height, n === 1 ? 230 : cols === 3 ? 150 : 150);
  const notes = all.map((s) => (s.note ? wrap(str(s.note), cw + 6, SMALL) : []));
  const label = 30 + Math.max(0, ...notes.map((n) => n.length)) * 18;
  const H = gap + rowsOf * (ch + label);
  const art = sheet(W, H, ...LOOK.dusk, LOOK.grain);
  all.forEach((s, k) => {
    const [c, r] = [k % cols, Math.floor(k / cols)];
    const b: Box = { x: gap + c * (cw + gap), y: gap + r * (ch + label), w: cw, h: ch };
    const id = uid('sw');
    const g = svg('g', { 'clip-path': `url(#${id})` }, ...swatch(s, b));
    art.svg.append(svg('defs', {}, svg('clipPath', { id }, svg('rect', { x: b.x, y: b.y, width: b.w, height: b.h + 22, rx: 6 }))), g);
    const cx = b.x + b.w / 2;
    if (s.name) art.svg.append(sized(LOOK.cream(cx, b.y + ch + 22, str(s.name), { anchor: 'middle' }), MID));
    notes[k].forEach((t, i) => art.svg.append(sized(LOOK.pale(cx, b.y + ch + 41 + i * 18, t, { anchor: 'middle' }), SMALL)));
  });
  art.svg.setAttribute('aria-label', all.map((s) => str(s.name)).filter(Boolean).join(', '));
  return art.node;
};

// ---------------------------------------------------------------- steps

const steps: PlateDrawing = (o) => {
  const rows = list(o.rows).map(rec);
  const chain = o.chain === true;
  const lead = rows.some((r) => r.color || r.mark) ? 66 : 20;
  const subs = (r: Record<string, unknown>) => wrap((Array.isArray(r.sub) ? r.sub.map(String).join(' ') : str(r.sub)), W - lead - 14, SMALL);
  const names = (r: Record<string, unknown>) => wrap(str(r.name), W - lead - 14, MID);
  const tall = (r: Record<string, unknown>) => Math.max(36, 6 + names(r).length * 20 + subs(r).length * 18);
  const gap = chain ? 24 : 12;
  const H = 22 + rows.reduce((a, r) => a + tall(r), 0) + gap * (rows.length - 1) + 12;
  const art = sheet(W, H, ...LOOK.paper, LOOK.grain);
  art.svg.append(linen(W, H));
  let y = 22;
  rows.forEach((r, k) => {
    const chip = r.color ? color(r.color, COL.ink) : null;
    const cy = y + 14;
    if (chip) {
      const fill = woven(chip, 3);
      art.svg.append(fill.defs, svg('rect', { x: 18, y: cy - 17, width: 34, height: 34, rx: 6, fill: fill.url, stroke: LOOK.deep(chip), 'stroke-width': 1 }));
    } else if (r.mark) {
      art.svg.append(svg('circle', { cx: 35, cy, r: 16, fill: '#ffffff', opacity: 0.7, stroke: LOOK.color.ink, 'stroke-width': 1.2 }), sized(LOOK.ink(35, cy + 5.5, str(r.mark), { anchor: 'middle' }), MID));
    }
    const nm = names(r);
    nm.forEach((t, i) => art.svg.append(sized(LOOK.ink(lead, y + 12 + i * 20, t, { as: 'title' }), MID)));
    subs(r).forEach((t, i) => art.svg.append(sized(LOOK.soft(lead, y + 12 + nm.length * 20 + i * 18, t), SMALL)));
    y += tall(r);
    if (chain && k < rows.length - 1) {
      const [a, z] = [y - 2, y + gap - 4];
      art.svg.append(svg('path', { d: `M35,${a} V${z}`, stroke: LOOK.color.soft, 'stroke-width': 1.6 }), svg('path', { d: `M30,${z - 5} L35,${z + 1} L40,${z - 5}`, fill: 'none', stroke: LOOK.color.soft, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }));
    }
    y += gap;
  });
  art.svg.setAttribute('aria-label', rows.map((r) => str(r.name)).join(', '));
  return art.node;
};

// ---------------------------------------------------------------- timeline

const year = (y: number) => (y < 0 ? `${-y} BC` : String(y));

const timeline: PlateDrawing = (o) => {
  const from = num(o.from);
  const to = num(o.to, from + 100);
  const events = list(o.events).map((e) => { const a = list(e); return { at: num(a[0]), name: String(a[1] ?? ''), end: typeof a[2] === 'number' ? a[2] : undefined }; });
  const span = num(o.height, 320);
  const [top, X] = [26, 66];
  const tx = X + 30;
  const Y = (t: number) => top + ((t - from) / (to - from)) * span;
  const when = (e: (typeof events)[number]) => (e.end !== undefined ? `${year(e.at)} to ${e.end}` : year(e.at));
  const lines = events.map((e) => wrap(`${when(e)}  ${e.name}`, W - tx - 12, SMALL));
  // Names are pushed apart where dates crowd, with a leader back to the date.
  const places: number[] = [];
  events.forEach((e, k) => places.push(Math.max(Y(e.at) + 5, k ? places[k - 1] + lines[k - 1].length * 18 + 6 : -99)));
  const H = Math.max(top + span, places.at(-1)! + lines.at(-1)!.length * 18) + 18;
  const art = sheet(W, H, ...LOOK.paper, LOOK.grain);
  art.svg.append(linen(W, H), strand(`M${X},${top - 8} V${top + span + 8}`, 6, COL.weft));
  for (const t of list(o.ticks).map((v) => num(v))) art.svg.append(svg('line', { x1: X - 7, y1: Y(t), x2: X - 3, y2: Y(t), stroke: LOOK.color.soft, 'stroke-width': 1 }), sized(LOOK.soft(X - 10, Y(t) + 5, year(t), { anchor: 'end' }), SMALL));
  events.forEach((e, k) => {
    const y = Y(e.at);
    const ty = places[k];
    if (e.end !== undefined) art.svg.append(svg('rect', { x: X - 5, y, width: 10, height: Math.max(3, Y(e.end) - y), rx: 4, fill: COL.yarn, opacity: 0.85 }));
    art.svg.append(svg('circle', { cx: X, cy: y, r: 5, fill: COL.yarn, stroke: '#ffffff', 'stroke-width': 1.5 }),
      svg('path', { d: `M${X + 8},${y} L${X + 18},${ty - 5} H${tx - 4}`, fill: 'none', stroke: LOOK.color.soft, 'stroke-width': 1 }));
    lines[k].forEach((t, i) => {
      if (i) { art.svg.append(sized(LOOK.soft(tx, ty + i * 18, t), SMALL)); return; }
      const head = when(e);
      art.svg.append(sized(LOOK.ink(tx, ty, head), SMALL), sized(LOOK.soft(tx + head.length * SMALL * 0.58 + 6, ty, t.slice(head.length).trim()), SMALL));
    });
  });
  art.svg.setAttribute('aria-label', events.map((e) => `${year(e.at)} ${e.name}`).join('; '));
  return art.node;
};

// ---------------------------------------------------------------- bars

const fmt = (v: number) => v.toLocaleString('en-US');

const bars: PlateDrawing = (o) => {
  const rows = list(o.rows).map(rec);
  const max = num(o.max, Math.max(...rows.map((r) => { const v = list(r.value); return v.length ? num(v[1]) : num(r.value); })));
  const [X0, X1] = [20, 396];
  const ROW = 58;
  const top = o.title ? 60 : 24;
  const H = top + rows.length * ROW + (o.mark ? 36 : 4) + 14;
  const art = sheet(W, H, ...LOOK.paper, LOOK.grain);
  art.svg.append(linen(W, H));
  if (o.title) art.svg.append(sized(LOOK.ink(X0, 28, str(o.title), { as: 'title' }), BIG), sized(LOOK.soft(X0, 47, str(o.unit)), SMALL));
  const X = (v: number) => X0 + ((X1 - X0) * v) / max;
  rows.forEach((r, k) => {
    const y = top + k * ROW;
    const c = color(r.color, COL.cloth);
    const fill = woven(c, 3.4);
    const v = list(r.value);
    const [a, z] = v.length ? [num(v[0]), num(v[1])] : [0, num(r.value)];
    const shown = str(r.show, v.length ? `${fmt(a)} to ${fmt(z)}` : fmt(z));
    art.svg.append(fill.defs, sized(LOOK.ink(X0, y + 14, str(r.name)), MID), sized(LOOK.ink(X1, y + 14, shown, { anchor: 'end', color: LOOK.deep(c) }), MID),
      svg('rect', { x: X0, y: y + 22, width: X1 - X0, height: 18, rx: 3, fill: '#ffffff', opacity: 0.5 }),
      svg('rect', { x: X(a), y: y + 22, width: Math.max(3, X(z) - X(a)), height: 18, rx: 3, fill: fill.url, stroke: LOOK.deep(c), 'stroke-width': 0.9 }));
    if (r.open === true) art.svg.append(svg('path', { d: `M${X(z) + 4},${y + 25} l7,6 l-7,6`, fill: 'none', stroke: LOOK.deep(c), 'stroke-width': 1.6 }));
  });
  if (o.mark) {
    const m = rec(o.mark);
    const x = X(num(m.at));
    const y1 = top + rows.length * ROW + 4;
    art.svg.append(stitch([[x, top + 14], [x, y1]], COL.bad, { wide: 1.6 }), sized(LOOK.ink(x, y1 + 20, str(m.name), { anchor: 'middle', color: LOOK.deep(COL.bad) }), MID));
  }
  art.svg.setAttribute('aria-label', str(o.title, rows.map((r) => str(r.name)).join(', ')));
  return art.node;
};

// ---------------------------------------------------------------- figure

type Still = (options: Record<string, unknown>) => { node: HTMLElement };
const STILLS: Record<string, Still> = {
  series: (o) => seriesStill(undefined, undefined, o as never),
  hours: (o) => hoursStill(undefined, undefined, o as never),
  fibres: () => fibresStill(),
  sericulture: () => sericultureStill(),
  polymers: () => polymersStill(),
  corset: () => corsetStill(),
  stitched: () => stitchedStill(),
  pile: () => pileStill(),
  waxprint: () => waxprintStill(),
  kimono: () => kimonoStill(),
  words: () => wordsStill(),
  flows: () => flowsStill(),
};

const figure: PlateDrawing = (o) => {
  const make = STILLS[str(o.figure)];
  if (!make) throw new Error(`No still ${str(o.figure)}`);
  const { node } = make(rec(o.options));
  // The drawing alone, without the still's frame round it.
  return node.querySelector('.fig-drawing') ?? node;
};

// ---------------------------------------------------------------- layout

const layout: PlateDrawing = (o) => {
  const names = list(o.garments).map(String);
  const chosen = names.length ? GARMENTS.filter((g) => names.includes(g.name)) : GARMENTS;
  const WIDTH = 70;
  const long = Math.max(...GARMENTS.map((g) => Math.max(...g.pieces.flat().map(([x]) => x))));
  const sc = (W - 40) / long;
  const row = WIDTH * sc + 66;
  const H = 18 + chosen.length * row;
  const art = sheet(W, H, ...LOOK.paper, LOOK.grain);
  const cloth = woven(COL.cloth, 3.4);
  art.svg.append(linen(W, H), cloth.defs);
  chosen.forEach((g, k) => {
    const y = 18 + k * row;
    const len = Math.max(...g.pieces.flat().map(([x]) => x));
    art.svg.append(sized(LOOK.ink(20, y + 14, g.name, { as: 'title' }), MID), sized(LOOK.soft(20, y + 32, g.when), SMALL),
      sized(LOOK.ink(W - 20, y + 14, `uses ${Math.round(used(g) * 100)}% of the cloth`, { anchor: 'end' }), SMALL));
    const top = y + 40;
    art.svg.append(svg('rect', { x: 20, y: top, width: len * sc, height: WIDTH * sc, fill: '#ffffff', opacity: 0.55 }),
      stitch([[20, top], [20 + len * sc, top], [20 + len * sc, top + WIDTH * sc], [20, top + WIDTH * sc]], LOOK.color.soft, { closed: true, wide: 1.1 }));
    for (const p of g.pieces) art.svg.append(svg('path', { d: `M${p.map(([x, yy]) => `${(20 + x * sc).toFixed(1)},${(top + yy * sc).toFixed(1)}`).join(' L')} Z`, fill: cloth.url, opacity: 0.85, stroke: '#ffffff', 'stroke-width': 1.2 }));
  });
  art.svg.setAttribute('aria-label', 'Pattern pieces on a length of cloth');
  return art.node;
};

// ---------------------------------------------------------------- khipu

const khipu: PlateDrawing = (o) => {
  const values = list(o.values).map((v) => num(v)).slice(0, 5);
  const H = 320;
  const art = sheet(W, H, ...LOOK.dusk, LOOK.grain);
  const tiers = [232, 178, 124, 70];
  const places = ['units', 'tens', 'hundreds', 'thousands'];
  const dyes = ['#b9824e', '#c0697b', '#e6dcc2', '#7f9a62', '#5d93c9'];
  const x0 = 130;
  const step = (W - x0 - 30) / Math.max(1, values.length - 1);
  art.svg.append(strand(`M40,36 C150,26 300,26 ${W - 14},36`, 8, '#d8c7a0'));
  tiers.forEach((y, i) => art.svg.append(sized(LOOK.pale(14, y + 5, places[i]), SMALL), stitch([[14, y + 27], [W - 14, y + 27]], LOOK.color.pale, { wide: 0.9, opacity: 0.3 })));
  values.forEach((v, k) => {
    const x = x0 + k * step;
    const dye = dyes[k % dyes.length];
    art.svg.append(strand(`M${x},33 V268`, 5, dye));
    for (const knot of knotsFor(v)) {
      const y = tiers[knot.place];
      if (knot.kind === 'single') {
        for (let c = 0; c < knot.count; c++) {
          const ky = y - (knot.count - 1) * 4.5 + c * 9;
          art.svg.append(svg('ellipse', { cx: x, cy: ky, rx: 6.4, ry: 4.2, fill: blend(dye, DARK, 0.35) }), svg('ellipse', { cx: x - 0.6, cy: ky - 0.8, rx: 5, ry: 2.8, fill: blend(dye, '#ffffff', 0.15) }));
        }
      } else if (knot.kind === 'long') {
        const h = 8 + knot.count * 5;
        art.svg.append(svg('rect', { x: x - 6, y: y - h / 2, width: 12, height: h, rx: 5, fill: blend(dye, DARK, 0.35) }));
        for (let c = 0; c < knot.count; c++) art.svg.append(svg('path', { d: `M${x - 5},${y - h / 2 + 4 + c * 5} l10,3`, stroke: blend(dye, '#ffffff', 0.25), 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
      } else {
        art.svg.append(svg('path', { d: `M${x},${y - 10} c9,4 9,9 0,10 c-9,1 -9,6 0,10 M${x},${y - 10} c-9,4 -9,9 0,10 c9,1 9,6 0,10`, fill: 'none', stroke: blend(dye, DARK, 0.3), 'stroke-width': 3.6 }));
      }
    }
    art.svg.append(sized(LOOK.cream(x, 302, fmt(v), { anchor: 'middle', as: 'title' }), BIG));
  });
  art.svg.setAttribute('aria-label', `Khipu cords reading ${values.join(', ')}`);
  return art.node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { cloth, steps, timeline, bars, figure, layout, khipu };
