// A front as a weather map draws it: a line with half-moons (warm), triangles
// (cold) or both by turns (occluded) on the side it is moving toward.

import { svg } from 'didactics/dom';
import { COL } from './kit';
import type { Pt } from './look';
import { smooth } from '../../../../../models/diagram-art/src/lines';
import { track } from './layer-art';

export const OCCLUDED = '#8a3fa0';

/** `side` is 1 for marks on the right of the way the points run, -1 for the left. `gap` is from mark to mark, `size` how big they are. */
export function frontLine(pts: readonly Pt[], kind: 'warm' | 'cold' | 'occluded', side: 1 | -1, o: { gap?: number; size?: number; width?: number; color?: string } = {}): SVGElement {
  const color = o.color ?? (kind === 'warm' ? COL.red : kind === 'cold' ? COL.blue : OCCLUDED);
  const [gap, r] = [o.gap ?? 26, o.size ?? 6.5];
  const way = track(pts);
  const n = Math.max(1, Math.floor((way.long - r) / gap));
  const start = (way.long - (n - 1) * gap) / 2;
  const moon = `M${-r},0A${r},${r} 0 0 ${side === 1 ? 0 : 1} ${r},0Z`;
  const tooth = `M${-r},0L${r},0L0,${side * r * 1.45}Z`;
  return svg('g', { fill: color },
    svg('path', { d: smooth(pts), fill: 'none', stroke: color, 'stroke-width': o.width ?? 3, 'stroke-linecap': 'round' }),
    ...Array.from({ length: n }, (_, i) => {
      const p = way.at(start + i * gap);
      return svg('path', { d: kind === 'warm' || (kind === 'occluded' && i % 2) ? moon : tooth, transform: `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.angle.toFixed(1)})` });
    }));
}
