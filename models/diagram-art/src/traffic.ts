// Things that move through a diagram and are drawn every frame: requests on a
// road, parcels, drops. Each keeps its own element from the frame it appears
// to the frame it goes, and only its place changes, so it glides. Making the
// marks again each frame, or rounding their places, shows as jitter.
//
// How fast (Rob, 23 Dec 2026: a slow mark "does not convey motion"): about
// PACE units a second in a drawing 400 wide, so a road is crossed in half a
// second to a second.

import { svg } from 'didactics/dom';

/** Units a second a mark travels, in a drawing 400 wide. */
export const PACE = 280;
/** The longest trail behind a mark, units. */
export const TRAIL = 26;

export interface Mover {
  /** What it stands for, the same object or string in every frame. */
  key: unknown;
  x: number;
  y: number;
  color: string;
  /** Which way it travels, degrees: 0 right, 90 down. Left out, it waits: a square. */
  angle?: number;
  /** The trail behind it, units: 0 as it sets off, up to TRAIL. Default none. */
  trail?: number;
  /** Turned away: it carries a cross. */
  cross?: boolean;
  /** Slide to its place rather than stand there at once, starting from this point when new. */
  from?: readonly [x: number, y: number];
  /** Size. Default 1: a traveling mark is 16 long, a waiting one 10 square. */
  k?: number;
}

export interface Traffic {
  node: SVGGElement;
  /** Draw these and no others. */
  draw: (movers: readonly Mover[]) => void;
}

const ARROW = 'M-7.5,-5H3L8.5,0L3,5H-7.5Z';
const SQUARE = 'M-5,-5H5V5H-5Z';
/** Seconds for a sliding mark to go most of the way to its place. */
const SETTLE = 0.09;

/** A layer of marks that move. `edge` is the thin outline that parts them from the ground; `glow` puts a halo round each, for a dark one. */
export function traffic(o: { edge?: string; glow?: boolean } = {}): Traffic {
  const node = svg('g', { class: 'traffic', 'pointer-events': 'none' }) as SVGGElement;
  const edge = o.edge ?? '#ffffff';
  interface Drawn { g: SVGElement; trail: SVGElement; body: SVGElement; halo?: SVGElement; cross?: SVGElement; x: number; y: number; color: string; shape: string }
  const held = new Map<unknown, Drawn>();
  let last = performance.now();

  const make = (m: Mover): Drawn => {
    const trail = svg('path', { d: 'M0,-4.2L-1,0L0,4.2Z', 'fill-opacity': 0.42 });
    const body = svg('path', { stroke: edge, 'stroke-width': 1.2, 'stroke-linejoin': 'round' });
    const halo = o.glow ? svg('path', { fill: 'none', 'stroke-width': 6, 'stroke-opacity': 0.24, 'stroke-linejoin': 'round' }) : undefined;
    const g = svg('g', { class: 'mark' }, trail, ...(halo ? [halo] : []), body);
    const [x, y] = m.from ?? [m.x, m.y];
    node.append(g);
    return { g, trail, body, halo, x, y, color: '', shape: '' };
  };

  return {
    node,
    draw(movers) {
      const now = performance.now();
      const near = 1 - Math.exp(-Math.min(0.1, (now - last) / 1000) / SETTLE);
      last = now;
      const seen = new Set<unknown>();
      for (const m of movers) {
        seen.add(m.key);
        let d = held.get(m.key);
        if (!d) held.set(m.key, d = make(m));
        if (m.from) {
          d.x += (m.x - d.x) * near;
          d.y += (m.y - d.y) * near;
        } else [d.x, d.y] = [m.x, m.y];
        const shape = m.angle === undefined ? SQUARE : ARROW;
        if (d.shape !== shape) {
          d.shape = shape;
          d.body.setAttribute('d', shape);
          d.halo?.setAttribute('d', shape);
        }
        if (d.color !== m.color) {
          d.color = m.color;
          d.body.setAttribute('fill', m.color);
          d.trail.setAttribute('fill', m.color);
          d.halo?.setAttribute('stroke', m.color);
        }
        if (m.cross && !d.cross) d.g.append(d.cross = svg('path', { d: 'M-4.6,-2.6L1,2.6M1,-2.6L-4.6,2.6', stroke: edge, 'stroke-width': 1.6 }));
        d.trail.setAttribute('transform', `translate(-7 0) scale(${Math.max(0.01, m.trail ?? 0).toFixed(2)} 1)`);
        d.g.setAttribute('transform', `translate(${d.x.toFixed(2)} ${d.y.toFixed(2)}) rotate(${(m.angle ?? 0).toFixed(1)}) scale(${m.k ?? 1})`);
      }
      for (const [key, d] of held) if (!seen.has(key)) { d.g.remove(); held.delete(key); }
    },
  };
}
