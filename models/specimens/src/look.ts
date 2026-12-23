// How a stone looks, and a drawing of it. No photos: every specimen is drawn
// from a short description (a ground colour, the grains in it, bands, holes,
// a crystal shape, a sheen), so one species can be drawn fresh, weathered or
// in an odd colour, and the same drawing can be shown wet or through a lens.
// The drawing is seeded, so a specimen looks the same each time.

import { svg } from 'didactics/dom';
import { makeRng, type Rng } from 'didactics/rng';

export interface Grains {
  color: string;
  /** Share of the surface, 0 to 1. */
  share: number;
  /** Size as a share of the stone's width. */
  size: number;
  shape: 'block' | 'flake' | 'glass' | 'round' | 'needle' | 'speck';
}

export interface Look {
  base: string;
  grains?: Grains[];
  bands?: { colors: string[]; width: number; wavy?: boolean };
  /** Fine parallel sheen lines of a foliated rock, 0 to 1. */
  foliation?: number;
  /** Share of the surface in gas holes. */
  holes?: number;
  /** Shells and other fossils, 0 to 1. */
  fossils?: number;
  sheen?: 'metal' | 'glass' | 'dull' | 'pearl' | 'silk' | 'wax' | 'adamant';
  /** Light shows through it. */
  translucent?: boolean;
  /** A crystal's outline instead of a pebble's. */
  crystal?: 'cube' | 'prism' | 'rhomb' | 'octa' | 'dodeca' | 'block' | 'sheets' | 'blade';
  /** Fine parallel lines (striations) on faces. */
  striped?: boolean;
  /** A coloured flash at one angle (labradorite, opal). */
  flash?: string;
  /** A surface tarnish colour. */
  tarnish?: string;
  /** A crust of another colour (flint's chalk, a meteorite's fusion crust). */
  rind?: string;
}

/** How a specimen is being looked at. */
export interface View {
  /** Weathered surface: a dull crust over everything, unless wet. */
  weathered?: boolean;
  /** Sprayed with water: colours deepen and the crust mostly vanishes. */
  wet?: boolean;
  /** Magnified, as through a 10x lens. */
  lens?: boolean;
  /** Turned so a flash shows. */
  tilted?: boolean;
  /** What comes back as it turns in the light: a whole flat face, scattered glints, or a curved gleam. */
  shine?: 'flat' | 'sheets' | 'specks' | 'shell' | 'dull';
  /** Lit from the upper left, with the far side in shade, so it looks solid. */
  lit?: boolean;
}

let clipIds = 0;

