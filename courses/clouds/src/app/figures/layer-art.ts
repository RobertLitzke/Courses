// Pieces for skies with layers in them: a sheet of cloud between two edges, a
// deep body of cold air, land in the course's plum, and strokes of air that
// run along a path while the reader plays. No numbers are worked out here.

import { svg } from 'didactics/dom';
import { traffic, TRAIL, type Mover } from '../../../../../models/diagram-art/src/traffic';
import { pathOf, smooth } from '../../../../../models/diagram-art/src/lines';
import { INK, TONES, blend, type Pt } from './look';

/** A sheet of cloud: `top` and `bottom` edges, both left to right, lit from above. `dark`, 0 to 1, is how gray its base is. */
export function sheetCloud(top: readonly Pt[], bottom: readonly Pt[], dark = 0.4, opacity = 1): SVGElement {
  const ys = [...top, ...bottom].map((p) => p[1]);
  const base = dark > 0.75 ? TONES.deep : dark > 0.45 ? '#8672ad' : dark > 0.2 ? TONES.shade : '#d6cbe4';
  const b = blend([0, Math.min(...ys), 0, Math.max(...ys)], [[0, TONES.lit], [0.35, dark > 0.6 ? '#d3bcd4' : TONES.mid], [1, base]], true);
  return svg('g', { opacity }, b.node, svg('path', { d: `${smooth(top)}L${smooth([...bottom].reverse()).slice(1)}Z`, fill: b.fill, 'stroke-linejoin': 'round' }));
}

/** Points along a function of x. */
export const along = (x0: number, x1: number, y: (x: number) => number, step = 6): Pt[] => {
  const n = Math.max(1, Math.round(Math.abs(x1 - x0) / step));
  return Array.from({ length: n + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / n; return [x, y(x)] as const; });
};

/** Cold air under a surface: pale at its top and bluer at the ground. */
export function coldAir(top: readonly Pt[], ground: number, opacity = 1): SVGElement {
  const b = blend([0, Math.min(...top.map((p) => p[1])), 0, ground], [[0, '#bcd3ec'], [1, '#86a9d6']], true);
  return svg('g', { opacity }, b.node, svg('path', { d: `${pathOf(top)}L${top[top.length - 1][0]},${ground}L${top[0][0]},${ground}Z`, fill: b.fill }));
}

/** Land under a profile, lit on its high parts, down to `bottom`. */
export function landform(top: readonly Pt[], bottom: number, o: { high?: string; low?: string } = {}): SVGElement {
  const b = blend([0, Math.min(...top.map((p) => p[1])), 0, bottom], [[0, o.high ?? '#8f7fb5'], [1, o.low ?? '#3d3459']], true);
  return svg('g', {}, b.node, svg('path', { d: `${pathOf(top)}L${top[top.length - 1][0]},${bottom}L${top[0][0]},${bottom}Z`, fill: b.fill, 'stroke-linejoin': 'round' }));
}

/** A path to run along: where a share `k` of the way is, and which way it heads there, in degrees. */
export function track(pts: readonly Pt[]): { long: number; at: (d: number) => { x: number; y: number; angle: number } } {
  const run = [0];
  for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const long = run[run.length - 1];
  return {
    long,
    at(d) {
      const s = Math.max(0, Math.min(long, d));
      let i = 1;
      while (i < run.length - 1 && run[i] < s) i++;
      const k = (s - run[i - 1]) / (run[i] - run[i - 1] || 1);
      const [p, q] = [pts[i - 1], pts[i]];
      return { x: p[0] + (q[0] - p[0]) * k, y: p[1] + (q[1] - p[1]) * k, angle: (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI };
    },
  };
}

export interface Lane {
  key: string;
  pts: readonly Pt[];
  color: string;
  /** Units a second. */
  speed: number;
  /** Units between one mark and the next. */
  gap?: number;
  k?: number;
}

/** Marks that run along lanes of air, one after another. `move` takes the seconds gone by; `set` changes the lanes. */
export function airTraffic(o: { edge?: string; glow?: boolean } = {}): { node: SVGGElement; set: (lanes: readonly Lane[]) => void; move: (dt: number) => void } {
  const layer = traffic({ edge: o.edge ?? INK.ink, glow: o.glow });
  let lanes: (Lane & { way: ReturnType<typeof track> })[] = [];
  const gone = new Map<string, number>();
  const draw = () => layer.draw(lanes.flatMap((l): Mover[] => {
    const gap = l.gap ?? 130;
    const s = gone.get(l.key) ?? 0;
    const out: Mover[] = [];
    for (let i = Math.ceil(-s / gap); i * gap + s < l.way.long; i++) {
      const d = i * gap + s;
      const p = l.way.at(d);
      const ends = Math.min(1, d / 18, (l.way.long - d) / 18);
      if (ends > 0.05) out.push({ key: `${l.key}${i}`, x: p.x, y: p.y, angle: p.angle, color: l.color, trail: Math.min(TRAIL, d), k: (l.k ?? 1) * ends });
    }
    return out;
  }));
  return {
    node: layer.node,
    set(next) { lanes = next.map((l) => ({ ...l, way: track(l.pts) })); draw(); },
    move(dt) { for (const l of lanes) gone.set(l.key, (gone.get(l.key) ?? 0) + dt * l.speed); draw(); },
  };
}

/** A sheet of cloud that thickens along its length, on a slope: `bottom` runs left to right, `stops` color it from its left end to its right, and its top stays lit. */
export function slopeCloud(bottom: readonly Pt[], deep: (x: number) => number, stops: readonly (readonly [number, string, number?])[]): SVGElement {
  const top = bottom.map(([x, y]) => [x, y - deep(x)] as const);
  const [a, b] = [bottom[0], bottom[bottom.length - 1]];
  const long = blend([a[0], 0, b[0], 0], stops, true);
  const lit = (k: number) => bottom.map(([x, y]) => [x, y - deep(x) * k] as const);
  const band = (k0: number, k1: number, color: string, opacity: number) => svg('path', { d: `${smooth(lit(k1))}L${smooth([...lit(k0)].reverse()).slice(1)}Z`, fill: color, opacity });
  return svg('g', {}, long.node,
    svg('path', { d: `${smooth(top)}L${smooth([...bottom].reverse()).slice(1)}Z`, fill: long.fill }),
    band(0.42, 1, TONES.lit, 0.26), band(0.7, 1, TONES.lit, 0.42), band(0.88, 1, '#ffffff', 0.5));
}

/** The same points with their corners rounded off. */
export const eased = (pts: readonly Pt[], passes = 6): Pt[] => {
  let out = [...pts];
  for (let n = 0; n < passes; n++) out = out.map((p, i) => (i && i < out.length - 1 ? [(out[i - 1][0] + 2 * p[0] + out[i + 1][0]) / 4, (out[i - 1][1] + 2 * p[1] + out[i + 1][1]) / 4] : p));
  return out;
};
