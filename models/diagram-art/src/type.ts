// The words on a scene. Four sizes and no more: a figure (the one number the
// picture is about), a title, a name and a note. Each carries a thin edge of
// the scene's own dark, so it reads over any part of the art.

import { svg } from 'didactics/dom';

export type Voice = 'figure' | 'title' | 'name' | 'note';

export interface WordStyle {
  as?: Voice;
  anchor?: 'start' | 'middle' | 'end';
  color?: string;
  /** The edge round the letters; 'none' on a plain ground. */
  edge?: string;
}

const VOICES: Record<Voice, { size: number; weight: number; family: string }> = {
  figure: { size: 30, weight: 800, family: 'var(--head)' },
  title: { size: 15, weight: 700, family: 'var(--head)' },
  name: { size: 12.5, weight: 700, family: 'var(--font)' },
  note: { size: 12.5, weight: 500, family: 'var(--font)' },
};

export const CREAM = '#fbeedb';
const EDGE = 'rgba(14, 10, 20, 0.62)';

/** Words at a point, `y` their baseline. */
export function words(x: number, y: number, text: string, s: WordStyle = {}): SVGElement {
  const v = VOICES[s.as ?? 'name'];
  const t = svg('text', { x: x.toFixed(1), y: y.toFixed(1), 'text-anchor': s.anchor ?? 'start', fill: s.color ?? CREAM });
  t.style.cssText = `font:${v.weight} calc(${v.size}px * var(--type, 1)) ${v.family}`;
  if (s.edge !== 'none') {
    t.setAttribute('stroke', s.edge ?? EDGE);
    t.setAttribute('stroke-width', v.size > 20 ? '4' : '3');
    t.setAttribute('stroke-linejoin', 'round');
    t.setAttribute('paint-order', 'stroke');
  }
  t.textContent = text;
  return t;
}

/** A fine line from a name to its thing, with a dot on the thing. */
export function leader(x1: number, y1: number, x2: number, y2: number, color = CREAM): SVGElement {
  return svg('g', { 'aria-hidden': 'true' },
    svg('line', { x1, y1, x2, y2, stroke: EDGE, 'stroke-width': 2.6, 'stroke-linecap': 'round' }),
    svg('line', { x1, y1, x2, y2, stroke: color, 'stroke-width': 1, 'stroke-linecap': 'round' }),
    svg('circle', { cx: x2, cy: y2, r: 2.2, fill: color, stroke: EDGE, 'stroke-width': 0.8 }));
}

/** A measure between two points: a line with a bar at each end. */
export function span(x1: number, y1: number, x2: number, y2: number, color = CREAM): SVGElement {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = (-(y2 - y1) / len) * 4;
  const ny = ((x2 - x1) / len) * 4;
  const d = `M${x1 + nx},${y1 + ny} L${x1 - nx},${y1 - ny} M${x1},${y1} L${x2},${y2} M${x2 + nx},${y2 + ny} L${x2 - nx},${y2 - ny}`;
  return svg('g', { fill: 'none', 'stroke-linecap': 'round', 'aria-hidden': 'true' },
    svg('path', { d, stroke: EDGE, 'stroke-width': 3 }),
    svg('path', { d, stroke: color, 'stroke-width': 1.3 }));
}