/** A pebble's outline: a rounded, slightly irregular blob. */
function pebble(rng: Rng, cx: number, cy: number, rx: number, ry: number): string {
  const n = 14;
  const pts: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const f = 0.88 + rng() * 0.16;
    pts.push([cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]);
  }
  // A closed smooth curve through the points (Catmull-Rom as cubic Béziers).
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let k = 0; k < n; k++) {
    const p0 = pts[(k - 1 + n) % n];
    const p1 = pts[k];
    const p2 = pts[(k + 1) % n];
    const p3 = pts[(k + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d + ' Z';
}

/** A crystal's outline, roughly as it sits on a table, in a box w by h centred at cx, cy. */
function crystalPath(kind: NonNullable<Look['crystal']>, cx: number, cy: number, w: number, h: number): { outline: string; edges: string } {
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  const P = (fx: number, fy: number) => `${(x0 + fx * w).toFixed(1)} ${(y0 + fy * h).toFixed(1)}`;
  switch (kind) {
    case 'cube':
      return { outline: `M${P(0.15, 0.3)} L${P(0.45, 0.12)} L${P(0.9, 0.22)} L${P(0.9, 0.78)} L${P(0.6, 0.95)} L${P(0.15, 0.85)} Z`, edges: `M${P(0.15, 0.3)} L${P(0.6, 0.4)} L${P(0.9, 0.22)} M${P(0.6, 0.4)} L${P(0.6, 0.95)}` };
    case 'rhomb':
      return { outline: `M${P(0.05, 0.5)} L${P(0.35, 0.12)} L${P(0.95, 0.2)} L${P(0.7, 0.6)} L${P(0.65, 0.92)} L${P(0.05, 0.85)} Z`, edges: `M${P(0.05, 0.5)} L${P(0.7, 0.6)} M${P(0.7, 0.6)} L${P(0.95, 0.2)}` };
    case 'octa':
      return { outline: `M${P(0.5, 0.02)} L${P(0.95, 0.5)} L${P(0.5, 0.98)} L${P(0.05, 0.5)} Z`, edges: `M${P(0.5, 0.02)} L${P(0.42, 0.56)} L${P(0.5, 0.98)} M${P(0.05, 0.5)} L${P(0.42, 0.56)} L${P(0.95, 0.5)}` };
    case 'dodeca':
      return { outline: `M${P(0.3, 0.05)} L${P(0.7, 0.05)} L${P(0.95, 0.35)} L${P(0.95, 0.65)} L${P(0.7, 0.95)} L${P(0.3, 0.95)} L${P(0.05, 0.65)} L${P(0.05, 0.35)} Z`, edges: `M${P(0.3, 0.05)} L${P(0.5, 0.4)} L${P(0.7, 0.05)} M${P(0.5, 0.4)} L${P(0.5, 0.72)} L${P(0.05, 0.65)} M${P(0.5, 0.72)} L${P(0.95, 0.65)}` };
    case 'prism':
      return { outline: `M${P(0.3, 0.98)} L${P(0.3, 0.3)} L${P(0.5, 0.02)} L${P(0.7, 0.3)} L${P(0.7, 0.98)} Z`, edges: `M${P(0.3, 0.3)} L${P(0.47, 0.34)} L${P(0.7, 0.3)} M${P(0.47, 0.34)} L${P(0.5, 0.02)} M${P(0.47, 0.34)} L${P(0.47, 0.98)}` };
    case 'blade':
      return { outline: `M${P(0.1, 0.75)} L${P(0.75, 0.1)} L${P(0.92, 0.25)} L${P(0.27, 0.92)} Z`, edges: `M${P(0.18, 0.8)} L${P(0.8, 0.18)}` };
    case 'sheets':
      return { outline: `M${P(0.1, 0.35)} L${P(0.8, 0.2)} L${P(0.92, 0.6)} L${P(0.22, 0.8)} Z`, edges: `M${P(0.12, 0.42)} L${P(0.82, 0.27)} M${P(0.14, 0.5)} L${P(0.85, 0.36)} M${P(0.17, 0.6)} L${P(0.88, 0.46)}` };
    case 'block':
    default:
      return { outline: `M${P(0.1, 0.25)} L${P(0.6, 0.1)} L${P(0.92, 0.3)} L${P(0.85, 0.85)} L${P(0.3, 0.92)} L${P(0.06, 0.7)} Z`, edges: `M${P(0.1, 0.25)} L${P(0.42, 0.42)} L${P(0.92, 0.3)} M${P(0.42, 0.42)} L${P(0.3, 0.92)}` };
  }
}

/** Mix two #rrggbb colours: t = 0 gives a, 1 gives b. */
export function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

/** The dull crust a stone gets from years outdoors: its colour pulled toward a brownish grey. */
const RIND = '#8f857a';

/**
 * Draw a specimen of `look` in a box `size` wide, centred at (cx, cy), as an
 * SVG group. `seed` fixes its shape and grains. A crystal look draws a
 * crystal; anything else a pebble.
 */
export function drawStone(look: Look, o: { cx: number; cy: number; size: number; seed: number; view?: View }): SVGElement {
  const rng = makeRng(o.seed);
  const v = o.view ?? {};
  const zoom = v.lens ? 3 : 1;
  const { cx, cy, size } = o;
  const g = svg('g');
  const id = `stone${++clipIds}`;
  const shape = look.crystal && !v.lens
    ? crystalPath(look.crystal, cx, cy, size, size * 0.85)
    : { outline: v.lens ? `M${cx - size / 2} ${cy} A${size / 2} ${size / 2} 0 1 0 ${cx + size / 2} ${cy} A${size / 2} ${size / 2} 0 1 0 ${cx - size / 2} ${cy} Z` : pebble(rng, cx, cy, size / 2, size * 0.37), edges: '' };
  g.append(svg('clipPath', { id }, svg('path', { d: shape.outline })));
  const inside = svg('g', { 'clip-path': `url(#${id})` });
  const darken = v.wet ? 0.18 : 0;
  const base = darken ? mix(look.base, '#000000', darken) : look.base;
  inside.append(svg('rect', { x: cx - size, y: cy - size, width: size * 2, height: size * 2, fill: base }));

  // Bands: stripes across the stone, straight or wavy.
  if (look.bands) {
    const bw = look.bands.width * size * zoom;
    let k = 0;
    for (let y = cy - size; y < cy + size; y += bw, k++) {
      const c = look.bands.colors[k % look.bands.colors.length];
      if (look.bands.wavy) {
        const a = bw * 0.6;
        const ph = rng() * 6;
        let d = `M${cx - size} ${y}`;
        for (let x = cx - size; x <= cx + size; x += size / 10) d += ` L${x.toFixed(1)} ${(y + Math.sin(x / (size / 4) + ph) * a).toFixed(1)}`;
        d += ` L${cx + size} ${y + bw + 1} L${cx - size} ${y + bw + 1} Z`;
        inside.append(svg('path', { d, fill: darken ? mix(c, '#000000', darken) : c }));
      } else {
        inside.append(svg('rect', { x: cx - size, y, width: size * 2, height: bw + 0.5, fill: darken ? mix(c, '#000000', darken) : c, transform: `rotate(-8 ${cx} ${cy})` }));
      }
    }
  }
  // Grains: blocks, glassy lumps, flakes, needles, round grains, specks.
  for (const gr of look.grains ?? []) {
    const s = gr.size * size * zoom;
    const area = size * size * 0.8;
    const count = Math.min(400, Math.round((gr.share * area) / Math.max(s * s * 0.6, 1)));
    const c = darken ? mix(gr.color, '#000000', darken) : gr.color;
    for (let k = 0; k < count; k++) {
      const x = cx + (rng() - 0.5) * size * 1.1;
      const y = cy + (rng() - 0.5) * size * 0.9;
      const turn = rng() * 180;
      const sz = s * (0.6 + rng() * 0.8);
      if (gr.shape === 'speck') inside.append(svg('circle', { cx: x, cy: y, r: Math.max(0.6, sz / 2), fill: c }));
      else if (gr.shape === 'round') inside.append(svg('ellipse', { cx: x, cy: y, rx: sz / 2, ry: sz * 0.38, fill: c, transform: `rotate(${turn} ${x} ${y})`, stroke: mix(c, '#000000', 0.2), 'stroke-width': 0.4 }));
      else if (gr.shape === 'needle') inside.append(svg('rect', { x: x - sz / 2, y: y - sz / 8, width: sz, height: sz / 4, fill: c, transform: `rotate(${turn} ${x} ${y})` }));
      else if (gr.shape === 'flake') inside.append(svg('polygon', { points: `${x - sz / 2},${y} ${x},${y - sz / 3} ${x + sz / 2},${y} ${x},${y + sz / 3}`, fill: c, transform: `rotate(${turn} ${x} ${y})` }));
      else {
        // A block or a glassy lump: an irregular polygon. Blocks get a light cleavage face.
        const pts: string[] = [];
        const n = gr.shape === 'glass' ? 7 : 5;
        for (let j = 0; j < n; j++) {
          const a = (j / n) * Math.PI * 2 + turn;
          const f = 0.6 + rng() * 0.4;
          pts.push(`${(x + Math.cos(a) * sz * f / 2).toFixed(1)},${(y + Math.sin(a) * sz * f / 2).toFixed(1)}`);
        }
        inside.append(svg('polygon', { points: pts.join(' '), fill: c }));
        if (gr.shape === 'block' && v.tilted && rng() < 0.35) inside.append(svg('polygon', { points: pts.join(' '), fill: '#ffffff', opacity: 0.55 }));
        if (gr.shape === 'glass') inside.append(svg('polygon', { points: pts.join(' '), fill: '#ffffff', opacity: 0.12 }));
      }
    }
  }
  // Fossils: little ribbed shells and crinoid discs.
  if (look.fossils) {
    const n = Math.round(look.fossils * 18);
    for (let k = 0; k < n; k++) {
      const x = cx + (rng() - 0.5) * size;
      const y = cy + (rng() - 0.5) * size * 0.7;
      const s = size * (0.05 + rng() * 0.06) * zoom;
      if (rng() < 0.6) {
        inside.append(svg('path', { d: `M${x - s} ${y} A${s} ${s} 0 0 1 ${x + s} ${y} Z`, fill: mix(look.base, '#ffffff', 0.35), stroke: mix(look.base, '#000000', 0.35), 'stroke-width': 0.8 }));
        for (let j = -2; j <= 2; j++) inside.append(svg('line', { x1: x, y1: y, x2: x + (j * s) / 2.4, y2: y - s * 0.85, stroke: mix(look.base, '#000000', 0.3), 'stroke-width': 0.5 }));
      } else {
        inside.append(svg('circle', { cx: x, cy: y, r: s / 2, fill: mix(look.base, '#ffffff', 0.3), stroke: mix(look.base, '#000000', 0.35), 'stroke-width': 0.8 }));
        inside.append(svg('circle', { cx: x, cy: y, r: s / 8, fill: mix(look.base, '#000000', 0.4) }));
      }
    }
  }
  // Foliation: fine parallel sheen lines.
  if (look.foliation) {
    const step = (size / 30) / Math.max(0.2, look.foliation) * zoom;
    for (let y = cy - size; y < cy + size; y += step) {
      inside.append(svg('line', { x1: cx - size, y1: y, x2: cx + size, y2: y - size * 0.15, stroke: '#ffffff', 'stroke-width': 0.5, opacity: 0.18 + rng() * 0.12 }));
    }
  }
  // Gas holes.
  if (look.holes) {
    const n = Math.round(look.holes * 90 / zoom);
    for (let k = 0; k < n; k++) {
      const x = cx + (rng() - 0.5) * size;
      const y = cy + (rng() - 0.5) * size * 0.8;
      const r = size * (0.012 + rng() * 0.03) * zoom;
      inside.append(svg('ellipse', { cx: x, cy: y, rx: r * 1.3, ry: r, fill: mix(look.base, '#000000', 0.55) }));
    }
  }
  // Striations: fine straight lines.
  if (look.striped) {
    for (let k = -6; k <= 6; k++) inside.append(svg('line', { x1: cx - size, y1: cy + k * size * 0.05 * zoom, x2: cx + size, y2: cy + k * size * 0.05 * zoom - size * 0.1, stroke: mix(look.base, '#000000', 0.3), 'stroke-width': 0.6, opacity: 0.6 }));
  }
  if (look.tarnish) inside.append(svg('rect', { x: cx - size, y: cy - size * 0.1, width: size * 2, height: size, fill: look.tarnish, opacity: 0.35 }));
  // The flash: a coloured sheen across one part of the stone, only when tilted.
  if (look.flash && v.tilted) inside.append(svg('ellipse', { cx: cx - size * 0.1, cy: cy - size * 0.05, rx: size * 0.35, ry: size * 0.22, fill: look.flash, opacity: 0.75, transform: `rotate(-20 ${cx} ${cy})` }));
  // A crust (flint's chalk, a fusion crust) round the edge.
  if (look.rind && !v.lens) inside.append(svg('path', { d: shape.outline, fill: 'none', stroke: look.rind, 'stroke-width': size * 0.12 }));
  // Weathering: a dull crust over everything; water makes it mostly vanish.
  if (v.weathered) inside.append(svg('rect', { x: cx - size, y: cy - size, width: size * 2, height: size * 2, fill: RIND, opacity: v.wet ? 0.15 : 0.72 }));
  // Sheen: a highlight whose strength and softness depend on the luster.
  const shine: Record<NonNullable<Look['sheen']>, [number, number]> = { metal: [0.55, 0.12], adamant: [0.6, 0.08], glass: [0.4, 0.1], wax: [0.22, 0.25], pearl: [0.3, 0.2], silk: [0.25, 0.3], dull: [0, 0] };
  const [o1, soft] = shine[look.sheen ?? 'dull'];
  const glow = v.wet ? Math.max(o1, 0.3) : v.weathered ? o1 * 0.2 : o1;
  if (glow > 0) inside.append(svg('ellipse', { cx: cx - size * 0.18, cy: cy - size * 0.16, rx: size * (0.12 + soft), ry: size * (0.05 + soft / 2), fill: '#ffffff', opacity: glow, transform: `rotate(-25 ${cx} ${cy})` }));
  if (look.translucent && !v.weathered) inside.append(svg('path', { d: shape.outline, fill: '#ffffff', opacity: 0.12 }));
  if (v.lit) {
    g.append(svg('radialGradient', { id: `${id}-light`, gradientUnits: 'userSpaceOnUse', cx: cx - size * 0.18, cy: cy - size * 0.2, r: size * 0.72 },
      svg('stop', { offset: 0, 'stop-color': '#fff6e0', 'stop-opacity': 0.3 }),
      svg('stop', { offset: 0.38, 'stop-color': '#fff6e0', 'stop-opacity': 0 }),
      svg('stop', { offset: 0.62, 'stop-color': '#241b3a', 'stop-opacity': 0.1 }),
      svg('stop', { offset: 1, 'stop-color': '#241b3a', 'stop-opacity': v.lens ? 0.3 : 0.62 })));
    inside.append(svg('rect', { x: cx - size, y: cy - size, width: size * 2, height: size * 2, fill: `url(#${id}-light)` }));
  }
  if (v.shine === 'flat' || v.shine === 'sheets') {
    // One flat face catches the lamp all at once.
    const s = size / 2;
    inside.append(svg('path', { d: `M${cx - s * 0.75},${cy - s * 0.42} L${cx + s * 0.28},${cy - s * 0.72} L${cx + s * 0.5},${cy + s * 0.12} L${cx - s * 0.5},${cy + s * 0.44} Z`, fill: '#fffdf0', opacity: 0.88 }));
    g.append(inside, svg('path', { d: `M${cx - s * 0.1},${cy - s * 0.5} l${s * 0.05},${s * 0.24} l${s * 0.24},${s * 0.05} l${-s * 0.24},${s * 0.05} l${-s * 0.05},${s * 0.24} l${-s * 0.05},${-s * 0.24} l${-s * 0.24},${-s * 0.05} l${s * 0.24},${-s * 0.05} Z`, fill: '#ffd98a' }));
  } else if (v.shine === 'specks') {
    for (let i = 0; i < 26; i++) {
      const [x, y, r] = [cx + (rng() - 0.5) * size * 0.8, cy + (rng() - 0.5) * size * 0.55, size * (0.012 + rng() * 0.02)];
      inside.append(svg('path', { d: `M${x},${y - r * 2} L${x + r},${y} L${x},${y + r * 2} L${x - r},${y} Z`, fill: '#fffdf0' }));
    }
  } else if (v.shine === 'shell') {
    // A broken curve gives a bent gleam with ripples beside it, and no face lights whole.
    const s = size / 2;
    for (const [r, w, o] of [[0.62, 5, 0.85], [0.5, 1.6, 0.5], [0.38, 1.6, 0.4]]) inside.append(svg('path', { d: `M${cx - s * r},${cy + s * 0.1} A${s * r},${s * r} 0 0 1 ${cx + s * r * 0.5},${cy + s * 0.1 - s * r * 0.86}`, fill: 'none', stroke: '#fffdf0', 'stroke-width': w, 'stroke-linecap': 'round', opacity: o }));
  }
  g.append(inside);
  if (shape.edges) g.append(svg('path', { d: shape.edges, fill: 'none', stroke: mix(look.base, '#000000', 0.35), 'stroke-width': 1, opacity: 0.6 }));
  g.append(svg('path', { d: shape.outline, fill: 'none', stroke: mix(look.base, '#000000', 0.45), 'stroke-width': 1.2 }));
  return g;
}
